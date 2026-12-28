import { useMemo, useState } from 'react';
import { ArrowLeft, FolderPlus, GraduationCap, Trash2 } from 'lucide-react';
import type { DictionaryIndex } from '../lib/search';
import type { PronunciationStyle, RawEntry, UserList } from '../lib/types';
import { EntryRow } from './EntryRow';

interface SavedViewProps {
  index: DictionaryIndex;
  bookmarks: number[];
  lists: UserList[];
  history: number[];
  selectedId: number | null;
  playingId: number | null;
  pronunciation: PronunciationStyle;
  showTashkeel: boolean;
  onSelectEntry: (entry: RawEntry) => void;
  onCreateList: (name: string) => void;
  onDeleteList: (listId: string) => void;
  onRemoveFromList: (listId: string, entryId: number) => void;
  onClearHistory: () => void;
  onStudyIds: (label: string, entryIds: number[]) => void;
}

export function SavedView({
  index,
  bookmarks,
  lists,
  history,
  selectedId,
  playingId,
  pronunciation,
  showTashkeel,
  onSelectEntry,
  onCreateList,
  onDeleteList,
  onRemoveFromList,
  onClearHistory,
  onStudyIds,
}: SavedViewProps) {
  const [subTab, setSubTab] = useState<'bookmarks' | 'lists' | 'history'>('bookmarks');
  const [openListId, setOpenListId] = useState<string | null>(null);
  const [newListName, setNewListName] = useState('');

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const bookmarkEntries = useMemo(
    () => bookmarks.map((id) => index.getById(id)).filter((e): e is RawEntry => Boolean(e)),
    [bookmarks, index]
  );
  const historyEntries = useMemo(
    () => history.map((id) => index.getById(id)).filter((e): e is RawEntry => Boolean(e)),
    [history, index]
  );

  const openList = useMemo(
    () => (openListId ? lists.find((l) => l.id === openListId) ?? null : null),
    [lists, openListId]
  );

  if (openList) {
    const items = openList.entryIds
      .map((id) => index.getById(id))
      .filter((e): e is RawEntry => Boolean(e));
    return (
      <div className="view">
        <div className="view-header with-pad">
          <div className="view-header-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setOpenListId(null)}
                aria-label="Back to lists"
              >
                <ArrowLeft size={19} />
              </button>
              <div>
                <h1 className="view-title" style={{ fontSize: 16 }}>
                  {openList.name}
                </h1>
                <div className="view-subtitle tabular">{items.length} entries</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {items.length > 0 && (
                <button
                  type="button"
                  className="text-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={() => onStudyIds(openList.name, openList.entryIds)}
                >
                  <GraduationCap size={14} />
                  Study
                </button>
              )}
              <button
                type="button"
                className="icon-btn"
                aria-label="Delete list"
                onClick={() => {
                  onDeleteList(openList.id);
                  setOpenListId(null);
                }}
              >
                <Trash2 size={16} color="var(--danger)" />
              </button>
            </div>
          </div>
        </div>
        <div className="scroll-area">
          {items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">Empty list</div>
              <div style={{ fontSize: 13 }}>Add words from any entry card.</div>
            </div>
          ) : (
            <div className="entry-list">
              {items.map((entry) => (
                <div key={entry.i} style={{ display: 'flex', alignItems: 'center' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <EntryRow
                      entry={entry}
                      selected={selectedId === entry.i}
                      bookmarked={bookmarkSet.has(entry.i)}
                      playingId={playingId}
                      pronunciation={pronunciation}
                      showTashkeel={showTashkeel}
                      onSelect={onSelectEntry}
                    />
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ marginRight: 6 }}
                    aria-label={`Remove ${entry.e}`}
                    onClick={() => onRemoveFromList(openList.id, entry.i)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="view">
      <div className="view-header">
        <div className="view-header-row" style={{ marginBottom: 4 }}>
          <h1 className="view-title">Saved</h1>
          {subTab === 'bookmarks' && bookmarkEntries.length > 0 && (
            <button
              type="button"
              className="text-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              onClick={() => onStudyIds('Saved Words', bookmarks)}
            >
              <GraduationCap size={14} />
              Study
            </button>
          )}
          {subTab === 'history' && historyEntries.length > 0 && (
            <button type="button" className="text-link" onClick={onClearHistory}>
              Clear
            </button>
          )}
        </div>
        <div className="underline-tabs" role="tablist">
          {([
            ['bookmarks', `Bookmarks (${bookmarks.length})`],
            ['lists', `Lists (${lists.length})`],
            ['history', `History (${history.length})`],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={subTab === key}
              className={`u-tab${subTab === key ? ' active' : ''}`}
              onClick={() => setSubTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="scroll-area">
        {subTab === 'bookmarks' &&
          (bookmarkEntries.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No bookmarks yet</div>
              <div style={{ fontSize: 13, maxWidth: 250 }}>
                Star any entry to save it here for review.
              </div>
            </div>
          ) : (
            <div className="entry-list">
              {bookmarkEntries.map((entry) => (
                <EntryRow
                  key={entry.i}
                  entry={entry}
                  selected={selectedId === entry.i}
                  bookmarked
                  playingId={playingId}
                  pronunciation={pronunciation}
                  showTashkeel={showTashkeel}
                  onSelect={onSelectEntry}
                />
              ))}
            </div>
          ))}

        {subTab === 'lists' && (
          <div>
            <form
              className="list-input-row"
              onSubmit={(e) => {
                e.preventDefault();
                const name = newListName.trim();
                if (!name) return;
                onCreateList(name);
                setNewListName('');
              }}
            >
              <input
                type="text"
                className="text-input"
                placeholder="New list name…"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
              />
              <button type="submit" className="btn primary" disabled={!newListName.trim()}>
                <FolderPlus size={14} />
                Create
              </button>
            </form>

            {lists.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No custom lists</div>
                <div style={{ fontSize: 13 }}>Every list works as a flashcard deck.</div>
              </div>
            ) : (
              lists.map((list) => (
                <button
                  key={list.id}
                  type="button"
                  className="deck-row"
                  onClick={() => setOpenListId(list.id)}
                >
                  <div className="deck-title">{list.name}</div>
                  <span className="topic-count tabular">{list.entryIds.length}</span>
                </button>
              ))
            )}
          </div>
        )}

        {subTab === 'history' &&
          (historyEntries.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No history yet</div>
              <div style={{ fontSize: 13 }}>Entries you open appear here.</div>
            </div>
          ) : (
            <div className="entry-list">
              {historyEntries.map((entry) => (
                <EntryRow
                  key={entry.i}
                  entry={entry}
                  selected={selectedId === entry.i}
                  bookmarked={bookmarkSet.has(entry.i)}
                  playingId={playingId}
                  pronunciation={pronunciation}
                  showTashkeel={showTashkeel}
                  onSelect={onSelectEntry}
                />
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}
