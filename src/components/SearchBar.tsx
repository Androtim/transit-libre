import { Briefcase, Home, Search } from 'lucide-react';
import { SavedPlace } from '../types/transit';

interface SearchBarProps {
  home: SavedPlace | null;
  work: SavedPlace | null;
  onOpenPlanner: () => void;
  onQuickPlace: (kind: 'home' | 'work') => void;
}

export function SearchBar({ home, work, onOpenPlanner, onQuickPlace }: SearchBarProps) {
  return (
    <div className="search-bar-wrap">
      <div className="search-bar-card">
        <button
          type="button"
          className="search-bar-trigger"
          onClick={onOpenPlanner}
          aria-label="Où allons-nous ?"
        >
          <Search size={20} strokeWidth={2.6} style={{ color: 'var(--accent)' }} />
          <span className="search-bar-placeholder">Où allons-nous ?</span>
        </button>

        <button
          type="button"
          className={`search-quick-btn ${home ? 'is-configured' : ''}`}
          onClick={() => onQuickPlace('home')}
          title={home ? `Aller à Maison (${home.label})` : 'Configurer Maison'}
          aria-label="Maison"
        >
          <Home size={18} strokeWidth={2.2} />
        </button>

        <button
          type="button"
          className={`search-quick-btn ${work ? 'is-configured' : ''}`}
          onClick={() => onQuickPlace('work')}
          title={work ? `Aller à Travail (${work.label})` : 'Configurer Travail'}
          aria-label="Travail"
        >
          <Briefcase size={18} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
