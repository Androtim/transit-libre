import { describe, expect, it } from 'vitest';
import { PRESET_CITIES } from '../../data/presets';
import {
  getFullDaySchedule,
  getLiveVehicles,
  getUpcomingDepartures
} from '../scheduleEngine';

const sampleLine = PRESET_CITIES[0].lines[0];

describe('scheduleEngine', () => {
  it('returns deterministic upcoming departures sorted chronologically', () => {
    const now = new Date(2026, 4, 15, 8, 30, 0);
    const depsA = getUpcomingDepartures(sampleLine, 0, 2, now, 5);
    const depsB = getUpcomingDepartures(sampleLine, 0, 2, now, 5);

    expect(depsA).toHaveLength(5);
    expect(depsA.map((d) => d.tripId)).toEqual(depsB.map((d) => d.tripId));
    expect(depsA.slice(0, 3).every((d) => d.isRealTime)).toBe(true);
    expect(depsA.slice(3).every((d) => !d.isRealTime)).toBe(true);

    for (let i = 1; i < depsA.length; i++) {
      expect(depsA[i].scheduledTime.getTime()).toBeGreaterThanOrEqual(
        depsA[i - 1].scheduledTime.getTime()
      );
    }
  });

  it('produces a full-day schedule with fewer departures on Sunday than weekdays', () => {
    const weekday = getFullDaySchedule(sampleLine, 0, 0, 'today');
    const sunday = getFullDaySchedule(sampleLine, 0, 0, 'sunday');

    const countDepartures = (rows: Array<{ hour: number; minutes: number[] }>) =>
      rows.reduce((sum, row) => sum + row.minutes.length, 0);

    expect(weekday.length).toBeGreaterThan(10);
    expect(countDepartures(sunday)).toBeLessThan(countDepartures(weekday));
  });

  it('generates live vehicles along valid coordinates for all preset lines', () => {
    const now = new Date(2026, 4, 15, 14, 15, 30);
    const vehicles = getLiveVehicles(PRESET_CITIES[0].lines, now);

    expect(vehicles.length).toBeGreaterThan(0);
    for (const v of vehicles) {
      expect(Number.isFinite(v.lat)).toBe(true);
      expect(Number.isFinite(v.lng)).toBe(true);
      expect(v.heading).toBeGreaterThanOrEqual(0);
      expect(v.heading).toBeLessThan(360);
    }
  });
});
