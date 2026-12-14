import { describe, expect, it } from 'vitest';
import { PRESET_CITIES } from '../../data/presets';
import { getFullDaySchedule, getLiveVehicles, getUpcomingDepartures } from '../scheduleEngine';

describe('scheduleEngine', () => {
  const aixLine = PRESET_CITIES[0].lines[0];

  it('returns monotonic upcoming departures marked as estimated', () => {
    const now = new Date(2026, 11, 14, 9, 15, 0);
    const deps = getUpcomingDepartures(aixLine, 0, 1, now, 5);
    expect(deps.length).toBe(5);
    for (let i = 0; i < deps.length; i++) {
      expect(deps[i].source).toBe('estimated');
      expect(deps[i].isRealTime).toBe(false);
      if (i > 0) {
        expect(deps[i].estimatedTime.getTime()).toBeGreaterThanOrEqual(
          deps[i - 1].estimatedTime.getTime()
        );
      }
    }
  });

  it('generates a full day timetable', () => {
    const sched = getFullDaySchedule(aixLine, 0, 0, 'today');
    expect(sched.length).toBeGreaterThan(10);
    expect(sched[0].minutes.length).toBeGreaterThan(0);
  });

  it('computes live vehicle positions along lines', () => {
    const now = new Date(2026, 11, 14, 10, 0, 0);
    const vehicles = getLiveVehicles(PRESET_CITIES[0].lines, now);
    expect(vehicles.length).toBeGreaterThan(0);
    for (const v of vehicles) {
      expect(Number.isFinite(v.lat)).toBe(true);
      expect(Number.isFinite(v.lng)).toBe(true);
    }
  });
});
