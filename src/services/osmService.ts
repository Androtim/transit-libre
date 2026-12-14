import {
  GeocodeResult,
  LatLng,
  LineDirection,
  MapBounds,
  Stop,
  TransitLine,
  TransportMode
} from '../types/transit';
import { haversineDistance } from '../utils/geo';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

const VIBRANT_PALETTE = [
  '#0072CE',
  '#E3051C',
  '#00814F',
  '#8D3892',
  '#F27038',
  '#009AA6',
  '#D52B1E',
  '#62259D',
  '#0055A4',
  '#C95100'
];

const CACHE_TTL_MS = 20 * 60 * 1000;
const LOCAL_CACHE_PREFIX = 'transit_osm_bbox_';
const MAX_LOCAL_CACHE_ENTRIES = 15;
const memoryCache = new Map<string, { timestamp: number; lines: TransitLine[]; stops: Stop[] }>();

function pruneOsmLocalCache(): void {
  try {
    const entries: Array<{ key: string; timestamp: number }> = [];
    const expiredKeys: string[] = [];
    const now = Date.now();

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(LOCAL_CACHE_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as { timestamp?: number };
        const ts = typeof parsed.timestamp === 'number' ? parsed.timestamp : 0;
        if (now - ts >= CACHE_TTL_MS) {
          expiredKeys.push(key);
        } else {
          entries.push({ key, timestamp: ts });
        }
      } catch {
        expiredKeys.push(key);
      }
    }

    for (const key of expiredKeys) {
      localStorage.removeItem(key);
    }

    if (entries.length >= MAX_LOCAL_CACHE_ENTRIES) {
      entries.sort((a, b) => a.timestamp - b.timestamp);
      const toRemove = entries.slice(0, entries.length - MAX_LOCAL_CACHE_ENTRIES + 1);
      for (const item of toRemove) {
        localStorage.removeItem(item.key);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

interface OverpassNode {
  type: 'node';
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
}

interface OverpassWay {
  type: 'way';
  id: number;
  geometry?: Array<{ lat: number; lon: number }>;
}

interface OverpassRelationMember {
  type: 'node' | 'way' | 'relation';
  ref: number;
  role: string;
  lat?: number;
  lon?: number;
  geometry?: Array<{ lat: number; lon: number }>;
}

interface OverpassRelation {
  type: 'relation';
  id: number;
  tags?: Record<string, string>;
  members?: OverpassRelationMember[];
}

type OverpassElement = OverpassNode | OverpassWay | OverpassRelation;

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function mapOsmMode(routeTag?: string): TransportMode {
  switch (routeTag) {
    case 'tram':
    case 'light_rail':
      return 'tram';
    case 'subway':
      return 'metro';
    case 'train':
    case 'rail':
    case 'railway':
      return 'rail';
    default:
      return 'bus';
  }
}

function normalizeColor(rawColor: string | undefined, seed: string): string {
  if (rawColor) {
    const trimmed = rawColor.trim();
    if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase();
    if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) return trimmed.toUpperCase();
    if (/^[0-9A-Fa-f]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`;
  }
  return VIBRANT_PALETTE[hashString(seed) % VIBRANT_PALETTE.length];
}

function buildDirectionFromRelation(
  rel: OverpassRelation,
  nodeMap: Map<number, OverpassNode>,
  mode: TransportMode,
  shortName: string
): LineDirection | null {
  const tags = rel.tags ?? {};
  const members = rel.members ?? [];

  const stops: Stop[] = [];
  const seenStopKeys = new Set<string>();
  const polyline: LatLng[] = [];

  for (const m of members) {
    if (m.type === 'node') {
      const node = nodeMap.get(m.ref);
      const lat = m.lat ?? node?.lat;
      const lon = m.lon ?? node?.lon;
      if (lat !== undefined && lon !== undefined) {
        const isStopRole =
          m.role === '' ||
          m.role.includes('stop') ||
          m.role.includes('platform') ||
          Boolean(node?.tags?.name);
        if (isStopRole) {
          const fallbackName =
            stops.length === 0 && tags.from
              ? tags.from
              : `Arrêt ${shortName} #${stops.length + 1}`;
          const name = node?.tags?.name || fallbackName;
          const dedupeKey = `${name}-${lat.toFixed(4)}-${lon.toFixed(4)}`;
          if (!seenStopKeys.has(dedupeKey)) {
            seenStopKeys.add(dedupeKey);
            stops.push({
              id: `osm-n-${m.ref}`,
              name,
              lat,
              lng: lon,
              code: node?.tags?.ref
            });
          }
        }
      }
    } else if (m.type === 'way' && m.geometry && m.geometry.length > 0) {
      for (const pt of m.geometry) {
        const prev = polyline[polyline.length - 1];
        if (
          !prev ||
          Math.abs(prev.lat - pt.lat) > 0.00002 ||
          Math.abs(prev.lng - pt.lon) > 0.00002
        ) {
          polyline.push({ lat: pt.lat, lng: pt.lon });
        }
      }
    }
  }

  if (stops.length < 2) {
    return null;
  }

  const finalPolyline =
    polyline.length >= 2 ? polyline : stops.map((s) => ({ lat: s.lat, lng: s.lng }));
  const headsign =
    tags.to || tags.direction || stops[stops.length - 1].name || `Direction ${shortName}`;

  const freqPeak = mode === 'metro' ? 4 : mode === 'tram' ? 6 : 9;
  const freqOffPeak = mode === 'metro' ? 6 : mode === 'tram' ? 10 : 14;

  return {
    id: `osm-dir-${rel.id}`,
    headsign,
    stops,
    polyline: finalPolyline,
    frequencyPeakMin: freqPeak,
    frequencyOffPeakMin: freqOffPeak,
    firstDepartureHour: 5,
    lastDepartureHour: mode === 'metro' ? 25 : 24
  };
}

function clusterStopsIntoLocalLines(stops: Stop[], center: LatLng): TransitLine[] {
  if (stops.length < 2) return [];

  const sorted = [...stops].sort(
    (a, b) => haversineDistance(center, a) - haversineDistance(center, b)
  );

  const chunkCount = Math.min(6, Math.max(1, Math.floor(sorted.length / 4)));
  const lines: TransitLine[] = [];

  for (let i = 0; i < chunkCount; i++) {
    const chunk = sorted.slice(i * 5, i * 5 + 6);
    if (chunk.length < 2) break;

    const revStops = [...chunk].reverse();
    const shortName = `${i + 1}`;
    const color = VIBRANT_PALETTE[i % VIBRANT_PALETTE.length];

    lines.push({
      id: `osm-local-${i}`,
      shortName,
      longName: `${chunk[0].name} ↔ ${chunk[chunk.length - 1].name}`,
      mode: 'bus',
      color,
      operator: 'Réseau local',
      directions: [
        {
          id: `osm-local-${i}-d0`,
          headsign: chunk[chunk.length - 1].name,
          stops: chunk,
          polyline: chunk.map((s) => ({ lat: s.lat, lng: s.lng })),
          frequencyPeakMin: 10,
          frequencyOffPeakMin: 15,
          firstDepartureHour: 6,
          lastDepartureHour: 22
        },
        {
          id: `osm-local-${i}-d1`,
          headsign: revStops[revStops.length - 1].name,
          stops: revStops,
          polyline: revStops.map((s) => ({ lat: s.lat, lng: s.lng })),
          frequencyPeakMin: 10,
          frequencyOffPeakMin: 15,
          firstDepartureHour: 6,
          lastDepartureHour: 22
        }
      ],
      source: 'osm'
    });
  }

  return lines;
}

function clampBounds(bounds: MapBounds, center: LatLng): MapBounds {
  const maxHalfLat = 0.035;
  const maxHalfLng = 0.045;
  return {
    south: Math.max(bounds.south, center.lat - maxHalfLat),
    north: Math.min(bounds.north, center.lat + maxHalfLat),
    west: Math.max(bounds.west, center.lng - maxHalfLng),
    east: Math.min(bounds.east, center.lng + maxHalfLng)
  };
}

export async function fetchOsmTransitInBounds(
  bounds: MapBounds,
  center: LatLng,
  signal?: AbortSignal
): Promise<{ lines: TransitLine[]; stops: Stop[] }> {
  const clamped = clampBounds(bounds, center);
  const s = clamped.south.toFixed(3);
  const w = clamped.west.toFixed(3);
  const n = clamped.north.toFixed(3);
  const e = clamped.east.toFixed(3);

  const cacheKey = `${clamped.south.toFixed(2)}:${clamped.west.toFixed(2)}:${clamped.north.toFixed(2)}:${clamped.east.toFixed(2)}`;
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { lines: cached.lines, stops: cached.stops };
  }

  const localKey = `${LOCAL_CACHE_PREFIX}${cacheKey}`;
  try {
    const rawLocal = localStorage.getItem(localKey);
    if (rawLocal) {
      const parsed = JSON.parse(rawLocal) as {
        timestamp: number;
        lines: TransitLine[];
        stops: Stop[];
      };
      if (Date.now() - parsed.timestamp < CACHE_TTL_MS && parsed.lines.length > 0) {
        memoryCache.set(cacheKey, parsed);
        return { lines: parsed.lines, stops: parsed.stops };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const query = `
[out:json][timeout:12];
(
  node["highway"="bus_stop"](${s},${w},${n},${e});
  node["public_transport"~"^(platform|stop_position)$"](${s},${w},${n},${e});
  node["railway"~"^(tram_stop|station|halt)$"](${s},${w},${n},${e});
)->.stops;
.stops out body;
rel(bn.stops)["type"="route"]["route"~"^(bus|tram|subway|light_rail|trolleybus|train|coach)$"];
out body geom;
`.trim();

  let elements: OverpassElement[] = [];

  for (const endpoint of OVERPASS_ENDPOINTS) {
    if (signal?.aborted) return { lines: [], stops: [] };

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });
    const timeoutId = setTimeout(() => controller.abort(), 11000);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
      if (!res.ok) continue;
      const json = (await res.json()) as { elements?: OverpassElement[] };
      if (Array.isArray(json.elements) && json.elements.length > 0) {
        elements = json.elements;
        break;
      }
    } catch {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
      if (signal?.aborted) return { lines: [], stops: [] };
    }
  }

  if (elements.length === 0) {
    return { lines: [], stops: [] };
  }

  const nodeMap = new Map<number, OverpassNode>();
  const relations: OverpassRelation[] = [];
  const stops: Stop[] = [];
  const seenStopDedup = new Set<string>();

  for (const el of elements) {
    if (el.type === 'node') {
      nodeMap.set(el.id, el);
      const name = el.tags?.name;
      if (name) {
        const key = `${name.toLowerCase()}-${el.lat.toFixed(3)}-${el.lon.toFixed(3)}`;
        if (!seenStopDedup.has(key) && stops.length < 150) {
          seenStopDedup.add(key);
          stops.push({
            id: `osm-stop-${el.id}`,
            name,
            lat: el.lat,
            lng: el.lon,
            code: el.tags?.ref
          });
        }
      }
    } else if (el.type === 'relation') {
      relations.push(el);
    }
  }

  const grouped = new Map<
    string,
    {
      shortName: string;
      longName: string;
      mode: TransportMode;
      color: string;
      operator?: string;
      directions: LineDirection[];
    }
  >();

  for (const rel of relations) {
    const tags = rel.tags ?? {};
    const shortName = tags.ref || tags.name;
    if (!shortName) continue;
    const mode = mapOsmMode(tags.route);
    const dir = buildDirectionFromRelation(rel, nodeMap, mode, shortName);
    if (!dir) continue;

    const key = `${mode}-${shortName}`;
    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, {
        shortName: shortName.slice(0, 10),
        longName:
          tags.name ||
          `${dir.stops[0].name} ↔ ${dir.stops[dir.stops.length - 1].name}`,
        mode,
        color: normalizeColor(tags.colour || tags.color, key),
        operator: tags.operator || tags.network,
        directions: [dir]
      });
    } else if (existing.directions.length < 2) {
      existing.directions.push(dir);
    }
  }

  let lines: TransitLine[] = Array.from(grouped.entries()).map(([key, item]) => {
    const dir0 = item.directions[0];
    let dir1 = item.directions[1];
    if (!dir1) {
      const reversedStops = [...dir0.stops].reverse();
      dir1 = {
        ...dir0,
        id: `${dir0.id}-rev`,
        headsign: reversedStops[reversedStops.length - 1].name,
        stops: reversedStops,
        polyline: [...dir0.polyline].reverse()
      };
    }
    return {
      id: `osm-${key}`,
      shortName: item.shortName,
      longName: item.longName,
      mode: item.mode,
      color: item.color,
      operator: item.operator,
      directions: [dir0, dir1],
      source: 'osm'
    };
  });

  if (lines.length === 0 && stops.length >= 2) {
    lines = clusterStopsIntoLocalLines(stops, center);
  }

  const result = { lines: lines.slice(0, 60), stops };

  if (result.lines.length > 0 || result.stops.length > 0) {
    const payload = { timestamp: Date.now(), ...result };
    memoryCache.set(cacheKey, payload);
    try {
      pruneOsmLocalCache();
      localStorage.setItem(localKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  return result;
}

export async function fetchOsmTransitLines(
  center: LatLng,
  radiusMeters: number,
  signal?: AbortSignal
): Promise<{ lines: TransitLine[]; stops: Stop[]; stopCount: number }> {
  const latDelta = radiusMeters / 111320;
  const lngDelta = radiusMeters / (111320 * Math.max(0.25, Math.cos((center.lat * Math.PI) / 180)));
  const bounds: MapBounds = {
    south: center.lat - latDelta,
    north: center.lat + latDelta,
    west: center.lng - lngDelta,
    east: center.lng + lngDelta
  };
  const { lines, stops } = await fetchOsmTransitInBounds(bounds, center, signal);
  return { lines, stops, stopCount: stops.length };
}

export async function fetchOsrmRoute(
  from: LatLng,
  to: LatLng,
  profile: 'foot' | 'bike' | 'driving'
): Promise<{ durationMin: number; distanceMeters: number; polyline: LatLng[] } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const url = `https://router.project-osrm.org/route/v1/${profile}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=simplified&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      routes?: Array<{
        duration: number;
        distance: number;
        geometry?: { coordinates?: Array<[number, number]> };
      }>;
    };
    const route = json.routes?.[0];
    if (!route) return null;
    const coords = route.geometry?.coordinates ?? [];
    const polyline: LatLng[] =
      coords.length >= 2
        ? coords.map(([lng, lat]) => ({ lat, lng }))
        : [from, to];

    return {
      durationMin: Math.max(1, Math.round(route.duration / 60)),
      distanceMeters: Math.round(route.distance),
      polyline
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export async function geocodeSearch(
  query: string,
  biasCenter: LatLng,
  localLines: TransitLine[]
): Promise<GeocodeResult[]> {
  const trimmed = query.trim().toLowerCase();
  if (trimmed.length < 2) return [];

  const stopResults: GeocodeResult[] = [];
  const seenStopNames = new Set<string>();

  for (const line of localLines) {
    for (const stop of line.directions[0].stops) {
      if (stop.name.toLowerCase().includes(trimmed) && !seenStopNames.has(stop.name)) {
        seenStopNames.add(stop.name);
        stopResults.push({
          id: `stop-${stop.id}`,
          name: stop.name,
          subtitle: `Arrêt ${line.shortName} • ${line.operator ?? 'Transport'}`,
          lat: stop.lat,
          lng: stop.lng,
          kind: 'stop'
        });
      }
      if (stopResults.length >= 4) break;
    }
    if (stopResults.length >= 4) break;
  }

  try {
    const delta = 0.25;
    const viewbox = `${biasCenter.lng - delta},${biasCenter.lat + delta},${biasCenter.lng + delta},${biasCenter.lat - delta}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=1&accept-language=fr&viewbox=${encodeURIComponent(
      viewbox
    )}&q=${encodeURIComponent(query)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return stopResults;

    const data = (await res.json()) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
    }>;

    const placeResults: GeocodeResult[] = data.map((item) => {
      const parts = item.display_name.split(',').map((p) => p.trim());
      return {
        id: `nom-${item.place_id}`,
        name: parts[0] || item.display_name,
        subtitle: parts.slice(1, 3).join(', '),
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        kind: 'place'
      };
    });

    return [...stopResults, ...placeResults].slice(0, 8);
  } catch {
    return stopResults;
  }
}
