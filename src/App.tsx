import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AddToListModal } from './components/AddToListModal';
import { BottomNav } from './components/BottomNav';
import { BrowseView } from './components/BrowseView';
import { EntryDetail } from './components/EntryDetail';
import { SavedView } from './components/SavedView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { StudyView, type ActiveDeck } from './components/StudyView';
import { WordPopup } from './components/WordPopup';
import { audioManager } from './lib/audio';
import type { MorphemeAnalysis } from './lib/morphology';
import { DictionaryIndex } from './lib/search';
import { isCardDue, reviewCard, type ReviewGrade } from './lib/srs';
import {
  buildBackup,
  bumpReviewStats,
  DEFAULT_SETTINGS,
  getDefaultStats,
  kvSet,
  loadUserState,
  parseBackup,
} from './lib/storage';
import type {
  DictionaryData,
  RawEntry,
  ReviewStats,
  SrsCard,
  TabId,
  UserList,
  UserSettings,
} from './lib/types';

function useIsDesktop() {
  const [desktop, setDesktop] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 880
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 880px)');
    const handler = () => setDesktop(mq.matches);
    handler();
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return desktop;
}

export function App() {
  const isDesktop = useIsDesktop();
  const [data, setData] = useState<DictionaryData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tab, setTab] = useState<TabId>('search');
  const [query, setQuery] = useState('');
  const [activeTopicId, setActiveTopicId] = useState<number | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<RawEntry | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [activeDeck, setActiveDeck] = useState<ActiveDeck | null>(null);

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [lists, setLists] = useState<UserList[]>([]);
  const [srs, setSrs] = useState<Record<string, SrsCard>>({});
  const [history, setHistory] = useState<number[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats>(getDefaultStats);

  const [playingId, setPlayingId] = useState<number | null>(null);
  const [wordPopup, setWordPopup] = useState<{
    token: string;
    analysis?: MorphemeAnalysis;
    matches: RawEntry[];
  } | null>(null);
  const [listModalEntry, setListModalEntry] = useState<RawEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Load dictionary JSON + hydrate IndexedDB user state
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('./data/dictionary.json').then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<DictionaryData>;
      }),
      loadUserState(),
    ])
      .then(([dict, state]) => {
        if (cancelled) return;
        setData(dict);
        setSettings(state.settings);
        setBookmarks(state.bookmarks);
        setLists(state.lists);
        setSrs(state.srs);
        setHistory(state.history);
        setRecentSearches(state.recentSearches);
        setReviewStats(state.reviewStats);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load dictionary');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // Track currently playing audio clip
  useEffect(() => audioManager.subscribe(setPlayingId), []);

  // Global keyboard shortcuts (Escape closes overlays, A plays selected entry audio)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (wordPopup) setWordPopup(null);
        else if (listModalEntry) setListModalEntry(null);
        else if (mobileDetailOpen) setMobileDetailOpen(false);
      } else if (
        e.key.toLowerCase() === 'a' &&
        selectedEntry &&
        tab !== 'study' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        void audioManager.play(selectedEntry);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wordPopup, listModalEntry, mobileDetailOpen, selectedEntry, tab]);

  const index = useMemo(
    () => (data ? new DictionaryIndex(data.entries, data.topics) : null),
    [data]
  );

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const dueCount = useMemo(() => {
    const now = Date.now();
    return Object.values(srs).filter((c) => isCardDue(c, now)).length;
  }, [srs]);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void kvSet('settings', next);
      return next;
    });
  }, []);

  const handleSelectEntry = useCallback(
    (entry: RawEntry) => {
      setSelectedEntry(entry);
      if (!isDesktop) setMobileDetailOpen(true);
      setHistory((prev) => {
        const next = [entry.i, ...prev.filter((id) => id !== entry.i)].slice(0, 60);
        void kvSet('history', next);
        return next;
      });
    },
    [isDesktop]
  );

  const handleToggleBookmark = useCallback(
    (id: number) => {
      setBookmarks((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
        void kvSet('bookmarks', next);
        showToast(exists ? 'Removed bookmark' : 'Saved to bookmarks');
        return next;
      });
    },
    [showToast]
  );

  const handleCommitSearch = useCallback((q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const next = [trimmed, ...prev.filter((x) => x.toLowerCase() !== trimmed.toLowerCase())].slice(0, 12);
      void kvSet('recentSearches', next);
      return next;
    });
  }, []);

  const handleClearRecent = useCallback(() => {
    setRecentSearches([]);
    void kvSet('recentSearches', []);
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    void kvSet('history', []);
    showToast('Cleared view history');
  }, [showToast]);

  const handleCreateList = useCallback(
    (name: string, initialEntryId?: number) => {
      const newList: UserList = {
        id: `list_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        entryIds: initialEntryId ? [initialEntryId] : [],
        createdAt: Date.now(),
      };
      setLists((prev) => {
        const next = [newList, ...prev];
        void kvSet('lists', next);
        return next;
      });
      showToast(`Created “${name}”`);
    },
    [showToast]
  );

  const handleDeleteList = useCallback(
    (listId: string) => {
      setLists((prev) => {
        const next = prev.filter((l) => l.id !== listId);
        void kvSet('lists', next);
        return next;
      });
      showToast('Deleted list');
    },
    [showToast]
  );

  const handleToggleEntryInList = useCallback(
    (listId: string, entryId: number) => {
      setLists((prev) => {
        const next = prev.map((l) => {
          if (l.id !== listId) return l;
          const exists = l.entryIds.includes(entryId);
          return {
            ...l,
            entryIds: exists
              ? l.entryIds.filter((id) => id !== entryId)
              : [entryId, ...l.entryIds],
          };
        });
        void kvSet('lists', next);
        return next;
      });
    },
    []
  );

  const handleGrade = useCallback((entryId: number, grade: ReviewGrade) => {
    setSrs((prev) => {
      const key = String(entryId);
      const nextCard = reviewCard(prev[key], entryId, grade);
      const next = { ...prev, [key]: nextCard };
      void kvSet('srs', next);
      return next;
    });
    setReviewStats((prev) => {
      const next = bumpReviewStats(prev);
      void kvSet('reviewStats', next);
      return next;
    });
  }, []);

  const handleOpenTopic = useCallback((topicId: number) => {
    setActiveTopicId(topicId);
    setTab('browse');
    setMobileDetailOpen(false);
  }, []);

  const handleStudyTopic = useCallback(
    (topicId: number) => {
      if (!data) return;
      const topic = data.topics.find((t) => t.id === topicId);
      const ids = data.entries.filter((e) => e.t === topicId).map((e) => e.i);
      setActiveDeck({ label: topic?.name || 'Topic Deck', entryIds: ids });
      setTab('study');
      setMobileDetailOpen(false);
    },
    [data]
  );

  const handleStudyIds = useCallback((label: string, entryIds: number[]) => {
    setActiveDeck({ label, entryIds });
    setTab('study');
    setMobileDetailOpen(false);
  }, []);

  const handleStudySingle = useCallback((entry: RawEntry) => {
    setActiveDeck({ label: 'Quick Review', entryIds: [entry.i] });
    setTab('study');
    setMobileDetailOpen(false);
  }, []);

  const handleTapWord = useCallback(
    (token: string) => {
      if (!index) return;
      const { analysis, matches } = index.lookupWordWithMorphology(token);
      setWordPopup({ token, analysis, matches });
    },
    [index]
  );

  const handleExportBackup = useCallback(() => {
    const backup = buildBackup({
      settings,
      bookmarks,
      lists,
      srs,
      history,
      recentSearches,
      reviewStats,
    });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kalamak-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported');
  }, [settings, bookmarks, lists, srs, history, recentSearches, reviewStats, showToast]);

  const handleImportBackup = useCallback(
    (json: string) => {
      const parsed = parseBackup(json);
      if (!parsed) {
        showToast('Invalid backup file');
        return;
      }
      setSettings(parsed.settings);
      setBookmarks(parsed.bookmarks);
      setLists(parsed.lists);
      setSrs(parsed.srs);
      setHistory(parsed.history);
      setRecentSearches(parsed.recentSearches);
      setReviewStats(parsed.reviewStats);
      void Promise.all([
        kvSet('settings', parsed.settings),
        kvSet('bookmarks', parsed.bookmarks),
        kvSet('lists', parsed.lists),
        kvSet('srs', parsed.srs),
        kvSet('history', parsed.history),
        kvSet('recentSearches', parsed.recentSearches),
        kvSet('reviewStats', parsed.reviewStats),
      ]);
      showToast('Backup restored');
    },
    [showToast]
  );

  if (loadError) {
    return (
      <div className="loading-screen">
        <img src="./icons/icon-192.png" alt="Kalamak" />
        <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--ink)' }}>
          Could not load dictionary
        </div>
        <div style={{ fontSize: 13.5 }}>{loadError}</div>
        <button type="button" className="action-btn primary" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  if (!data || !index) {
    return (
      <div className="loading-screen">
        <img src="./icons/icon-192.png" alt="Kalamak" />
        <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--ink)' }}>Kalamak</div>
        <div style={{ fontSize: 13 }}>Loading Egyptian Arabic dictionary…</div>
      </div>
    );
  }

  const showSplitDetail = tab === 'search' || tab === 'browse' || tab === 'saved';

  const detailNode = selectedEntry ? (
    <EntryDetail
      entry={selectedEntry}
      index={index}
      bookmarked={bookmarkSet.has(selectedEntry.i)}
      srsCard={srs[String(selectedEntry.i)]}
      playingId={playingId}
      pronunciation={settings.pronunciation}
      showTashkeel={settings.showTashkeel}
      isOverlay={!isDesktop}
      onClose={() => {
        if (isDesktop) setSelectedEntry(null);
        else setMobileDetailOpen(false);
      }}
      onToggleBookmark={handleToggleBookmark}
      onChangePronunciation={(style) => updateSettings({ pronunciation: style })}
      onOpenAddToList={setListModalEntry}
      onOpenTopic={handleOpenTopic}
      onSelectEntry={handleSelectEntry}
      onTapWord={handleTapWord}
      onStudyEntry={handleStudySingle}
      onToast={showToast}
    />
  ) : null;

  return (
    <div className="app-shell">
      {isDesktop && (
        <BottomNav activeTab={tab} onSelect={setTab} dueCount={dueCount} />
      )}

      <main className="app-main">
        <section className={`primary-pane${showSplitDetail ? ' with-detail' : ''}`}>
          {tab === 'search' && (
            <SearchView
              query={query}
              onQueryChange={setQuery}
              index={index}
              entries={data.entries}
              topics={data.topics}
              selectedId={selectedEntry?.i ?? null}
              bookmarks={bookmarkSet}
              playingId={playingId}
              recentSearches={recentSearches}
              pronunciation={settings.pronunciation}
              showTashkeel={settings.showTashkeel}
              onSelectEntry={handleSelectEntry}
              onCommitSearch={handleCommitSearch}
              onClearRecent={handleClearRecent}
              onOpenTopic={handleOpenTopic}
            />
          )}

          {tab === 'browse' && (
            <BrowseView
              topics={data.topics}
              entries={data.entries}
              activeTopicId={activeTopicId}
              selectedId={selectedEntry?.i ?? null}
              bookmarks={bookmarkSet}
              playingId={playingId}
              pronunciation={settings.pronunciation}
              showTashkeel={settings.showTashkeel}
              onSelectTopic={setActiveTopicId}
              onSelectEntry={handleSelectEntry}
              onStudyTopic={handleStudyTopic}
            />
          )}

          {tab === 'study' && (
            <StudyView
              entries={data.entries}
              topics={data.topics}
              bookmarks={bookmarks}
              lists={lists}
              srs={srs}
              reviewStats={reviewStats}
              settings={settings}
              activeDeck={activeDeck}
              onStartDeck={setActiveDeck}
              onGrade={handleGrade}
              onOpenEntry={(entry) => {
                setSelectedEntry(entry);
                if (isDesktop) setTab('search');
                else setMobileDetailOpen(true);
              }}
            />
          )}

          {tab === 'saved' && (
            <SavedView
              index={index}
              bookmarks={bookmarks}
              lists={lists}
              history={history}
              selectedId={selectedEntry?.i ?? null}
              playingId={playingId}
              pronunciation={settings.pronunciation}
              showTashkeel={settings.showTashkeel}
              onSelectEntry={handleSelectEntry}
              onCreateList={(name) => handleCreateList(name)}
              onDeleteList={handleDeleteList}
              onRemoveFromList={handleToggleEntryInList}
              onClearHistory={handleClearHistory}
              onStudyIds={handleStudyIds}
            />
          )}

          {tab === 'settings' && (
            <SettingsView
              data={data}
              settings={settings}
              onUpdateSettings={updateSettings}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onToast={showToast}
            />
          )}
        </section>

        {showSplitDetail && (
          <aside className="detail-pane" aria-label="Entry detail">
            {detailNode || (
              <div className="detail-empty">
                <div className="detail-empty-ar">كلامك</div>
                <div style={{ fontSize: 13.5, maxWidth: 260 }}>
                  Select an entry, or type a phrase like <strong>3ala mihlak</strong> to break it down.
                </div>
              </div>
            )}
          </aside>
        )}
      </main>

      {!isDesktop && (
        <BottomNav activeTab={tab} onSelect={setTab} dueCount={dueCount} />
      )}

      {!isDesktop && mobileDetailOpen && detailNode}

      {wordPopup && (
        <WordPopup
          token={wordPopup.token}
          analysis={wordPopup.analysis}
          matches={wordPopup.matches}
          bookmarks={bookmarkSet}
          playingId={playingId}
          pronunciation={settings.pronunciation}
          showTashkeel={settings.showTashkeel}
          onClose={() => setWordPopup(null)}
          onOpenEntry={handleSelectEntry}
          onSearchQuery={(q) => {
            setQuery(q);
            setTab('search');
            setMobileDetailOpen(false);
          }}
        />
      )}

      {listModalEntry && (
        <AddToListModal
          entry={listModalEntry}
          lists={lists}
          onToggleEntry={handleToggleEntryInList}
          onCreateList={handleCreateList}
          onClose={() => setListModalEntry(null)}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
