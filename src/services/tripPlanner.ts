import {
  LatLng,
  TransitLine,
  TripItinerary,
  TripLeg,
  UserSettings
} from '../types/transit';
import { haversineDistance } from '../utils/geo';
import { getUpcomingDepartures } from './scheduleEngine';

interface StopCandidate {
  line: TransitLine;
  directionIndex: 0 | 1;
  stopIndex: number;
  stopName: string;
  lat: number;
  lng: number;
  walkMeters: number;
}

function findNearbyStopCandidates(
  point: LatLng,
  lines: TransitLine[],
  maxWalkMeters: number
): StopCandidate[] {
  const candidates: StopCandidate[] = [];
  for (const line of lines) {
    for (const dirIndex of [0, 1] as const) {
      const stops = line.directions[dirIndex].stops;
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < stops.length; i++) {
        const d = haversineDistance(point, stops[i]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0 && bestDist <= maxWalkMeters) {
        candidates.push({
          line,
          directionIndex: dirIndex,
          stopIndex: bestIdx,
          stopName: stops[bestIdx].name,
          lat: stops[bestIdx].lat,
          lng: stops[bestIdx].lng,
          walkMeters: bestDist
        });
      }
    }
  }
  return candidates;
}

function estimateRideMin(line: TransitLine, stopsCount: number): number {
  const perStop =
    line.mode === 'metro' ? 1.5 : line.mode === 'tram' ? 1.8 : line.mode === 'rail' ? 2.4 : 2.0;
  return Math.max(2, Math.round(stopsCount * perStop));
}

export function planTrips(
  origin: LatLng,
  originName: string,
  dest: LatLng,
  destName: string,
  lines: TransitLine[],
  settings: UserSettings,
  targetTime: Date
): TripItinerary[] {
  const walkSpeed = Math.max(50, settings.walkSpeedMpm);
  const directWalkMeters = haversineDistance(origin, dest);
  const itineraries: TripItinerary[] = [];

  // 1. Direct transit routes (1 line)
  const originCandidates = findNearbyStopCandidates(origin, lines, 950);

  for (const start of originCandidates) {
    const dir = start.line.directions[start.directionIndex];
    let bestDestIdx = -1;
    let bestDestWalk = Infinity;

    for (let i = start.stopIndex + 1; i < dir.stops.length; i++) {
      const d = haversineDistance(dir.stops[i], dest);
      if (d < bestDestWalk) {
        bestDestWalk = d;
        bestDestIdx = i;
      }
    }

    if (bestDestIdx <= start.stopIndex || bestDestWalk > 1100) continue;

    const walk1Min = Math.max(1, Math.round(start.walkMeters / walkSpeed));
    const arrivalAtStop = new Date(targetTime.getTime() + walk1Min * 60000);
    const deps = getUpcomingDepartures(start.line, start.directionIndex, start.stopIndex, arrivalAtStop, 2);
    if (deps.length === 0) continue;

    const chosenDep = deps[0];
    const rideMin = estimateRideMin(start.line, bestDestIdx - start.stopIndex);
    const alightTime = new Date(chosenDep.estimatedTime.getTime() + rideMin * 60000);
    const walk2Min = Math.max(1, Math.round(bestDestWalk / walkSpeed));
    const finalArrival = new Date(alightTime.getTime() + walk2Min * 60000);
    const totalDurationMin = Math.max(1, Math.round((finalArrival.getTime() - targetTime.getTime()) / 60000));

    const segmentStops = dir.stops.slice(start.stopIndex, bestDestIdx + 1);
    const legs: TripLeg[] = [];

    if (start.walkMeters > 40) {
      legs.push({
        type: 'walk',
        durationMin: walk1Min,
        distanceMeters: Math.round(start.walkMeters),
        fromName: originName,
        toName: start.stopName,
        polyline: [origin, { lat: start.lat, lng: start.lng }]
      });
    }

    legs.push({
      type: 'transit',
      durationMin: rideMin,
      distanceMeters: Math.round(haversineDistance(start, dir.stops[bestDestIdx])),
      fromName: start.stopName,
      toName: dir.stops[bestDestIdx].name,
      polyline: segmentStops.map((s) => ({ lat: s.lat, lng: s.lng })),
      line: start.line,
      directionIndex: start.directionIndex,
      stopsCount: bestDestIdx - start.stopIndex,
      departureTime: chosenDep.estimatedTime,
      arrivalTime: alightTime,
      stopNames: segmentStops.map((s) => s.name)
    });

    if (bestDestWalk > 40) {
      legs.push({
        type: 'walk',
        durationMin: walk2Min,
        distanceMeters: Math.round(bestDestWalk),
        fromName: dir.stops[bestDestIdx].name,
        toName: destName,
        polyline: [{ lat: dir.stops[bestDestIdx].lat, lng: dir.stops[bestDestIdx].lng }, dest]
      });
    }

    itineraries.push({
      id: `direct-${start.line.id}-${start.directionIndex}`,
      totalDurationMin,
      walkDistanceMeters: Math.round(start.walkMeters + bestDestWalk),
      departureTime: targetTime,
      arrivalTime: finalArrival,
      legs,
      co2SavedGrams: Math.round((directWalkMeters / 1000) * 165)
    });
  }

  // 2. 1-Transfer transit routes (2 lines)
  const destCandidates = findNearbyStopCandidates(dest, lines, 900);
  for (const leg1Start of originCandidates.slice(0, 6)) {
    const dir1 = leg1Start.line.directions[leg1Start.directionIndex];

    for (const leg2End of destCandidates.slice(0, 6)) {
      if (leg1Start.line.id === leg2End.line.id) continue;
      const dir2 = leg2End.line.directions[leg2End.directionIndex];

      let bestTransfer: {
        i1: number;
        i2: number;
        transferDist: number;
      } | null = null;

      for (let i1 = leg1Start.stopIndex + 1; i1 < dir1.stops.length; i1++) {
        for (let i2 = 0; i2 < leg2End.stopIndex; i2++) {
          const dist = haversineDistance(dir1.stops[i1], dir2.stops[i2]);
          if (dist <= 260 && (!bestTransfer || dist < bestTransfer.transferDist)) {
            bestTransfer = { i1, i2, transferDist: dist };
          }
        }
      }

      if (!bestTransfer) continue;

      const walk1Min = Math.max(1, Math.round(leg1Start.walkMeters / walkSpeed));
      const arrStop1 = new Date(targetTime.getTime() + walk1Min * 60000);
      const deps1 = getUpcomingDepartures(leg1Start.line, leg1Start.directionIndex, leg1Start.stopIndex, arrStop1, 1);
      if (deps1.length === 0) continue;

      const ride1Min = estimateRideMin(leg1Start.line, bestTransfer.i1 - leg1Start.stopIndex);
      const arrTransfer = new Date(deps1[0].estimatedTime.getTime() + ride1Min * 60000);
      const transferWalkMin = Math.max(2, Math.round(bestTransfer.transferDist / walkSpeed) + 1);
      const readyAtStop2 = new Date(arrTransfer.getTime() + transferWalkMin * 60000);

      const deps2 = getUpcomingDepartures(leg2End.line, leg2End.directionIndex, bestTransfer.i2, readyAtStop2, 1);
      if (deps2.length === 0) continue;

      const ride2Min = estimateRideMin(leg2End.line, leg2End.stopIndex - bestTransfer.i2);
      const alight2 = new Date(deps2[0].estimatedTime.getTime() + ride2Min * 60000);
      const walk3Min = Math.max(1, Math.round(leg2End.walkMeters / walkSpeed));
      const finalArrival = new Date(alight2.getTime() + walk3Min * 60000);
      const totalDurationMin = Math.max(1, Math.round((finalArrival.getTime() - targetTime.getTime()) / 60000));

      const seg1Stops = dir1.stops.slice(leg1Start.stopIndex, bestTransfer.i1 + 1);
      const seg2Stops = dir2.stops.slice(bestTransfer.i2, leg2End.stopIndex + 1);

      const legs: TripLeg[] = [];
      if (leg1Start.walkMeters > 40) {
        legs.push({
          type: 'walk',
          durationMin: walk1Min,
          distanceMeters: Math.round(leg1Start.walkMeters),
          fromName: originName,
          toName: leg1Start.stopName,
          polyline: [origin, { lat: leg1Start.lat, lng: leg1Start.lng }]
        });
      }
      legs.push({
        type: 'transit',
        durationMin: ride1Min,
        distanceMeters: Math.round(haversineDistance(leg1Start, dir1.stops[bestTransfer.i1])),
        fromName: leg1Start.stopName,
        toName: dir1.stops[bestTransfer.i1].name,
        polyline: seg1Stops.map((s) => ({ lat: s.lat, lng: s.lng })),
        line: leg1Start.line,
        directionIndex: leg1Start.directionIndex,
        stopsCount: bestTransfer.i1 - leg1Start.stopIndex,
        departureTime: deps1[0].estimatedTime,
        arrivalTime: arrTransfer,
        stopNames: seg1Stops.map((s) => s.name)
      });
      legs.push({
        type: 'walk',
        durationMin: transferWalkMin,
        distanceMeters: Math.round(bestTransfer.transferDist),
        fromName: dir1.stops[bestTransfer.i1].name,
        toName: dir2.stops[bestTransfer.i2].name,
        polyline: [
          { lat: dir1.stops[bestTransfer.i1].lat, lng: dir1.stops[bestTransfer.i1].lng },
          { lat: dir2.stops[bestTransfer.i2].lat, lng: dir2.stops[bestTransfer.i2].lng }
        ]
      });
      legs.push({
        type: 'transit',
        durationMin: ride2Min,
        distanceMeters: Math.round(haversineDistance(dir2.stops[bestTransfer.i2], leg2End)),
        fromName: dir2.stops[bestTransfer.i2].name,
        toName: leg2End.stopName,
        polyline: seg2Stops.map((s) => ({ lat: s.lat, lng: s.lng })),
        line: leg2End.line,
        directionIndex: leg2End.directionIndex,
        stopsCount: leg2End.stopIndex - bestTransfer.i2,
        departureTime: deps2[0].estimatedTime,
        arrivalTime: alight2,
        stopNames: seg2Stops.map((s) => s.name)
      });
      if (leg2End.walkMeters > 40) {
        legs.push({
          type: 'walk',
          durationMin: walk3Min,
          distanceMeters: Math.round(leg2End.walkMeters),
          fromName: leg2End.stopName,
          toName: destName,
          polyline: [{ lat: leg2End.lat, lng: leg2End.lng }, dest]
        });
      }

      itineraries.push({
        id: `xfer-${leg1Start.line.id}-${leg2End.line.id}`,
        totalDurationMin,
        walkDistanceMeters: Math.round(leg1Start.walkMeters + bestTransfer.transferDist + leg2End.walkMeters),
        departureTime: targetTime,
        arrivalTime: finalArrival,
        legs,
        co2SavedGrams: Math.round((directWalkMeters / 1000) * 165)
      });
    }
  }

  // 3. Direct walk option if <= 3.5 km
  if (directWalkMeters <= 3500) {
    const walkMin = Math.max(1, Math.round(directWalkMeters / walkSpeed));
    const arrivalTime = new Date(targetTime.getTime() + walkMin * 60000);
    itineraries.push({
      id: 'walk-only',
      totalDurationMin: walkMin,
      walkDistanceMeters: Math.round(directWalkMeters),
      departureTime: targetTime,
      arrivalTime,
      legs: [
        {
          type: 'walk',
          durationMin: walkMin,
          distanceMeters: Math.round(directWalkMeters),
          fromName: originName,
          toName: destName,
          polyline: [origin, dest]
        }
      ],
      co2SavedGrams: Math.round((directWalkMeters / 1000) * 170)
    });
  }

  // Deduplicate by signature and sort by earliest arrival / shortest duration
  const seen = new Set<string>();
  const unique = itineraries
    .sort((a, b) => a.totalDurationMin - b.totalDurationMin)
    .filter((it) => {
      const sig = it.legs
        .map((l) => (l.type === 'transit' ? `${l.line?.shortName}` : 'W'))
        .join('-');
      if (seen.has(sig)) return false;
      seen.add(sig);
      return true;
    });

  return unique.slice(0, 5);
}
