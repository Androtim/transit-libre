import { describe, expect, it } from 'vitest';
import {
  calculateBearing,
  findNearestStop,
  formatClockTime,
  formatDistance,
  formatWalkTime,
  getContrastTextColor,
  haversineDistance,
  interpolateAlongPolyline
} from '../geo';

describe('geo utilities', () => {
  it('computes haversine distance accurately between two Paris landmarks', () => {
    const chatelet = { lat: 48.8584, lng: 2.347 };
    const opera = { lat: 48.8706, lng: 2.3324 };
    const dist = haversineDistance(chatelet, opera);
    expect(dist).toBeGreaterThan(1650);
    expect(dist).toBeLessThan(1800);
    expect(haversineDistance(chatelet, chatelet)).toBe(0);
  });

  it('calculates cardinal bearings in [0, 360)', () => {
    const north = calculateBearing({ lat: 48.85, lng: 2.35 }, { lat: 48.86, lng: 2.35 });
    const east = calculateBearing({ lat: 48.85, lng: 2.35 }, { lat: 48.85, lng: 2.36 });
    const south = calculateBearing({ lat: 48.86, lng: 2.35 }, { lat: 48.85, lng: 2.35 });
    expect(Math.round(north)).toBe(0);
    expect(Math.round(east)).toBe(90);
    expect(Math.round(south)).toBe(180);
  });

  it('interpolates along a polyline and clamps fraction bounds', () => {
    const poly = [
      { lat: 48.85, lng: 2.34 },
      { lat: 48.86, lng: 2.34 },
      { lat: 48.87, lng: 2.34 }
    ];
    const start = interpolateAlongPolyline(poly, -0.5);
    const mid = interpolateAlongPolyline(poly, 0.5);
    const end = interpolateAlongPolyline(poly, 1.5);

    expect(start.lat).toBeCloseTo(48.85, 5);
    expect(mid.lat).toBeCloseTo(48.86, 4);
    expect(end.lat).toBeCloseTo(48.87, 5);
    expect(interpolateAlongPolyline([], 0.5)).toEqual({ lat: 0, lng: 0, heading: 0 });
  });

  it('formats walk time, distance, and clock times', () => {
    expect(formatWalkTime(10, 80)).toBe('< 1 min');
    expect(formatWalkTime(400, 80)).toBe('5 min');
    expect(formatDistance(346)).toBe('350 m');
    expect(formatDistance(1460)).toBe('1,5 km');
    expect(formatClockTime(new Date(2026, 0, 1, 7, 5))).toBe('07:05');
  });

  it('picks readable contrast text color for light and dark backgrounds', () => {
    expect(getContrastTextColor('#000000')).toBe('#FFFFFF');
    expect(getContrastTextColor('#0064B0')).toBe('#FFFFFF');
    expect(getContrastTextColor('#FFFFFF')).toBe('#111827');
    expect(getContrastTextColor('#FFCD00')).toBe('#111827');
    expect(getContrastTextColor('invalid')).toBe('#FFFFFF');
  });

  it('finds the nearest stop from a list', () => {
    const stops = [
      { id: '1', name: 'Stop A', lat: 48.85, lng: 2.34 },
      { id: '2', name: 'Stop B', lat: 48.86, lng: 2.35 },
      { id: '3', name: 'Stop C', lat: 48.89, lng: 2.39 }
    ];
    const nearest = findNearestStop(stops, { lat: 48.8602, lng: 2.3501 });
    expect(nearest?.index).toBe(1);
    expect(nearest?.stop.name).toBe('Stop B');
    expect(findNearestStop([], { lat: 48.86, lng: 2.35 })).toBeNull();
  });
});
