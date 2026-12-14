import { useEffect, useState } from 'react';
import { Bell, BellOff, ChevronRight, Flag, Navigation, X } from 'lucide-react';
import { TripItinerary } from '../types/transit';
import { formatClockTime, formatDistance } from '../utils/geo';

interface GoNavigationOverlayProps {
  trip: TripItinerary;
  onStopGo: () => void;
}

export function GoNavigationOverlay({ trip, onStopGo }: GoNavigationOverlayProps) {
  const [legIndex, setLegIndex] = useState(0);
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  useEffect(() => {
    setLegIndex(0);
  }, [trip.id]);

  if (trip.legs.length === 0) return null;

  const safeIndex = Math.min(legIndex, trip.legs.length - 1);
  const currentLeg = trip.legs[safeIndex];
  const isLastLeg = safeIndex >= trip.legs.length - 1;

  const instructionTitle =
    currentLeg.type === 'walk'
      ? `Marchez vers ${currentLeg.toName}`
      : currentLeg.type === 'bike'
      ? `Roulez à vélo vers ${currentLeg.toName}`
      : `Prenez ${currentLeg.line?.shortName} jusqu’à ${currentLeg.toName}`;

  const instructionSubtitle =
    currentLeg.type === 'walk' || currentLeg.type === 'bike'
      ? `${currentLeg.durationMin} min • ${formatDistance(currentLeg.distanceMeters)}`
      : `${currentLeg.stopsCount ?? 1} arrêts • Descente prévue à ${
          currentLeg.arrivalTime ? formatClockTime(currentLeg.arrivalTime) : '--:--'
        }`;

  return (
    <>
      <div className="go-top-banner">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            fontWeight: 800,
            opacity: 0.92
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Navigation size={14} fill="currentColor" />
            MODE GO • ÉTAPE {safeIndex + 1}/{trip.legs.length}
          </span>
          <span>Arrivée {formatClockTime(trip.arrivalTime)}</span>
        </div>

        <div style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.2 }}>
          {instructionTitle}
        </div>
        <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.92 }}>
          {instructionSubtitle}
        </div>
      </div>

      <div className="go-bottom-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8
          }}
        >
          <button
            type="button"
            className={`filter-pill ${alertsEnabled ? 'is-active' : ''}`}
            onClick={() => setAlertsEnabled((v) => !v)}
          >
            {alertsEnabled ? <Bell size={13} /> : <BellOff size={13} />}
            {alertsEnabled ? 'Alerte descente activée' : 'Alerte coupée'}
          </button>

          <button
            type="button"
            className="filter-pill"
            onClick={() => {
              if (!isLastLeg) setLegIndex((i) => i + 1);
              else onStopGo();
            }}
          >
            {isLastLeg ? (
              <>
                <Flag size={13} />
                Arrivé !
              </>
            ) : (
              <>
                Étape suivante
                <ChevronRight size={13} />
              </>
            )}
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
              Durée totale estimée
            </div>
            <div style={{ fontSize: 17, fontWeight: 900 }}>
              {trip.totalDurationMin} min
            </div>
          </div>

          <button
            type="button"
            onClick={onStopGo}
            style={{
              border: 'none',
              background: '#ef4444',
              color: '#ffffff',
              borderRadius: 12,
              padding: '10px 16px',
              fontSize: 13,
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer'
            }}
          >
            <X size={15} />
            Terminer GO
          </button>
        </div>
      </div>
    </>
  );
}
