import { X, Search } from 'lucide-react';
import type { PronunciationStyle, RawEntry } from '../lib/types';
import { EntryRow } from './EntryRow';

interface WordPopupProps {
  token: string;
  matches: RawEntry[];
  bookmarks: Set<number>;
  playingId: number | null;
  pronunciation: PronunciationStyle;
  showTashkeel: boolean;
  onClose: () => void;
  onOpenEntry: (entry: RawEntry) => void;
  onSearchQuery: (query: string) => void;
}

export function WordPopup({
  token,
  matches,
  bookmarks,
  playingId,
  pronunciation,
  showTashkeel,
  onClose,
  onOpenEntry,
  onSearchQuery,
}: WordPopupProps) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Word lookup">
      <div className="sheet-card" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span className="ar" style={{ fontSize: 24, fontWeight: 700 }}>
              {token}
            </span>
            <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              {matches.length} {matches.length === 1 ? 'match' : 'matches'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className="icon-btn"
              title="Search in full dictionary"
              aria-label="Search full dictionary"
              onClick={() => {
                onSearchQuery(token);
                onClose();
              }}
            >
              <Search size={18} />
            </button>
            <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="sheet-body">
          {matches.length === 0 ? (
            <div className="empty-state" style={{ padding: '28px 20px' }}>
              <div className="empty-state-title">No exact entry found</div>
              <div style={{ fontSize: 13 }}>
                Try searching the root or base form without prefixes.
              </div>
              <button
                type="button"
                className="action-btn primary"
                style={{ marginTop: 8 }}
                onClick={() => {
                  onSearchQuery(token);
                  onClose();
                }}
              >
                <Search size={15} />
                Search “{token}”
              </button>
            </div>
          ) : (
            matches.map((entry) => (
              <EntryRow
                key={entry.i}
                entry={entry}
                bookmarked={bookmarks.has(entry.i)}
                playingId={playingId}
                pronunciation={pronunciation}
                showTashkeel={showTashkeel}
                onSelect={(e) => {
                  onOpenEntry(e);
                  onClose();
                }}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
