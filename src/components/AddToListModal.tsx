import { useState } from 'react';
import { Check, FolderPlus, X } from 'lucide-react';
import type { RawEntry, UserList } from '../lib/types';

interface AddToListModalProps {
  entry: RawEntry;
  lists: UserList[];
  onToggleEntry: (listId: string, entryId: number) => void;
  onCreateList: (name: string, initialEntryId?: number) => void;
  onClose: () => void;
}

export function AddToListModal({
  entry,
  lists,
  onToggleEntry,
  onCreateList,
  onClose,
}: AddToListModalProps) {
  const [name, setName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreateList(trimmed, entry.i);
    setName('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Save to list">
      <div className="sheet-card" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Save to list</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
              {entry.e} · <span className="ar">{entry.a}</span>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="sheet-body" style={{ padding: '14px 16px 18px' }}>
          <form className="list-input-row" onSubmit={handleCreate}>
            <input
              type="text"
              className="text-input"
              placeholder="New list name (e.g. Cairo Cafe)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit" className="action-btn primary" disabled={!name.trim()}>
              <FolderPlus size={16} />
              Add
            </button>
          </form>

          {lists.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', padding: '10px 2px' }}>
              Create a custom list to organize vocab for trips, lessons, or topics.
            </div>
          ) : (
            <div className="settings-card">
              {lists.map((list) => {
                const included = list.entryIds.includes(entry.i);
                return (
                  <button
                    key={list.id}
                    type="button"
                    className="settings-row"
                    style={{ width: '100%', textAlign: 'left' }}
                    onClick={() => onToggleEntry(list.id, entry.i)}
                  >
                    <div>
                      <div className="settings-row-title">{list.name}</div>
                      <div className="settings-row-desc tabular">
                        {list.entryIds.length} {list.entryIds.length === 1 ? 'entry' : 'entries'}
                      </div>
                    </div>
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        border: included ? 'none' : '1.5px solid var(--border-strong)',
                        background: included ? 'var(--accent)' : 'transparent',
                        color: 'var(--accent-ink)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {included && <Check size={14} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
