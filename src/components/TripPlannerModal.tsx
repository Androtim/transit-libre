import { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Briefcase,
  Footprints,
  Home,
  Leaf,
  MapPin,
  Navigation,
  X
} from 'lucide-react';
import { geocodeSearch } from '../services/osmService';
import { planTrips } from '../services/tripPlanner';
import {
  GeocodeResult,
  LatLng,
  TransitLine,
  TripItinerary,
  UserSettings
} from '../types/transit';
import { formatClockTime, formatDistance, getContrastTextColor } from '../utils/geo';
import { ModeIcon } from './ModeIcon';

interface TripPlannerModalProps {
  currentCenter: LatLng;
  lines: TransitLine[];
  settings: UserSettings;
  initialDestination: { name: string; coords: LatLng } | null;
  onClose: () => void;
  onPreviewTrip: (trip: TripItinerary | null) => void;
  onStartGo: (trip: TripItinerary) => void;
}

export function TripPlannerModal({
  currentCenter,
  lines,
  settings,
  initialDestination,
  onClose,
  onPreviewTrip,
  onStartGo
}: TripPlannerModalProps) {
  const [originText, setOriginText] = useState('Ma position actuelle');
  const [originCoords, setOriginCoords] = useState<LatLng>(currentCenter);
  const [destText, setDestText] = useState(initialDestination?.name ?? '');
  const [destCoords, setDestCoords] = useState<LatLng | null>(
    initialDestination?.coords ?? null
  );
  const [activeField, setActiveField] = useState<'origin' | 'dest'>('dest');
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [itineraries, setItineraries] = useState<TripItinerary[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  // Autocomplete search
  useEffect(() => {
    const q = activeField === 'origin' ? originText : destText;
    if (
      !q ||
      q === 'Ma position actuelle' ||
      q.trim().length < 2 ||
      (activeField === 'dest' && destCoords !== null)
    ) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      geocodeSearch(q, currentCenter, lines).then((res) => {
        setSuggestions(res);
      });
    }, 220);

    return () => clearTimeout(timer);
  }, [originText, destText, activeField, currentCenter, lines]);

  // Compute itineraries whenever origin & destination are set
  useEffect(() => {
    if (!destCoords) {
      setItineraries([]);
      return;
    }
    const results = planTrips(
      originCoords,
      originText || 'Départ',
      destCoords,
      destText || 'Destination',
      lines,
      settings,
      new Date()
    );
    setItineraries(results);
    if (results.length > 0) {
      setSelectedTripId(results[0].id);
      onPreviewTrip(results[0]);
    } else {
      onPreviewTrip(null);
    }
  }, [originCoords, destCoords, originText, destText, lines, settings]);

  const handleSelectSuggestion = (item: GeocodeResult) => {
    if (activeField === 'origin') {
      setOriginText(item.name);
      setOriginCoords({ lat: item.lat, lng: item.lng });
      setActiveField('dest');
    } else {
      setDestText(item.name);
      setDestCoords({ lat: item.lat, lng: item.lng });
    }
    setSuggestions([]);
  };

  const handleSwap = () => {
    if (!destCoords) return;
    const prevOriginText = originText;
    const prevOriginCoords = originCoords;
    setOriginText(destText);
    setOriginCoords(destCoords);
    setDestText(prevOriginText);
    setDestCoords(prevOriginCoords);
  };

  // Quick local stop suggestions when destination is empty
  const quickStops = lines
    .flatMap((l) => l.directions[0].stops.slice(0, 2).map((s) => ({ line: l, stop: s })))
    .slice(0, 5);

  return (
    <div className="modal-sheet" role="dialog" aria-label="Planifier un trajet">
      <header className="modal-header">
        <h2 className="modal-title">Itinéraire</h2>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Fermer"
        >
          <X size={18} />
        </button>
      </header>

      <div className="modal-scroll">
        <div className="planner-inputs-card">
          <div className="planner-fields">
            <input
              type="text"
              className="planner-input"
              value={originText}
              onFocus={() => {
                setActiveField('origin');
                if (originText === 'Ma position actuelle') setOriginText('');
              }}
              onChange={(e) => setOriginText(e.target.value)}
              placeholder="Point de départ"
            />
            <input
              type="text"
              className="planner-input"
              value={destText}
              autoFocus={!initialDestination}
              onFocus={() => setActiveField('dest')}
              onChange={(e) => {
                setDestText(e.target.value);
                setDestCoords(null);
              }}
              placeholder="Où allez-vous ?"
            />
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={handleSwap}
            title="Inverser départ et arrivée"
          >
            <ArrowUpDown size={16} />
          </button>
        </div>

        {/* Saved places shortcuts */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {settings.home && (
            <button
              type="button"
              className="filter-pill"
              onClick={() => {
                setDestText(settings.home!.label);
                setDestCoords({ lat: settings.home!.lat, lng: settings.home!.lng });
              }}
            >
              <Home size={13} />
              Maison
            </button>
          )}
          {settings.work && (
            <button
              type="button"
              className="filter-pill"
              onClick={() => {
                setDestText(settings.work!.label);
                setDestCoords({ lat: settings.work!.lat, lng: settings.work!.lng });
              }}
            >
              <Briefcase size={13} />
              Travail
            </button>
          )}
          {!destCoords &&
            quickStops.map(({ line, stop }) => (
              <button
                key={`${line.id}-${stop.id}`}
                type="button"
                className="filter-pill"
                onClick={() => {
                  setDestText(stop.name);
                  setDestCoords({ lat: stop.lat, lng: stop.lng });
                  setSuggestions([]);
                }}
              >
                <MapPin size={12} />
                {stop.name}
              </button>
            ))}
        </div>

        {/* Autocomplete dropdown */}
        {suggestions.length > 0 && (
          <div className="settings-group">
            {suggestions.map((item) => (
              <div
                key={item.id}
                className="settings-row"
                style={{ cursor: 'pointer' }}
                onClick={() => handleSelectSuggestion(item)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <MapPin size={16} style={{ color: 'var(--accent)' }} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {item.subtitle}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Itineraries list */}
        {destCoords && (
          <>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--text-secondary)',
                paddingLeft: 4
              }}
            >
              {itineraries.length > 0
                ? `${itineraries.length} itinéraires proposés — Départ maintenant`
                : 'Aucun itinéraire trouvé à proximité'}
            </div>

            {itineraries.map((trip) => {
              const isSelected = trip.id === selectedTripId;
              return (
                <div
                  key={trip.id}
                  className={`itinerary-card ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => {
                    setSelectedTripId(trip.id);
                    onPreviewTrip(trip);
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {formatClockTime(trip.departureTime)} →{' '}
                      {formatClockTime(trip.arrivalTime)}
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 900 }}>
                      {trip.totalDurationMin} min
                    </div>
                  </div>

                  <div className="itinerary-badges">
                    {trip.legs.map((leg, idx) =>
                      leg.type === 'walk' ? (
                        <span
                          key={idx}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            fontSize: 12,
                            fontWeight: 700,
                            color: 'var(--text-secondary)'
                          }}
                        >
                          <Footprints size={13} />
                          {leg.durationMin}m
                        </span>
                      ) : (
                        <span
                          key={idx}
                          className="transit-badge"
                          style={{
                            backgroundColor: leg.line?.color || 'var(--accent)',
                            color: getContrastTextColor(leg.line?.color || '#44B65B')
                          }}
                        >
                          {leg.line && <ModeIcon mode={leg.line.mode} size={13} />}
                          {leg.line?.shortName}
                        </span>
                      )
                    )}
                  </div>

                  {isSelected && (
                    <div
                      style={{
                        borderTop: '1px solid var(--border)',
                        paddingTop: 10,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8
                      }}
                    >
                      {trip.legs.map((leg, i) => (
                        <div
                          key={i}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 12.5,
                            gap: 8
                          }}
                        >
                          <span>
                            {leg.type === 'walk' ? (
                              <>
                                🚶 Marcher vers <strong>{leg.toName}</strong> (
                                {formatDistance(leg.distanceMeters)})
                              </>
                            ) : (
                              <>
                                <strong>
                                  {leg.line?.shortName}
                                </strong>{' '}
                                de {leg.fromName} à <strong>{leg.toName}</strong> ({leg.stopsCount}{' '}
                                arrêts)
                              </>
                            )}
                          </span>
                          <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                            {leg.durationMin} min
                          </span>
                        </div>
                      ))}

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginTop: 4
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 12,
                            fontWeight: 700,
                            color: 'var(--accent-dark)'
                          }}
                        >
                          <Leaf size={14} />
                          {trip.co2SavedGrams} g CO₂ économisés
                        </span>

                        <button
                          type="button"
                          className="go-pill-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartGo(trip);
                          }}
                        >
                          <Navigation size={15} fill="currentColor" />
                          GO
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
