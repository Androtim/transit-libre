import { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  Crosshair,
  Home,
  MapPin,
  RefreshCw,
  Sparkles,
  X
} from 'lucide-react';
import { PRESET_CITIES } from '../data/presets';
import { geocodeSearch } from '../services/osmService';
import {
  AccentTheme,
  AppIconId,
  GeocodeResult,
  LatLng,
  ThemeMode,
  TransitLine,
  UserSettings
} from '../types/transit';

interface SettingsModalProps {
  settings: UserSettings;
  currentCenter: LatLng;
  lines: TransitLine[];
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSelectPresetCity: (cityId: string) => void;
  onUseGps: () => void;
  onRefreshOsm: () => void;
  onClose: () => void;
}

const ACCENT_OPTIONS: Array<{ id: AccentTheme; label: string; color: string }> = [
  { id: 'transit-green', label: 'Vert Transit', color: '#44B65B' },
  { id: 'ocean-blue', label: 'Bleu Océan', color: '#0EA5E9' },
  { id: 'royal-purple', label: 'Violet', color: '#8B5CF6' },
  { id: 'sunset-coral', label: 'Corail', color: '#F97316' },
  { id: 'midnight-teal', label: 'Turquoise', color: '#14B8A6' }
];

const APP_ICONS: Array<{ id: AppIconId; label: string; bg: string; fg: string }> = [
  { id: 'classic', label: 'Classique', bg: '#44B65B', fg: '#FFFFFF' },
  { id: 'dark', label: 'Sombre', bg: '#111827', fg: '#44B65B' },
  { id: 'neon', label: 'Néon', bg: '#0EA5E9', fg: '#FFFFFF' },
  { id: 'retro', label: 'Rétro', bg: '#F59E0B', fg: '#111827' },
  { id: 'pride', label: 'Prisme', bg: 'linear-gradient(135deg,#ec4899,#8b5cf6,#06b6d4)', fg: '#FFFFFF' },
  { id: 'minimal', label: 'Épuré', bg: '#E5E7EB', fg: '#111827' }
];

export function SettingsModal({
  settings,
  currentCenter,
  lines,
  onUpdateSettings,
  onSelectPresetCity,
  onUseGps,
  onRefreshOsm,
  onClose
}: SettingsModalProps) {
  const [editingPlace, setEditingPlace] = useState<'home' | 'work' | null>(null);
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<GeocodeResult[]>([]);

  useEffect(() => {
    if (!editingPlace || placeQuery.trim().length < 2) {
      setPlaceResults([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      geocodeSearch(placeQuery, currentCenter, lines).then((results) => {
        if (!cancelled) setPlaceResults(results);
      });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [editingPlace, placeQuery, currentCenter, lines]);

  return (
    <div className="modal-sheet" role="dialog" aria-label="Paramètres">
      <header className="modal-header">
        <h2 className="modal-title">Paramètres</h2>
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
        <div className="free-banner">
          <Sparkles size={24} style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 14, fontWeight: 900 }}>
              100 % Gratuit — Sans abonnement
            </div>
            <div style={{ fontSize: 12, opacity: 0.92 }}>
              Toutes les lignes, horaires complets, thèmes et icônes sont débloqués.
            </div>
          </div>
        </div>

        <div className="settings-group-title">Thème &amp; Apparence</div>
        <div className="settings-group">
          <div className="settings-row">
            <span style={{ fontSize: 14, fontWeight: 700 }}>Mode d’affichage</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {(
                [
                  ['light', 'Clair'],
                  ['dark', 'Sombre'],
                  ['oled', 'OLED']
                ] as Array<[ThemeMode, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`filter-pill ${settings.themeMode === id ? 'is-active' : ''}`}
                  onClick={() => onUpdateSettings({ themeMode: id })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Couleur d’accent</span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {ACCENT_OPTIONS.map((opt) => {
                const active = settings.accentTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    onClick={() => onUpdateSettings({ accentTheme: opt.id })}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      border: active ? '3px solid var(--text-primary)' : '2px solid transparent',
                      background: opt.color,
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    {active && <Check size={16} strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Icône de l’application</span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {APP_ICONS.map((icon) => {
                const active = settings.appIcon === icon.id;
                return (
                  <button
                    key={icon.id}
                    type="button"
                    onClick={() => onUpdateSettings({ appIcon: icon.id })}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      padding: 2
                    }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: icon.bg,
                        color: icon.fg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: 16,
                        boxShadow: active ? '0 0 0 3px var(--accent)' : 'none'
                      }}
                    >
                      T
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 600 }}>{icon.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="settings-group-title">Ville &amp; Données en direct</div>
        <div className="settings-group">
          <div
            className="settings-row"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              onUseGps();
              onClose();
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700 }}>
              <Crosshair size={16} style={{ color: 'var(--accent)' }} />
              Utiliser ma position GPS
            </span>
          </div>

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Villes prêtes hors-ligne</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {PRESET_CITIES.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  className="filter-pill"
                  onClick={() => {
                    onSelectPresetCity(city.id);
                    onClose();
                  }}
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>

          <div
            className="settings-row"
            style={{ cursor: 'pointer' }}
            onClick={onRefreshOsm}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700 }}>
              <RefreshCw size={16} style={{ color: 'var(--accent)' }} />
              Actualiser les arrêts OpenStreetMap
            </span>
          </div>
        </div>

        <div className="settings-group-title">Déplacements</div>
        <div className="settings-group">
          <div className="settings-row">
            <span style={{ fontSize: 14, fontWeight: 700 }}>Vitesse de marche</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {(
                [
                  [65, 'Lente'],
                  [80, 'Normale'],
                  [98, 'Rapide']
                ] as const
              ).map(([speed, label]) => (
                <button
                  key={speed}
                  type="button"
                  className={`filter-pill ${settings.walkSpeedMpm === speed ? 'is-active' : ''}`}
                  onClick={() => onUpdateSettings({ walkSpeedMpm: speed })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row">
            <span style={{ fontSize: 14, fontWeight: 700 }}>Rayon de recherche</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[500, 1000, 1800].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`filter-pill ${settings.searchRadiusMeters === r ? 'is-active' : ''}`}
                  onClick={() => onUpdateSettings({ searchRadiusMeters: r })}
                >
                  {r >= 1000 ? `${(r / 1000).toFixed(1).replace('.0', '')} km` : `${r} m`}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row">
            <span style={{ fontSize: 14, fontWeight: 700 }}>Bus animés sur la carte</span>
            <button
              type="button"
              className={`filter-pill ${settings.showVehicleMarkers ? 'is-active' : ''}`}
              onClick={() =>
                onUpdateSettings({ showVehicleMarkers: !settings.showVehicleMarkers })
              }
            >
              {settings.showVehicleMarkers ? 'Activés' : 'Masqués'}
            </button>
          </div>
        </div>

        <div className="settings-group-title">Lieux enregistrés</div>
        <div className="settings-group">
          <div
            className="settings-row"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setEditingPlace('home');
              setPlaceQuery('');
              setPlaceResults([]);
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Home size={17} style={{ color: 'var(--accent)' }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>Maison</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {settings.home ? settings.home.label : 'Appuyez pour définir'}
                </div>
              </div>
            </div>
          </div>

          <div
            className="settings-row"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setEditingPlace('work');
              setPlaceQuery('');
              setPlaceResults([]);
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Briefcase size={17} style={{ color: 'var(--accent)' }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>Travail</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {settings.work ? settings.work.label : 'Appuyez pour définir'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {editingPlace && (
          <div className="settings-group" style={{ padding: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
              Définir {editingPlace === 'home' ? 'Maison' : 'Travail'}
            </div>
            <input
              type="text"
              className="planner-input"
              placeholder="Rechercher une adresse ou un arrêt..."
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              autoFocus
            />
            {placeResults.map((res) => (
              <div
                key={res.id}
                className="settings-row"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  onUpdateSettings({
                    [editingPlace]: {
                      id: editingPlace,
                      label: res.name,
                      address: res.subtitle,
                      lat: res.lat,
                      lng: res.lng
                    }
                  });
                  setEditingPlace(null);
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <MapPin size={14} style={{ color: 'var(--accent)' }} />
                  <strong>{res.name}</strong> — {res.subtitle}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
