import { AlertTriangle, ArrowLeftRight, Star } from 'lucide-react';
import { Departure, TransitLine } from '../types/transit';
import { formatWalkTime, getContrastTextColor } from '../utils/geo';
import { LiveRadarIcon, ModeIcon } from './ModeIcon';

interface LineCardProps {
  line: TransitLine;
  directionIndex: 0 | 1;
  nearestStopName: string;
  walkDistanceMeters: number;
  walkSpeedMpm: number;
  departures: Departure[];
  isFavorite: boolean;
  onSelect: () => void;
  onSwapDirection: () => void;
  onToggleFavorite: () => void;
}

export function LineCard({
  line,
  directionIndex,
  nearestStopName,
  walkDistanceMeters,
  walkSpeedMpm,
  departures,
  isFavorite,
  onSelect,
  onSwapDirection,
  onToggleFavorite
}: LineCardProps) {
  const textColor = getContrastTextColor(line.color);
  const dir = line.directions[directionIndex];
  const nextDep = departures[0];
  const secondaryDeps = departures.slice(1, 3);

  return (
    <div
      className="line-card"
      style={{ backgroundColor: line.color, color: textColor }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      <div className="line-card-left">
        <div className="line-card-header">
          <ModeIcon mode={line.mode} size={18} />
          <span className="line-card-short">{line.shortName}</span>
          <button
            type="button"
            className="line-card-dir-btn"
            onClick={(e) => {
              e.stopPropagation();
              onSwapDirection();
            }}
            title="Changer de direction"
          >
            <ArrowLeftRight size={12} strokeWidth={2.5} />
            <span className="line-card-dir-text">→ {dir.headsign}</span>
          </button>
        </div>

        <div className="line-card-stop">
          {formatWalkTime(walkDistanceMeters, walkSpeedMpm)} • {nearestStopName}
        </div>

        {line.alert && (
          <div className="line-card-alert-pill">
            <AlertTriangle size={11} />
            <span>{line.alert.title}</span>
          </div>
        )}
      </div>

      <div className="line-card-right">
        <div className="line-card-top-actions">
          {nextDep?.isRealTime && <LiveRadarIcon size={14} />}
          <button
            type="button"
            className="line-fav-btn"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          >
            <Star
              size={16}
              fill={isFavorite ? 'currentColor' : 'none'}
              strokeWidth={2.3}
            />
          </button>
        </div>

        <div className="line-countdown-row">
          <span className="line-countdown-num">
            {nextDep ? (nextDep.minutesAway === 0 ? '0' : nextDep.minutesAway) : '--'}
          </span>
          <span className="line-countdown-unit">min</span>
        </div>

        <div className="line-secondary-deps">
          {secondaryDeps.length > 0
            ? `${secondaryDeps.map((d) => d.minutesAway).join(', ')} min`
            : 'Fin de service'}
        </div>
      </div>
    </div>
  );
}
