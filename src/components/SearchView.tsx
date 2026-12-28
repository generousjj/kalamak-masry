import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Search, Shuffle, Volume2, X } from 'lucide-react';
import { formatPronunciation, getDisplayArabic, hasArabic } from '../lib/arabic';
import { audioManager } from '../lib/audio';
import type { DictionaryIndex } from '../lib/search';
import type { PronunciationStyle, RawEntry, Topic } from '../lib/types';
import { EntryRow } from './EntryRow';

interface SearchViewProps {
  query: string;
  onQueryChange: (q: string) => void;
  index: DictionaryIndex;
  entries: RawEntry[];
  topics: Topic[];
  selectedId: number | null;
  bookmarks: Set<number>;
  playingId: number | null;
  recentSearches: string[];
  pronunciation: PronunciationStyle;
  showTashkeel: boolean;
  onSelectEntry: (entry: RawEntry) => void;
  onCommitSearch: (q: string) => void;
  onClearRecent: () => void;
  onOpenTopic: (topicId: number) => void;
}

const STARTER_TILES = [
  { label: 'Everyday', sub: 'Core 3amiya', topicId: 0, ar: 'عَامّيّة' },
  { label: 'Food & Drink', sub: '343 entries', topicId: 8, ar: 'أَكْل' },
  { label: 'Verbs', sub: 'Action roots', topicId: 56, ar: 'أَفْعال' },
  { label: 'Getting Around', sub: 'Cairo transit', topicId: 13, ar: 'مُواصلات' },
  { label: 'Time', sub: 'Days & hours', topicId: 50, ar: 'وَقْت' },
  { label: 'Feelings', sub: 'Moods & vibes', topicId: 32, ar: 'مشاعِر' },
];

export function SearchView({
  query,
  onQueryChange,
  index,
  entries,
  topics,
  selectedId,
  bookmarks,
  playingId,
  recentSearches,
  pronunciation,
  showTashkeel,
  onSelectEntry,
  onCommitSearch,
  onClearRecent,
  onOpenTopic,
}: SearchViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | 'w' | 'v' | 's'>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  // Pick a deterministic Word of the Day (only entries with romanization + audio)
  const wordOfDay = useMemo(() => {
    const candidates = entries.filter((e) => e.k !== 's' && e.r && e.au !== 0 && e.p.length <= 14);
    if (candidates.length === 0) return entries[0];
    const now = new Date();
    const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
    return candidates[daySeed % candidates.length];
  }, [entries]);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return index.search(query, 80, kindFilter);
  }, [query, kindFilter, index]);

  // Press '/' anywhere on desktop to jump into search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleRandom = () => {
    const pool = entries.filter((e) => e.k !== 's');
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) onSelectEntry(pick);
  };

  const isRtl = hasArabic(query);

  return (
    <div className="view">
      <div className="view-header">
        <div className="view-header-row" style={{ marginBottom: 10 }}>
          <h1 className="view-title">
            Kalamak <span className="ar-brand">كلامك</span>
          </h1>
          <button
            type="button"
            className="chip"
            onClick={handleRandom}
            title="Discover a random word"
            aria-label="Random word"
          >
            <Shuffle size={13} />
            Random
          </button>
        </div>

        <form
          className="search-box-wrap"
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) onCommitSearch(query.trim());
            if (results[0]) onSelectEntry(results[0].entry);
          }}
        >
          <span className="search-icon">
            <Search size={18} />
          </span>
          <input
            ref={inputRef}
            id="dictionary-search-input"
            type="search"
            className={`search-input${isRtl ? ' rtl-input' : ''}`}
            placeholder="Search Arabic, Franco, or English…"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => {
                onQueryChange('');
                inputRef.current?.focus();
              }}
            >
              <X size={17} />
            </button>
          )}
        </form>

        {query.trim() && (
          <div className="chip-row" role="tablist" aria-label="Filter results">
            {([
              ['all', 'All'],
              ['w', 'Words'],
              ['v', 'Verbs'],
              ['s', 'Phrases'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={kindFilter === key}
                className={`chip${kindFilter === key ? ' active' : ''}`}
                onClick={() => setKindFilter(key)}
              >
                {label}
              </button>
            ))}
            <span
              className="tabular"
              style={{
                marginLeft: 'auto',
                fontSize: 11.5,
                color: 'var(--ink-muted)',
                flexShrink: 0,
              }}
            >
              {results.length === 80 ? '80+' : results.length} found
            </span>
          </div>
        )}
      </div>

      <div className="scroll-area">
        {query.trim() ? (
          results.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No matches for “{query}”</div>
              <div style={{ fontSize: 13.5, maxWidth: 280 }}>
                Try searching with Franco digits (like <strong>3ayesh</strong>, <strong>7ayah</strong>), plain English, or Arabic without vowels.
              </div>
            </div>
          ) : (
            <div className="entry-list">
              {results.map(({ entry }) => (
                <EntryRow
                  key={entry.i}
                  entry={entry}
                  selected={selectedId === entry.i}
                  bookmarked={bookmarks.has(entry.i)}
                  playingId={playingId}
                  pronunciation={pronunciation}
                  showTashkeel={showTashkeel}
                  onSelect={(e) => {
                    onCommitSearch(query.trim());
                    onSelectEntry(e);
                  }}
                />
              ))}
            </div>
          )
        ) : (
          <div className="search-home">
            {wordOfDay && (
              <div
                role="button"
                tabIndex={0}
                className="word-of-day"
                onClick={() => onSelectEntry(wordOfDay)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectEntry(wordOfDay);
                  }
                }}
              >
                <div className="wod-top">
                  <span className="wod-badge">Word of the Day</span>
                  {wordOfDay.au !== 0 && (
                    <button
                      type="button"
                      className={`icon-btn${playingId === wordOfDay.i ? ' playing' : ''}`}
                      aria-label="Play word of the day"
                      onClick={(e) => {
                        e.stopPropagation();
                        void audioManager.play(wordOfDay);
                      }}
                    >
                      <Volume2 size={18} />
                    </button>
                  )}
                </div>
                <div className="wod-ar">{getDisplayArabic(wordOfDay, showTashkeel)}</div>
                {wordOfDay.r && (
                  <div className="wod-pron">
                    {formatPronunciation(wordOfDay, pronunciation)}
                  </div>
                )}
                <div className="wod-en">{wordOfDay.e}</div>
              </div>
            )}

            {recentSearches.length > 0 && (
              <div>
                <div className="section-label">
                  <span>Recent Searches</span>
                  <button type="button" className="section-action" onClick={onClearRecent}>
                    Clear
                  </button>
                </div>
                <div className="recent-chips">
                  {recentSearches.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="recent-chip"
                      onClick={() => onQueryChange(item)}
                    >
                      <Clock size={12} />
                      <span className={hasArabic(item) ? 'ar' : undefined}>{item}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="section-label">
                <span>Try Searching</span>
              </div>
              <div className="recent-chips">
                {['3ayesh', '7ayah', '2ahwa', 'coffee', 'to live', 'مصر', 'shokran'].map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    className="recent-chip"
                    onClick={() => onQueryChange(ex)}
                  >
                    <span className={hasArabic(ex) ? 'ar' : undefined}>{ex}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="section-label">
                <span>Quick Topics</span>
              </div>
              <div className="quick-grid">
                {STARTER_TILES.map((tile) => {
                  const topic = topics.find((t) => t.id === tile.topicId);
                  if (!topic) return null;
                  return (
                    <button
                      key={tile.topicId}
                      type="button"
                      className="quick-tile"
                      onClick={() => onOpenTopic(topic.id)}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{topic.name}</div>
                        <div className="quick-tile-sub tabular">{topic.count} entries</div>
                      </div>
                      <span className="quick-tile-ar">{tile.ar}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hero-card">
              <img src="./icons/icon-192.png" alt="Kalamak icon" className="hero-icon" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Offline Masry Dictionary</div>
                <div className="hero-stats tabular">
                  <span>
                    <strong>{entries.length.toLocaleString()}</strong> entries
                  </span>
                  <span>
                    <strong>{topics.length}</strong> topics
                  </span>
                  <span>
                    <strong>100%</strong> audio
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
