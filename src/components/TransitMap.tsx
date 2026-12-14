import { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  LatLng,
  LiveVehicle,
  ThemeMode,
  TransitLine,
  TripItinerary
} from '../types/transit';
import { getContrastTextColor } from '../utils/geo';

interface TransitMapProps {
  center: LatLng;
  userGps: LatLng | null;
  isExploringMovedMap: boolean;
  themeMode: ThemeMode;
  selectedLine: TransitLine | null;
  selectedDirection: 0 | 1;
  selectedStopIndex: number;
  activeTrip: TripItinerary | null;
  liveVehicles: LiveVehicle[];
  showVehicleMarkers: boolean;
  onMapCenterChanged: (newCenter: LatLng) => void;
  onSelectStop: (stopIndex: number) => void;
}

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export function TransitMap({
  center,
  userGps,
  isExploringMovedMap,
  themeMode,
  selectedLine,
  selectedDirection,
  selectedStopIndex,
  activeTrip,
  liveVehicles,
  showVehicleMarkers,
  onMapCenterChanged,
  onSelectStop
}: TransitMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const stopsLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const targetPinRef = useRef<L.Marker | null>(null);
  const vehicleMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const programmaticMoveRef = useRef(false);
  const onMapCenterChangedRef = useRef(onMapCenterChanged);
  onMapCenterChangedRef.current = onMapCenterChanged;

  const onSelectStopRef = useRef(onSelectStop);
  onSelectStopRef.current = onSelectStop;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false
    });

    const tileLayer = L.tileLayer(OSM_TILES, {
      maxZoom: 19
    }).addTo(map);

    routeLayerRef.current = L.layerGroup().addTo(map);
    stopsLayerRef.current = L.layerGroup().addTo(map);

    map.on('moveend', () => {
      if (programmaticMoveRef.current) {
        programmaticMoveRef.current = false;
        return;
      }
      const c = map.getCenter();
      onMapCenterChangedRef.current({ lat: c.lat, lng: c.lng });
    });

    mapRef.current = map;
    tileLayerRef.current = tileLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      vehicleMarkersRef.current.clear();
    };
  }, []);

  // Keep themeMode referenced for map styling
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.invalidateSize();
  }, [themeMode]);

  // Smooth pan when center prop changes externally (city switch / recenter)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const current = map.getCenter();
    const dist = Math.hypot(current.lat - center.lat, current.lng - center.lng);
    if (dist > 0.0004) {
      programmaticMoveRef.current = true;
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [center.lat, center.lng]);

  // User GPS marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (userGps) {
      if (!userMarkerRef.current) {
        userMarkerRef.current = L.marker([userGps.lat, userGps.lng], {
          icon: L.divIcon({
            className: '',
            html: '<div class="user-gps-marker"></div>',
            iconSize: [18, 18],
            iconAnchor: [9, 9]
          }),
          zIndexOffset: 900
        }).addTo(map);
      } else {
        userMarkerRef.current.setLatLng([userGps.lat, userGps.lng]);
      }
    } else if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }
  }, [userGps]);

  // Center exploration pin when panned away
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (isExploringMovedMap && !selectedLine && !activeTrip) {
      if (!targetPinRef.current) {
        targetPinRef.current = L.marker([center.lat, center.lng], {
          icon: L.divIcon({
            className: '',
            html: '<div class="map-target-pin"></div>',
            iconSize: [22, 22],
            iconAnchor: [11, 11]
          }),
          zIndexOffset: 850
        }).addTo(map);
      } else {
        targetPinRef.current.setLatLng([center.lat, center.lng]);
      }
    } else if (targetPinRef.current) {
      map.removeLayer(targetPinRef.current);
      targetPinRef.current = null;
    }
  }, [isExploringMovedMap, center.lat, center.lng, selectedLine, activeTrip]);

  // Draw selected line or active trip polyline & stops
  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    const stopsLayer = stopsLayerRef.current;
    if (!map || !routeLayer || !stopsLayer) return;

    routeLayer.clearLayers();
    stopsLayer.clearLayers();

    if (activeTrip) {
      const allPoints: L.LatLngExpression[] = [];
      for (const leg of activeTrip.legs) {
        const latLngs = leg.polyline.map((p) => [p.lat, p.lng] as L.LatLngExpression);
        allPoints.push(...latLngs);
        if (leg.type === 'walk') {
          L.polyline(latLngs, {
            color: '#6b7280',
            weight: 5,
            dashArray: '8, 10',
            opacity: 0.9
          }).addTo(routeLayer);
        } else {
          const color = leg.line?.color || '#44b65b';
          L.polyline(latLngs, { color: '#ffffff', weight: 9, opacity: 0.9 }).addTo(routeLayer);
          L.polyline(latLngs, { color, weight: 5.5, opacity: 1 }).addTo(routeLayer);
        }
      }
      if (allPoints.length >= 2) {
        programmaticMoveRef.current = true;
        map.fitBounds(L.latLngBounds(allPoints), {
          paddingTopLeft: [28, 90],
          paddingBottomRight: [28, 180]
        });
      }
      return;
    }

    if (selectedLine) {
      const dir = selectedLine.directions[selectedDirection];
      const latLngs = dir.polyline.map((p) => [p.lat, p.lng] as L.LatLngExpression);

      L.polyline(latLngs, { color: '#ffffff', weight: 10, opacity: 0.92 }).addTo(routeLayer);
      L.polyline(latLngs, { color: selectedLine.color, weight: 6, opacity: 1 }).addTo(routeLayer);

      dir.stops.forEach((stop, idx) => {
        const isActive = idx === selectedStopIndex;
        const marker = L.circleMarker([stop.lat, stop.lng], {
          radius: isActive ? 8 : 5,
          color: selectedLine.color,
          weight: isActive ? 3.5 : 2.5,
          fillColor: isActive ? selectedLine.color : '#ffffff',
          fillOpacity: 1
        }).addTo(stopsLayer);

        if (isActive) {
          marker.bindTooltip(stop.name, {
            permanent: true,
            direction: 'top',
            offset: [0, -8]
          });
        }

        marker.on('click', () => {
          onSelectStopRef.current(idx);
        });
      });

      if (latLngs.length >= 2) {
        programmaticMoveRef.current = true;
        const mapHeight = map.getSize().y || 600;
        map.fitBounds(L.latLngBounds(latLngs), {
          paddingTopLeft: [26, 60],
          paddingBottomRight: [26, Math.round(mapHeight * 0.68)]
        });
      }
    }
  }, [selectedLine, selectedDirection, selectedStopIndex, activeTrip]);

  // Update live vehicle markers smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const visibleVehicles = showVehicleMarkers
      ? selectedLine
        ? liveVehicles.filter((v) => v.lineId === selectedLine.id)
        : liveVehicles
      : [];

    const activeIds = new Set(visibleVehicles.map((v) => v.id));

    for (const [id, marker] of vehicleMarkersRef.current.entries()) {
      if (!activeIds.has(id)) {
        map.removeLayer(marker);
        vehicleMarkersRef.current.delete(id);
      }
    }

    for (const v of visibleVehicles) {
      const existing = vehicleMarkersRef.current.get(v.id);
      if (existing) {
        existing.setLatLng([v.lat, v.lng]);
      } else {
        const textColor = getContrastTextColor(v.color);
        const icon = L.divIcon({
          className: 'live-vehicle-marker',
          html: `<div class="live-vehicle-pill" style="background:${v.color};color:${textColor}"><span>${v.shortName}</span></div>`,
          iconSize: [38, 22],
          iconAnchor: [19, 11]
        });
        const marker = L.marker([v.lat, v.lng], { icon, zIndexOffset: 700 }).addTo(map);
        vehicleMarkersRef.current.set(v.id, marker);
      }
    }
  }, [liveVehicles, showVehicleMarkers, selectedLine]);

  return <div ref={containerRef} className="map-container" />;
}
