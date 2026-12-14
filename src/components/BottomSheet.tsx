import { memo, useRef, useState } from 'react';
import { RefreshCw, Star } from 'lucide-react';
import { Departure, SavedPlace, TransitLine } from '../types/transit';
import { LineCard } from './LineCard';
import { SearchBar } from './SearchBar';

export type SheetSnap = 'collapsed' | 'half' | 'expanded';
export type LineFilter = 'all' | 'favorites' | 'bus' | 'rail';

interface NearbyLineItem {
  line: TransitLine;
  directionIndex: 0 | 1;
  nearestStopName: string;
  walkDistanceMeters: number;
  departures: Departure[];
  isFavorite: boolean;
}

interface BottomSheetProps {
  snap: SheetSnap;
  onSnapChange: (snap: SheetSnap) => void;
  filter: LineFilter;
  onFilterChange: (filter: LineFilter) => void;
  items: NearbyLineItem[];
  totalCount: number;
  favoritesCount: number;
  sourceLabel: string;
  isLoadingOsm: boolean;
  onRefreshOsm: () => void;
  walkSpeedMpm: number;
  home: SavedPlace | null;
  work: SavedPlace | null;
  onOpenPlanner: () => void;
  onQuickPlace: (kind: 'home' | 'work') => void;
  onSelectLine: (line: TransitLine) => void;
  onSwapDirection: (lineId: string) => void;
  onToggleFavorite: (lineId: string) => void;
}

const SNAP_PERCENT: Record<SheetSnap, number> = {
  collapsed: 27,
  half: 57,
  expanded: 88
};

export const BottomSheet = memo(function BottomSheet({
  snap,
  onSnapChange,
  filter,
  onFilterChange,
  items,
  totalCount,
  favoritesCount,
  sourceLabel,
  isLoadingOsm,
  onRefreshOsm,
  walkSpeedMpm,
  home,
  work,
  onOpenPlanner,
  onQuickPlace,
  onSelectLine,
  onSwapDirection,
  onToggleFavorite
}: BottomSheetProps) {
  const [dragHeightPct, setDragHeightPct] = useState<number | null>(null);
  const dragStartRef = useRef<{ y: number; startPct: number } | null>(null);

  const activeHeightPct = dragHeightPct ?? SNAP_PERCENT[snap];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStartRef.current = {
      y: e.clientY,
      startPct: SNAP_PERCENT[snap]
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dy = dragStartRef.current.y - e.clientY;
    const deltaPct = (dy / window.innerHeight) * 100;
    const next = Math.max(22, Math.min(90, dragStartRef.current.startPct + deltaPct));
    setDragHeightPct(next);
  };

  const handlePointerUp = () => {
    if (!dragStartRef.current) return;
    const finalPct = dragHeightPct ?? SNAP_PERCENT[snap];
    dragStartRef.current = null;
    setDragHeightPct(null);

    if (finalPct < 40) onSnapChange('collapsed');
    else if (finalPct < 72) onSnapChange('half');
    else onSnapChange('expanded');
  };

  return (
    <section
      className={`bottom-sheet ${dragHeightPct === null ? 'is-animating' : ''}`}
      style={{ height: `${activeHeightPct}%` }}
      aria-label="Lignes à proximité"
    >
      <div
        className="sheet-drag-zone"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="sheet-handle" />
      </div>

      <SearchBar
        home={home}
        work={work}
        onOpenPlanner={onOpenPlanner}
        onQuickPlace={onQuickPlace}
      />

      <div className="sheet-filters">
        <button
          type="button"
          className={`filter-pill ${filter === 'all' ? 'is-active' : ''}`}
          onClick={() => onFilterChange('all')}
        >
          À proximité ({totalCount})
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'favorites' ? 'is-active' : ''}`}
          onClick={() => onFilterChange('favorites')}
        >
          <Star size={12} fill={filter === 'favorites' ? 'currentColor' : 'none'} />
          Favoris{favoritesCount > 0 ? ` (${favoritesCount})` : ''}
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'bus' ? 'is-active' : ''}`}
          onClick={() => onFilterChange('bus')}
        >
          Bus
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'rail' ? 'is-active' : ''}`}
          onClick={() => onFilterChange('rail')}
        >
          Train, Métro &amp; Tram
        </button>
      </div>

      <div className="sheet-status-row">
        <span>{sourceLabel} • Toutes les lignes débloquées</span>
        <button
          type="button"
          onClick={onRefreshOsm}
          style={{
            border: 'none',
            background: 'transparent',
            color: 'var(--accent-dark)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <RefreshCw size={12} className={isLoadingOsm ? 'radar-pulse' : ''} />
          {isLoadingOsm ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      <div className="sheet-scroll">
        {items.length === 0 ? (
          <div style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Aucune ligne dans ce filtre</div>
            <div style={{ fontSize: 13 }}>
              Déplacez la carte ou changez de filtre pour voir toutes les lignes gratuites autour de vous.
            </div>
          </div>
        ) : (
          items.map((item) => (
            <LineCard
              key={item.line.id}
              line={item.line}
              directionIndex={item.directionIndex}
              nearestStopName={item.nearestStopName}
              walkDistanceMeters={item.walkDistanceMeters}
              walkSpeedMpm={walkSpeedMpm}
              departures={item.departures}
              isFavorite={item.isFavorite}
              onSelect={() => onSelectLine(item.line)}
              onSwapDirection={() => onSwapDirection(item.line.id)}
              onToggleFavorite={() => onToggleFavorite(item.line.id)}
            />
          ))
        )}
      </div>
    </section>
  );
});
