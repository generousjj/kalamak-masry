import { useMemo, useState } from 'react';
import { ArrowLeft, GraduationCap, Search, X } from 'lucide-react';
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
    const list = entries.filter((e) => e.t === activeTopicId);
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
        <div className="view-header">
          <div className="view-header-row" style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <button
                type="button"
                className="icon-btn"
                aria-label="All topics"
                onClick={() => {
                  setEntryFilter('');
                  onSelectTopic(null);
                }}
              >
                <ArrowLeft size={20} />
              </button>
              <div style={{ minWidth: 0 }}>
                <h1 className="view-title" style={{ fontSize: 17.5 }}>
                  <span style={{ color: 'var(--accent)', fontSize: 14 }} className="tabular">
                    {activeTopic.code}
                  </span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {activeTopic.name}
                  </span>
                </h1>
                <div className="view-subtitle tabular">{activeTopic.count} entries</div>
              </div>
            </div>
            <button
              type="button"
              className="chip active"
              style={{ height: 32 }}
              onClick={() => onStudyTopic(activeTopic.id)}
            >
              <GraduationCap size={14} />
              Study
            </button>
          </div>

          <div className="search-box-wrap">
            <span className="search-icon">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="search-input"
              style={{ height: 38, fontSize: 14 }}
              placeholder={`Filter inside ${activeTopic.name}…`}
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
                <X size={16} />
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
      <div className="view-header">
        <h1 className="view-title">Topics</h1>
        <div className="view-subtitle tabular" style={{ marginBottom: 10 }}>
          {topics.length} thematic chapters · browse or launch a flashcard deck
        </div>
        <div className="search-box-wrap">
          <span className="search-icon">
            <Search size={16} />
          </span>
          <input
            type="search"
            className="search-input"
            style={{ height: 40, fontSize: 14.5 }}
            placeholder="Find a topic (e.g. Food, Travel, Verbs)…"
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
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="scroll-area">
        <div className="topic-grid">
          {filteredTopics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              className="topic-card"
              onClick={() => onSelectTopic(topic.id)}
            >
              <div>
                <div className="topic-num">{topic.code}</div>
                <div className="topic-name">{topic.name}</div>
              </div>
              <div className="topic-count tabular">{topic.count} entries</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
