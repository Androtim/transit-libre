import {
  GeocodeResult,
  LatLng,
  LineDirection,
  Stop,
  TransitLine,
  TransportMode
} from '../types/transit';
import { haversineDistance } from '../utils/geo';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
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

const CACHE_TTL_MS = 30 * 60 * 1000;
const memoryCache = new Map<string, { timestamp: number; lines: TransitLine[]; stopCount: number }>();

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
  const seenStopNames = new Set<string>();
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
          const name = node?.tags?.name || `Arrêt ${stops.length + 1}`;
          const dedupeKey = `${name}-${lat.toFixed(4)}-${lon.toFixed(4)}`;
          if (!seenStopNames.has(dedupeKey)) {
            seenStopNames.add(dedupeKey);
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
        if (!prev || Math.abs(prev.lat - pt.lat) > 0.00002 || Math.abs(prev.lng - pt.lon) > 0.00002) {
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

function clusterStopsIntoLocalLines(
  stops: OverpassNode[],
  center: LatLng
): TransitLine[] {
  const namedStops = stops.filter((s) => Boolean(s.tags?.name));
  if (namedStops.length < 2) return [];

  const sorted = [...namedStops].sort(
    (a, b) =>
      haversineDistance(center, { lat: a.lat, lng: a.lon }) -
      haversineDistance(center, { lat: b.lat, lng: b.lon })
  );

  const chunkCount = Math.min(4, Math.max(1, Math.floor(sorted.length / 4)));
  const lines: TransitLine[] = [];

  for (let i = 0; i < chunkCount; i++) {
    const chunk = sorted.slice(i * 5, i * 5 + 6);
    if (chunk.length < 2) break;

    const lineStops: Stop[] = chunk.map((n) => ({
      id: `osm-stop-${n.id}`,
      name: n.tags?.name || 'Arrêt local',
      lat: n.lat,
      lng: n.lon
    }));

    const revStops = [...lineStops].reverse();
    const shortName = `${i + 1}`;
    const color = VIBRANT_PALETTE[i % VIBRANT_PALETTE.length];

    lines.push({
      id: `osm-local-${i}`,
      shortName,
      longName: `${lineStops[0].name} ↔ ${lineStops[lineStops.length - 1].name}`,
      mode: 'bus',
      color,
      operator: 'Réseau local',
      directions: [
        {
          id: `osm-local-${i}-d0`,
          headsign: lineStops[lineStops.length - 1].name,
          stops: lineStops,
          polyline: lineStops.map((s) => ({ lat: s.lat, lng: s.lng })),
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

export async function fetchOsmTransitLines(
  center: LatLng,
  radiusMeters: number
): Promise<{ lines: TransitLine[]; stopCount: number }> {
  const cacheKey = `${center.lat.toFixed(2)}:${center.lng.toFixed(2)}:${radiusMeters}`;
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { lines: cached.lines, stopCount: cached.stopCount };
  }

  const localKey = `transit_osm_cache_${cacheKey}`;
  try {
    const rawLocal = localStorage.getItem(localKey);
    if (rawLocal) {
      const parsed = JSON.parse(rawLocal) as {
        timestamp: number;
        lines: TransitLine[];
        stopCount: number;
      };
      if (Date.now() - parsed.timestamp < CACHE_TTL_MS && parsed.lines.length > 0) {
        memoryCache.set(cacheKey, parsed);
        return { lines: parsed.lines, stopCount: parsed.stopCount };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const cappedRadius = Math.min(2000, Math.max(500, radiusMeters));
  const query = `
[out:json][timeout:10];
(
  node["highway"="bus_stop"](around:${cappedRadius},${center.lat},${center.lng});
  node["railway"="tram_stop"](around:${cappedRadius},${center.lat},${center.lng});
  node["station"="subway"](around:${cappedRadius},${center.lat},${center.lng});
  relation["type"="route"]["route"~"^(bus|tram|subway|light_rail|trolleybus)$"](around:${cappedRadius},${center.lat},${center.lng});
);
out body geom;
>;
out skel qt;
`.trim();

  let elements: OverpassElement[] = [];

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (!res.ok) continue;
      const json = (await res.json()) as { elements?: OverpassElement[] };
      if (Array.isArray(json.elements) && json.elements.length > 0) {
        elements = json.elements;
        break;
      }
    } catch {
      clearTimeout(timeoutId);
    }
  }

  if (elements.length === 0) {
    return { lines: [], stopCount: 0 };
  }

  const nodeMap = new Map<number, OverpassNode>();
  const relations: OverpassRelation[] = [];
  const stopNodes: OverpassNode[] = [];

  for (const el of elements) {
    if (el.type === 'node') {
      nodeMap.set(el.id, el);
      if (
        el.tags?.highway === 'bus_stop' ||
        el.tags?.railway === 'tram_stop' ||
        el.tags?.station === 'subway'
      ) {
        stopNodes.push(el);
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
        shortName: shortName.slice(0, 8),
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

  if (lines.length === 0 && stopNodes.length >= 2) {
    lines = clusterStopsIntoLocalLines(stopNodes, center);
  }

  const result = { lines: lines.slice(0, 24), stopCount: stopNodes.length };

  if (result.lines.length > 0) {
    const payload = { timestamp: Date.now(), ...result };
    memoryCache.set(cacheKey, payload);
    try {
      localStorage.setItem(localKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  return result;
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
