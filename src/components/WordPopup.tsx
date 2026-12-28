import { Search, X } from 'lucide-react';
import type { MorphemeAnalysis } from '../lib/morphology';
import type { PronunciationStyle, RawEntry } from '../lib/types';
import { EntryRow } from './EntryRow';

interface WordPopupProps {
  token: string;
  analysis?: MorphemeAnalysis | null;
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
  analysis,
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
            <span className="ar" style={{ fontSize: 22, fontWeight: 500 }}>
              {token}
            </span>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {matches.length} {matches.length === 1 ? 'match' : 'matches'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 2 }}>
            <button
              type="button"
              className="icon-btn"
              title="Search in dictionary"
              aria-label="Search full dictionary"
              onClick={() => {
                onSearchQuery(token);
                onClose();
              }}
            >
              <Search size={16} />
            </button>
            <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {analysis && analysis.isAffixed && (
          <div className="sheet-morph-bar">
            {analysis.prefixes.map((p, idx) => (
              <span key={`p-${idx}`}>
                <span className="morph-part affix">{p.form}-</span>{' '}
                <span className="morph-role">({p.label})</span>
                <span className="morph-plus"> + </span>
              </span>
            ))}
            <span className="morph-part ar" style={{ fontSize: 16 }}>
              {analysis.stemText}
            </span>
            {analysis.suffixes.map((s, idx) => (
              <span key={`s-${idx}`}>
                <span className="morph-plus"> + </span>
                <span className="morph-part affix">-{s.form}</span>{' '}
                <span className="morph-role">({s.label})</span>
              </span>
            ))}
          </div>
        )}

        <div className="sheet-body">
          {matches.length === 0 ? (
            <div className="empty-state" style={{ padding: '26px 20px' }}>
              <div className="empty-state-title">No exact entry found</div>
              {analysis?.core ? (
                <div style={{ fontSize: 13.5, color: 'var(--ink)' }}>
                  <span className="ar" style={{ fontSize: 18 }}>{analysis.core.ar}</span> ·{' '}
                  <span style={{ color: 'var(--accent)' }}>{analysis.core.fr}</span> —{' '}
                  {analysis.core.en}
                </div>
              ) : (
                <div style={{ fontSize: 13 }}>
                  Try searching the root or base word in the dictionary.
                </div>
              )}
              <button
                type="button"
                className="btn primary"
                style={{ marginTop: 10 }}
                onClick={() => {
                  onSearchQuery(token);
                  onClose();
                }}
              >
                <Search size={14} />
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
