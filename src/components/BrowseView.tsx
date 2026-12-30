import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, GraduationCap, Search, X } from 'lucide-react';
import { uniqueWords } from '../lib/sameWords';
import type { PronunciationStyle, RawEntry, Topic } from '../lib/types';
import { EntryRow } from './EntryRow';

interface BrowseViewProps {
  topics: Topic[];
  entries: RawEntry[];
  activeTopicId: number | null;
  selectedId: number | null;
  bookmarks: Set<number>;
  playingId: number | null;
  pronunciation: PronunciationStyle;
  showTashkeel: boolean;
  onSelectTopic: (topicId: number | null) => void;
  onSelectEntry: (entry: RawEntry) => void;
  onStudyTopic: (topicId: number) => void;
}

export function BrowseView({
  topics,
  entries,
  activeTopicId,
  selectedId,
  bookmarks,
  playingId,
  pronunciation,
  showTashkeel,
  onSelectTopic,
  onSelectEntry,
  onStudyTopic,
}: BrowseViewProps) {
  const [topicQuery, setTopicQuery] = useState('');
  const [entryFilter, setEntryFilter] = useState('');

  const activeTopic = useMemo(
    () => (activeTopicId !== null ? topics.find((t) => t.id === activeTopicId) ?? null : null),
    [activeTopicId, topics]
  );

  const filteredTopics = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter((t) => t.name.toLowerCase().includes(q) || t.code.includes(q));
  }, [topics, topicQuery]);

  const topicEntries = useMemo(() => {
    if (activeTopicId === null) return [];
    const list = uniqueWords(
      entries.filter((e) => e.t === activeTopicId),
      (e) => e.i
    );
    const q = entryFilter.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.e.toLowerCase().includes(q) ||
        e.p.includes(q) ||
        (e.f && e.f.toLowerCase().includes(q)) ||
        (e.r && e.r.toLowerCase().includes(q))
    );
  }, [entries, activeTopicId, entryFilter]);

  if (activeTopic) {
    return (
      <div className="view">
        <div className="view-header with-pad">
          <div className="view-header-row" style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, minWidth: 0, overflow: 'hidden' }}>
              <button
                type="button"
                className="icon-btn"
                style={{ flexShrink: 0 }}
                aria-label="All topics"
                onClick={() => {
                  setEntryFilter('');
                  onSelectTopic(null);
                }}
              >
                <ArrowLeft size={19} />
              </button>
              <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                <h1 className="view-title" style={{ fontSize: 16, minWidth: 0 }}>
                  <span style={{ color: 'var(--ink-muted)', fontWeight: 500, flexShrink: 0 }} className="tabular">
                    {activeTopic.code}
                  </span>
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {activeTopic.name}
                  </span>
                </h1>
              </div>
            </div>
            <button
              type="button"
              className="text-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}
              onClick={() => onStudyTopic(activeTopic.id)}
            >
              <GraduationCap size={15} />
              Study
            </button>
          </div>

          <div className="search-box-wrap">
            <span className="search-icon">
              <Search size={15} />
            </span>
            <input
              type="search"
              className="search-input"
              style={{ height: 34, fontSize: 13.5 }}
              placeholder={`Filter ${activeTopic.count} entries…`}
              value={entryFilter}
              onChange={(e) => setEntryFilter(e.target.value)}
            />
            {entryFilter && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear filter"
                onClick={() => setEntryFilter('')}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="scroll-area">
          <div className="entry-list">
            {topicEntries.map((entry) => (
              <EntryRow
                key={entry.i}
                entry={entry}
                selected={selectedId === entry.i}
                bookmarked={bookmarks.has(entry.i)}
                playingId={playingId}
                pronunciation={pronunciation}
                showTashkeel={showTashkeel}
                onSelect={onSelectEntry}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="view">
      <div className="view-header with-pad">
        <div className="view-header-row" style={{ marginBottom: 10 }}>
          <h1 className="view-title">Topics</h1>
          <span className="view-subtitle tabular">{topics.length} chapters</span>
        </div>
        <div className="search-box-wrap">
          <span className="search-icon">
            <Search size={15} />
          </span>
          <input
            type="search"
            className="search-input"
            style={{ height: 36, fontSize: 14 }}
            placeholder="Filter topics…"
            value={topicQuery}
            onChange={(e) => setTopicQuery(e.target.value)}
          />
          {topicQuery && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear"
              onClick={() => setTopicQuery('')}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="scroll-area">
        <div className="topic-list">
          {filteredTopics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              className="topic-row"
              onClick={() => onSelectTopic(topic.id)}
            >
              <span className="topic-code">{topic.code}</span>
              <span className="topic-name">{topic.name}</span>
              <span className="topic-count">{topic.count}</span>
              <ChevronRight size={14} color="var(--rule-strong)" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
