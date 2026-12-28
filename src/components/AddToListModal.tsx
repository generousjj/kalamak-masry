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
            <div style={{ fontWeight: 600, fontSize: 15 }}>Save to list</div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {entry.e} · <span className="ar">{entry.a}</span>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="list-input-row" onSubmit={handleCreate}>
          <input
            type="text"
            className="text-input"
            placeholder="New list name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="btn primary" disabled={!name.trim()}>
            <FolderPlus size={14} />
            Add
          </button>
        </form>

        <div className="sheet-body">
          {lists.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', padding: '16px' }}>
              Create a list to group words for lessons, travel, or practice.
            </div>
          ) : (
            lists.map((list) => {
              const included = list.entryIds.includes(entry.i);
              return (
                <button
                  key={list.id}
                  type="button"
                  className="settings-row"
                  style={{ width: '100%', textAlign: 'left', borderTop: 'none', borderBottom: '1px solid var(--rule)' }}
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
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: included ? 'none' : '1.5px solid var(--rule-strong)',
                      background: included ? 'var(--accent)' : 'transparent',
                      color: 'var(--accent-ink)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {included && <Check size={13} strokeWidth={3} />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
