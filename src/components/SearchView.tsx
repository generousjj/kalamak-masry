import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Clock, Search, Shuffle, Volume2, X } from 'lucide-react';
import { formatPronunciation, getDisplayArabic, hasArabic } from '../lib/arabic';
import { audioManager } from '../lib/audio';
import type { MorphemeAnalysis } from '../lib/morphology';
import type { DictionaryIndex, SearchLang } from '../lib/search';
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
  onRandom: () => void;
}

const SAMPLE_PHRASES = [
  { q: '3ala mihlak', note: 'on your ease (take your time)' },
  { q: 'shughlak', note: 'shughl + -ak (your work)' },
  { q: 'sa7biti', note: 'sa7ba + -i (my girlfriend)' },
  { q: 'على مهلك', note: 'Arabic phrase breakdown' },
];

const QUICK_TOPICS = [0, 8, 56, 13, 50, 32];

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
  onRandom,
}: SearchViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | 'w' | 'v' | 's'>('all');
  const [langFilter, setLangFilter] = useState<SearchLang>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  const wordOfDay = useMemo(() => {
    const candidates = entries.filter((e) => e.k !== 's' && e.r && e.au !== 0 && e.p.length <= 14);
    if (candidates.length === 0) return entries[0];
    const now = new Date();
    const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
    return candidates[daySeed % candidates.length];
  }, [entries]);

  useEffect(() => audioManager.preload(wordOfDay), [wordOfDay]);

  const isRtl = hasArabic(query);
  // Arabic script can only match Arabic, so the language filter applies to Latin-script queries only
  const lang: SearchLang = isRtl ? 'all' : langFilter;

  const breakdown = useMemo(() => {
    if (!query.trim() || lang === 'en') return null;
    return index.analyzePhrase(query);
  }, [query, lang, index]);

  const englishGroups = useMemo(() => {
    if (!query.trim() || lang === 'ar' || breakdown?.hasUsefulBreakdown) return null;
    return index.analyzeEnglishWords(query);
  }, [query, lang, breakdown, index]);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return index.search(query, 80, kindFilter, lang);
  }, [query, kindFilter, lang, index]);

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

  // iOS slides the whole page under the status bar while the keyboard is open; pin it back
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const pin = () => {
      if (vv.scale === 1 && (window.scrollY > 0 || vv.offsetTop > 0)) window.scrollTo(0, 0);
    };
    vv.addEventListener('resize', pin);
    vv.addEventListener('scroll', pin);
    return () => {
      vv.removeEventListener('resize', pin);
      vv.removeEventListener('scroll', pin);
    };
  }, []);

  const handleRandom = onRandom;

  const renderSegment = (seg: MorphemeAnalysis, idx: number) => {
    const gloss = seg.entry ? seg.entry.e : seg.core ? seg.core.en : null;
    const ar = seg.entry
      ? getDisplayArabic(seg.entry, showTashkeel)
      : seg.core
      ? seg.core.ar
      : seg.original;
    const pron = seg.entry
      ? formatPronunciation(seg.entry, pronunciation)
      : seg.core
      ? seg.core.fr
      : '';
    const clickable = Boolean(seg.entry);

    return (
      <div
        key={`${seg.original}-${idx}`}
        role={clickable ? 'button' : undefined}
        tabIndex={clickable ? 0 : undefined}
        className={`breakdown-row${clickable ? ' clickable' : ''}`}
        onClick={() => {
          if (seg.entry) {
            onCommitSearch(query.trim());
            onSelectEntry(seg.entry);
          }
        }}
        onKeyDown={(e) => {
          if (clickable && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onSelectEntry(seg.entry!);
          }
        }}
      >
        <div className="breakdown-row-left">
          <div className={`breakdown-gloss${gloss ? '' : ' muted'}`}>
            {gloss || 'No match in dictionary'}
          </div>
          <div className="breakdown-morph">
            {(() => {
              const useAr =
                seg.prefixes.some((p) => hasArabic(p.form)) ||
                seg.suffixes.some((s) => hasArabic(s.form));
              return (
                <>
                  {seg.prefixes.map((p, i) => (
                    <span key={`p-${i}`}>
                      <span className={`morph-part affix${hasArabic(p.form) ? ' ar' : ''}`}>
                        {p.form}-
                      </span>{' '}
                      <span className="morph-role">({p.label})</span>
                      <span className="morph-plus"> + </span>
                    </span>
                  ))}
                  <span className={`morph-part${useAr ? ' ar' : ''}`}>
                    {useAr ? ar : pron || seg.original}
                  </span>
                  {seg.suffixes.map((s, i) => (
                    <span key={`s-${i}`}>
                      <span className="morph-plus"> + </span>
                      <span className={`morph-part affix${hasArabic(s.form) ? ' ar' : ''}`}>
                        -{s.form}
                      </span>{' '}
                      <span className="morph-role">({s.label})</span>
                    </span>
                  ))}
                </>
              );
            })()}
          </div>
        </div>
        <div className="breakdown-ar">{ar}</div>
      </div>
    );
  };

  const showResultsHeader = query.trim().length > 0;

  return (
    <div className="view">
      <div className="view-header">
        <div className="search-row">
          <form
            className="search-box-wrap"
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) onCommitSearch(query.trim());
              if (results[0]) onSelectEntry(results[0].entry);
              else if (breakdown?.segments.find((s) => s.entry)?.entry) {
                onSelectEntry(breakdown.segments.find((s) => s.entry)!.entry!);
              }
            }}
          >
            <span className="search-icon">
              <Search size={16} />
            </span>
            <input
              ref={inputRef}
              id="dictionary-search-input"
              type="search"
              className={`search-input${isRtl ? ' rtl-input' : ''}`}
              placeholder="Arabic, Franco, phrase, or English…"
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
                <X size={15} />
              </button>
            )}
          </form>
          <button
            type="button"
            className="icon-btn"
            onClick={handleRandom}
            title="Random word"
            aria-label="Random word"
          >
            <Shuffle size={16} />
          </button>
        </div>

        {showResultsHeader && !isRtl && (
          <div className="underline-tabs" role="tablist" aria-label="Search language">
            {([
              ['all', 'Both languages'],
              ['en', 'English only'],
              ['ar', 'Arabic only'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={langFilter === key}
                className={`u-tab${langFilter === key ? ' active' : ''}`}
                onClick={() => setLangFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {showResultsHeader && (
          <div className="underline-tabs" role="tablist" aria-label="Filter results">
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
                className={`u-tab${kindFilter === key ? ' active' : ''}`}
                onClick={() => setKindFilter(key)}
              >
                {label}
              </button>
            ))}
            <span className="u-tab-meta tabular">
              {results.length === 80 ? '80+' : results.length}
            </span>
          </div>
        )}
      </div>

      <div
        className="scroll-area"
        // Dragging the results dismisses the keyboard, as in native iOS lists
        onTouchMove={() => {
          if (document.activeElement === inputRef.current) inputRef.current?.blur();
        }}
      >
        {query.trim() ? (
          <>
            {breakdown && breakdown.hasUsefulBreakdown && (
              <div className="breakdown-block" id="phrase-breakdown">
                <div className="breakdown-header">
                  <span>
                    {breakdown.segments.length > 1 ? 'Phrase Breakdown' : 'Root & Affixes'}
                  </span>
                  <span style={{ fontWeight: 500, letterSpacing: 0, textTransform: 'none' }}>
                    {breakdown.segments.filter((s) => s.entry || s.core).length}/
                    {breakdown.segments.length} matched
                  </span>
                </div>
                {breakdown.segments.map((seg, i) => renderSegment(seg, i))}
              </div>
            )}

            {englishGroups && englishGroups.length >= 2 && (
              <div className="breakdown-block" id="english-breakdown">
                <div className="breakdown-header">
                  <span>Word by Word</span>
                  <span style={{ fontWeight: 500, letterSpacing: 0, textTransform: 'none' }}>
                    {englishGroups.filter((g) => g.entries.length > 0).length}/
                    {englishGroups.length} matched
                  </span>
                </div>
                {englishGroups.map((grp) => {
                  const top = grp.entries[0];
                  return (
                    <div
                      key={grp.word}
                      className={`breakdown-row${top ? ' clickable' : ''}`}
                      role={top ? 'button' : undefined}
                      tabIndex={top ? 0 : undefined}
                      onClick={() => {
                        if (top) {
                          onCommitSearch(query.trim());
                          onSelectEntry(top);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (top && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          onSelectEntry(top);
                        }
                      }}
                    >
                      <div className="breakdown-row-left">
                        <div className={`breakdown-gloss${top ? '' : ' muted'}`}>
                          {grp.word}
                          {grp.matchedVia ? (
                            <span style={{ color: 'var(--ink-muted)', fontWeight: 400, fontSize: 12 }}>
                              {' '}
                              → {grp.matchedVia}
                            </span>
                          ) : null}
                        </div>
                        <div className="breakdown-morph" style={{ flexWrap: 'wrap', gap: 6 }}>
                          {grp.entries.length > 0 ? (
                            grp.entries.map((entry, i) => (
                              <span key={entry.i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                {i > 0 && <span className="morph-plus">·</span>}
                                <span
                                  className="morph-part"
                                  style={{ cursor: 'pointer' }}
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    onCommitSearch(query.trim());
                                    onSelectEntry(entry);
                                  }}
                                >
                                  {formatPronunciation(entry, pronunciation)}
                                </span>
                                <span className="morph-role" style={{ direction: 'rtl', fontFamily: 'var(--font-ar)' }}>
                                  {getDisplayArabic(entry, showTashkeel)}
                                </span>
                              </span>
                            ))
                          ) : (
                            <span className="morph-role">No match</span>
                          )}
                        </div>
                      </div>
                      {top ? (
                        <div className="breakdown-ar">
                          {getDisplayArabic(top, showTashkeel)}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}

            {results.length === 0 && !breakdown?.hasUsefulBreakdown && !englishGroups ? (
              <div className="empty-state">
                <div className="empty-state-title">No matches for “{query}”</div>
                <div style={{ fontSize: 13, maxWidth: 270 }}>
                  {lang === 'all'
                    ? 'Try Arabic script, Franco (like 3ayesh, biscota, 3ala mihlak), or English.'
                    : `Searching ${lang === 'en' ? 'English' : 'Arabic'} only. Switch to “Both languages” to see more.`}
                </div>
              </div>
            ) : results.length > 0 ? (
              <div className="entry-list">
                {results.map(({ entry, matchNote }) => (
                  <EntryRow
                    key={entry.i}
                    entry={entry}
                    selected={selectedId === entry.i}
                    bookmarked={bookmarks.has(entry.i)}
                    playingId={playingId}
                    pronunciation={pronunciation}
                    showTashkeel={showTashkeel}
                    matchNote={matchNote}
                    onSelect={(e) => {
                      onCommitSearch(query.trim());
                      onSelectEntry(e);
                    }}
                  />
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <div>
            {wordOfDay && (
              <>
                <div className="k-section-head">
                  <span>Word of the Day</span>
                  {wordOfDay.au !== 0 && (
                    <button
                      type="button"
                      className="text-link"
                      style={{ textTransform: 'none', letterSpacing: 0, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      onClick={() => void audioManager.play(wordOfDay)}
                    >
                      <Volume2 size={13} />
                      Listen
                    </button>
                  )}
                </div>
                <div
                  role="button"
                  tabIndex={0}
                  className="wod-row"
                  onClick={() => onSelectEntry(wordOfDay)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectEntry(wordOfDay);
                    }
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    {wordOfDay.r && (
                      <div className="wod-pron">
                        {formatPronunciation(wordOfDay, pronunciation)}
                      </div>
                    )}
                    <div className="wod-en">{wordOfDay.e}</div>
                  </div>
                  <div className="wod-ar">{getDisplayArabic(wordOfDay, showTashkeel)}</div>
                </div>
              </>
            )}

            {recentSearches.length > 0 && (
              <>
                <div className="k-section-head">
                  <span>Recent</span>
                  <button type="button" className="text-link" style={{ textTransform: 'none', letterSpacing: 0 }} onClick={onClearRecent}>
                    Clear
                  </button>
                </div>
                <div>
                  {recentSearches.slice(0, 6).map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="index-row"
                      onClick={() => onQueryChange(item)}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                        <Clock size={13} color="var(--ink-muted)" />
                        <span className={`index-row-label${hasArabic(item) ? ' ar' : ''}`}>
                          {item}
                        </span>
                      </span>
                      <ChevronRight size={14} color="var(--ink-muted)" />
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="k-section-head">
              <span>Phrase Breakdown</span>
            </div>
            <div>
              {SAMPLE_PHRASES.map((item) => (
                <button
                  key={item.q}
                  type="button"
                  className="index-row"
                  onClick={() => onQueryChange(item.q)}
                >
                  <span className={`index-row-label${hasArabic(item.q) ? ' ar' : ''}`}>
                    {item.q}
                  </span>
                  <span className="index-row-meta">{item.note}</span>
                </button>
              ))}
            </div>

            <div className="k-section-head">
              <span>Chapters</span>
              <span style={{ fontWeight: 500, letterSpacing: 0, textTransform: 'none' }} className="tabular">
                {entries.length.toLocaleString()} entries
              </span>
            </div>
            <div>
              {QUICK_TOPICS.map((tid) => {
                const topic = topics.find((t) => t.id === tid);
                if (!topic) return null;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    className="index-row"
                    onClick={() => onOpenTopic(topic.id)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <span className="topic-code">{topic.code}</span>
                      <span className="index-row-label">{topic.name}</span>
                    </span>
                    <span className="index-row-meta tabular">{topic.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
