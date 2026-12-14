import { describe, expect, it } from 'vitest';
import { buildAppIconSvgDataUri } from '../../utils/appIcon';
import { getScheduleProvider } from '../scheduleProvider';

describe('scheduleProvider & appIcon', () => {
  it('exposes the estimated fallback schedule provider', () => {
    const provider = getScheduleProvider();
    expect(provider.id).toBe('estimated-offline');
    expect(provider.isRealtimeCapable).toBe(false);
  });

  it('generates valid SVG data URIs for app icons', () => {
    const uri = buildAppIconSvgDataUri('neon');
    expect(uri.startsWith('data:image/svg+xml,')).toBe(true);
    expect(decodeURIComponent(uri)).toContain('#0EA5E9');
  });
});
