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
        <div className="view-header">
          <div className="view-header-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setOpenListId(null)}
                aria-label="Back to lists"
              >
                <ArrowLeft size={20} />
              </button>
              <div>
                <h1 className="view-title" style={{ fontSize: 18 }}>
                  {openList.name}
                </h1>
                <div className="view-subtitle tabular">{items.length} entries</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {items.length > 0 && (
                <button
                  type="button"
                  className="chip active"
                  style={{ height: 32 }}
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
                <Trash2 size={17} color="var(--danger)" />
              </button>
            </div>
          </div>
        </div>
        <div className="scroll-area">
          {items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">This list is empty</div>
              <div style={{ fontSize: 13.5 }}>Open any word and tap “List” to add it here.</div>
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
                    aria-label={`Remove ${entry.e} from list`}
                    onClick={() => onRemoveFromList(openList.id, entry.i)}
                  >
                    <Trash2 size={15} />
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
        <div className="view-header-row">
          <h1 className="view-title">Saved</h1>
          {subTab === 'bookmarks' && bookmarkEntries.length > 0 && (
            <button
              type="button"
              className="chip active"
              onClick={() => onStudyIds('Saved Words', bookmarks)}
            >
              <GraduationCap size={14} />
              Study
            </button>
          )}
          {subTab === 'history' && historyEntries.length > 0 && (
            <button type="button" className="section-action" onClick={onClearHistory}>
              Clear
            </button>
          )}
        </div>
        <div className="chip-row" role="tablist">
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
              className={`chip${subTab === key ? ' active' : ''}`}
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
              <div style={{ fontSize: 13.5, maxWidth: 260 }}>
                Tap the star icon on any dictionary entry to keep it handy and practice with flashcards.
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
          <div className="content-narrow">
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
                placeholder="New list (e.g. Ordering Coffee)"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
              />
              <button type="submit" className="action-btn primary" disabled={!newListName.trim()}>
                <FolderPlus size={16} />
                Create
              </button>
            </form>

            {lists.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">Create custom word lists</div>
                <div style={{ fontSize: 13.5, maxWidth: 270 }}>
                  Group vocabulary by lesson, trip, or conversation topic — every list doubles as a flashcard deck.
                </div>
              </div>
            ) : (
              lists.map((list) => (
                <button
                  key={list.id}
                  type="button"
                  className="deck-card"
                  onClick={() => setOpenListId(list.id)}
                >
                  <div>
                    <div className="deck-title">{list.name}</div>
                    <div className="deck-sub tabular">
                      {list.entryIds.length} {list.entryIds.length === 1 ? 'entry' : 'entries'}
                    </div>
                  </div>
                  <span className="deck-pill">Open</span>
                </button>
              ))
            )}
          </div>
        )}

        {subTab === 'history' &&
          (historyEntries.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No recently viewed words</div>
              <div style={{ fontSize: 13.5 }}>Words you open will appear here for quick recall.</div>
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
