import { Departure, OpenDataFeedInfo, TransitLine } from '../types/transit';
import { getFullDaySchedule, getUpcomingDepartures } from './scheduleEngine';

export interface TransitScheduleProvider {
  id: string;
  label: string;
  isRealtimeCapable: boolean;
  getUpcomingDepartures: (
    line: TransitLine,
    directionIndex: 0 | 1,
    stopIndex: number,
    now: Date,
    count?: number
  ) => Departure[];
  getFullDaySchedule: (
    line: TransitLine,
    directionIndex: 0 | 1,
    stopIndex: number,
    dayType: 'today' | 'tomorrow' | 'saturday' | 'sunday'
  ) => Array<{ hour: number; minutes: number[] }>;
}

export const estimatedScheduleProvider: TransitScheduleProvider = {
  id: 'estimated-offline',
  label: 'Horaires estimés (fallback hors-ligne)',
  isRealtimeCapable: false,
  getUpcomingDepartures,
  getFullDaySchedule
};

export function getScheduleProvider(): TransitScheduleProvider {
  return estimatedScheduleProvider;
}

const feedCache = new Map<string, OpenDataFeedInfo[]>();

export async function discoverFrenchOpenDataFeeds(
  cityQuery: string
): Promise<OpenDataFeedInfo[]> {
  const key = cityQuery.trim().toLowerCase();
  if (!key) return [];
  const cached = feedCache.get(key);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const url = `https://transport.data.gouv.fr/api/datasets?type=public-transit&q=${encodeURIComponent(
      cityQuery
    )}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];

    const data = (await res.json()) as Array<{
      title?: string;
      slug?: string;
      page_url?: string;
      publisher?: { name?: string };
      resources?: Array<{ format?: string }>;
    }>;

    const feeds: OpenDataFeedInfo[] = data.slice(0, 4).map((d) => {
      const formats = (d.resources ?? []).map((r) => (r.format ?? '').toLowerCase());
      const hasRealtime = formats.some((f) => f.includes('gtfs-rt') || f.includes('siri'));
      return {
        datasetTitle: d.title || 'Jeu de données transport',
        publisher: d.publisher?.name || 'transport.data.gouv.fr',
        hasRealtime,
        pageUrl:
          d.page_url ||
          (d.slug
            ? `https://transport.data.gouv.fr/datasets/${d.slug}`
            : 'https://transport.data.gouv.fr/')
      };
    });

    feedCache.set(key, feeds);
    return feeds;
  } catch {
    clearTimeout(timer);
    return [];
  }
}
