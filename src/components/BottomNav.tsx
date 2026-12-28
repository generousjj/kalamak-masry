import { Bookmark, BookOpen, GraduationCap, Search, SlidersHorizontal } from 'lucide-react';
import type { TabId } from '../lib/types';

interface BottomNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  dueCount: number;
}

const ITEMS: { id: TabId; label: string; Icon: typeof Search }[] = [
  { id: 'search', label: 'Search', Icon: Search },
  { id: 'browse', label: 'Topics', Icon: BookOpen },
  { id: 'study', label: 'Study', Icon: GraduationCap },
  { id: 'saved', label: 'Saved', Icon: Bookmark },
  { id: 'settings', label: 'More', Icon: SlidersHorizontal },
];

export function BottomNav({ activeTab, onSelect, dueCount }: BottomNavProps) {
  return (
    <nav className="nav-bar" aria-label="Main navigation">
      <div className="nav-brand">
        <img src="./icons/icon-192.png" alt="Kalamak" />
      </div>
      {ITEMS.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            id={`nav-${id}`}
            type="button"
            className={`nav-item${active ? ' active' : ''}`}
            onClick={() => onSelect(id)}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={20} strokeWidth={active ? 2.15 : 1.75} />
            <span>{label}</span>
            {id === 'study' && dueCount > 0 && (
              <span className="nav-badge tabular" aria-label={`${dueCount} cards due`}>
                {dueCount > 99 ? '99+' : dueCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
