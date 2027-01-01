import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AddToListModal } from './components/AddToListModal';
import { BottomNav } from './components/BottomNav';
import { BrowseView } from './components/BrowseView';
import { EntryDetail } from './components/EntryDetail';
import { SavedView } from './components/SavedView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { getLinkedReadAloudId } from './lib/speech';
import { StudyView, type ActiveDeck } from './components/StudyView';
import { WordPopup } from './components/WordPopup';
import {
  attachCuratedExamples,
  MASRY_EXTRA_EXAMPLES,
} from './data/masryExamples';
import {
  MASRY_EXTRA_ENTRIES,
  MISSING_ROMANIZATIONS,
  SLANG_TOPIC,
} from './data/masryExtras';
import { EXTRA_MEANINGS, MASRY_CORE_ENTRIES } from './data/masryCore';
import { formatRawRomanization } from './lib/arabic';
import { audioManager } from './lib/audio';
import type { MorphemeAnalysis } from './lib/morphology';
import { mainWordId, prepareEntries, sameWordIds, studyIds } from './lib/sameWords';
import { DictionaryIndex, type OwnedForm } from './lib/search';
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

interface NavSnapshot {
  tab: TabId;
  query: string;
  activeTopicId: number | null;
  selectedEntryId: number | null;
  mobileDetailOpen: boolean;
  deckLabel: string | null;
  deckEntryIds: number[] | null;
  isRandom?: boolean;
}

const INITIAL_SNAP: NavSnapshot = {
  tab: getLinkedReadAloudId() === null ? 'search' : 'study',
  query: '',
  activeTopicId: null,
  selectedEntryId: null,
  mobileDetailOpen: false,
  deckLabel: null,
  deckEntryIds: null,
  isRandom: false,
};

function sameSnap(a: NavSnapshot, b: NavSnapshot): boolean {
  return (
    a.tab === b.tab &&
    a.query === b.query &&
    a.activeTopicId === b.activeTopicId &&
    a.selectedEntryId === b.selectedEntryId &&
    a.mobileDetailOpen === b.mobileDetailOpen &&
    Boolean(a.isRandom) === Boolean(b.isRandom) &&
    a.deckLabel === b.deckLabel &&
    (a.deckEntryIds?.length ?? -1) === (b.deckEntryIds?.length ?? -1) &&
    (a.deckEntryIds?.[0] ?? -1) === (b.deckEntryIds?.[0] ?? -1)
  );
}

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

  const [tab, setTab] = useState<TabId>(INITIAL_SNAP.tab);
  const [query, setQuery] = useState('');
  const [activeTopicId, setActiveTopicId] = useState<number | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<RawEntry | null>(null);
  /** The form that was tapped in search (شنطتي), shown open on the word's page */
  const [openForm, setOpenForm] = useState<OwnedForm | null>(null);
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

  // Unified in-app + browser history stack so Back always returns to the exact previous page/entry
  const navStackRef = useRef<NavSnapshot[]>([INITIAL_SNAP]);
  const [navDepth, setNavDepth] = useState(1);
  const dataRef = useRef<DictionaryData | null>(null);
  dataRef.current = data;

  const [isRandomMode, setIsRandomMode] = useState(false);

  const snapRef = useRef<NavSnapshot>(INITIAL_SNAP);
  snapRef.current = {
    tab,
    query,
    activeTopicId,
    selectedEntryId: selectedEntry?.i ?? null,
    mobileDetailOpen,
    deckLabel: activeDeck?.label ?? null,
    deckEntryIds: activeDeck?.entryIds ?? null,
    isRandom: isRandomMode,
  };

  const modalOpenRef = useRef(false);
  modalOpenRef.current = Boolean(wordPopup || listModalEntry);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const applySnapshot = useCallback((snap: NavSnapshot) => {
    setTab(snap.tab);
    setQuery(snap.query);
    setActiveTopicId(snap.activeTopicId);
    setMobileDetailOpen(snap.mobileDetailOpen);
    setIsRandomMode(Boolean(snap.isRandom));
    setActiveDeck(
      snap.deckLabel && snap.deckEntryIds
        ? { label: snap.deckLabel, entryIds: snap.deckEntryIds }
        : null
    );
    const dict = dataRef.current;
    if (snap.selectedEntryId !== null && dict) {
      const found = dict.entries[snap.selectedEntryId - 1] ?? dict.entries.find((e) => e.i === snap.selectedEntryId) ?? null;
      setSelectedEntry(found);
    } else if (snap.selectedEntryId === null) {
      setSelectedEntry(null);
    }
    setWordPopup(null);
    setListModalEntry(null);
  }, []);

  const navigateTo = useCallback(
    (patch: Partial<NavSnapshot>, replaceCurrent = false) => {
      const base = snapRef.current;
      const next: NavSnapshot = {
        ...base,
        isRandom: false,
        ...patch,
      };
      const replacingModal = modalOpenRef.current && Boolean(window.history.state?.kalamakModal);

      if (replacingModal) {
        const nextIdx = navStackRef.current.length;
        navStackRef.current = [...navStackRef.current, next];
        window.history.replaceState({ kalamakNav: next, idx: nextIdx }, '');
        setNavDepth(navStackRef.current.length);
        applySnapshot(next);
        return;
      }

      if (replaceCurrent && navStackRef.current.length > 0) {
        // Keep stack depth unchanged so Back jumps straight back before the random streak
        const idx = navStackRef.current.length - 1;
        const copy = [...navStackRef.current];
        copy[idx] = next;
        navStackRef.current = copy;
        window.history.replaceState({ kalamakNav: next, idx }, '');
        applySnapshot(next);
        return;
      }

      if (sameSnap(base, next)) {
        setWordPopup(null);
        setListModalEntry(null);
        return;
      }

      const nextIdx = navStackRef.current.length;
      navStackRef.current = [...navStackRef.current, next];
      window.history.pushState({ kalamakNav: next, idx: nextIdx }, '');
      setNavDepth(navStackRef.current.length);
      applySnapshot(next);
    },
    [applySnapshot]
  );

  const openModalState = useCallback((kind: 'word' | 'list') => {
    if (window.history.state?.kalamakModal) {
      window.history.replaceState({ kalamakModal: kind, idx: navStackRef.current.length }, '');
    } else {
      window.history.pushState({ kalamakModal: kind, idx: navStackRef.current.length }, '');
    }
  }, []);

  const closeModal = useCallback(() => {
    setWordPopup(null);
    setListModalEntry(null);
    if (window.history.state?.kalamakModal) {
      window.history.back();
    }
  }, []);

  const handleBack = useCallback(() => {
    if (modalOpenRef.current) {
      closeModal();
      return;
    }
    if (navStackRef.current.length > 1) {
      const st = window.history.state;
      if (st?.kalamakNav && typeof st.idx === 'number' && st.idx > 0) {
        window.history.back();
      } else {
        const nextStack = navStackRef.current.slice(0, -1);
        navStackRef.current = nextStack;
        setNavDepth(nextStack.length);
        applySnapshot(nextStack[nextStack.length - 1]);
      }
      return;
    }
    if (mobileDetailOpen) {
      setMobileDetailOpen(false);
    }
  }, [applySnapshot, closeModal, mobileDetailOpen]);

  // Seed initial browser history state & listen for hardware/swipe Back (popstate)
  useEffect(() => {
    if (!window.history.state?.kalamakNav) {
      window.history.replaceState({ kalamakNav: INITIAL_SNAP, idx: 0 }, '');
    }
    const onPopState = (e: PopStateEvent) => {
      const st = e.state;
      if (st?.kalamakModal) {
        return;
      }
      if (st?.kalamakNav) {
        const idx = typeof st.idx === 'number' ? st.idx : 0;
        const trimmed = navStackRef.current.slice(0, Math.max(1, idx + 1));
        trimmed[trimmed.length - 1] = st.kalamakNav as NavSnapshot;
        navStackRef.current = trimmed;
        setNavDepth(trimmed.length);
        applySnapshot(st.kalamakNav as NavSnapshot);
      } else if (modalOpenRef.current) {
        setWordPopup(null);
        setListModalEntry(null);
      } else if (navStackRef.current.length > 1) {
        const trimmed = navStackRef.current.slice(0, -1);
        navStackRef.current = trimmed;
        setNavDepth(trimmed.length);
        applySnapshot(trimmed[trimmed.length - 1]);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applySnapshot]);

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
        const hydratedBase = dict.entries.map((entry) => {
          if (entry.r) return entry;
          const r = MISSING_ROMANIZATIONS[entry.i];
          if (!r) return entry;
          return {
            ...entry,
            r,
            f: formatRawRomanization(r, 'franco'),
            m: formatRawRomanization(r, 'simple'),
          };
        });
        const linkedExtras = attachCuratedExamples(MASRY_EXTRA_ENTRIES);
        const mergedEntries = prepareEntries([
          ...hydratedBase,
          ...linkedExtras,
          ...MASRY_CORE_ENTRIES,
          ...MASRY_EXTRA_EXAMPLES,
        ].map((e) => (EXTRA_MEANINGS[e.i] ? { ...e, x: EXTRA_MEANINGS[e.i] } : e)));
        const topicWords = new Map<number, Set<number>>();
        for (const e of mergedEntries) {
          const words = topicWords.get(e.t) ?? new Set<number>();
          topicWords.set(e.t, words.add(mainWordId(e.i)));
        }
        const topicCounts = new Map([...topicWords].map(([t, words]) => [t, words.size]));
        const mergedTopics = [
          ...dict.topics.map((t) => ({ ...t, count: topicCounts.get(t.id) ?? t.count })),
          { ...SLANG_TOPIC, count: topicCounts.get(SLANG_TOPIC.id) ?? 0 },
        ];
        setData({
          ...dict,
          meta: {
            ...dict.meta,
            count: mergedEntries.length,
            topicsCount: mergedTopics.length,
          },
          topics: mergedTopics,
          entries: mergedEntries,
        });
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
    // Status bar color follows the in-app theme, even when it differs from the system one
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((meta) => {
        const dark =
          settings.theme === 'dark' ||
          (settings.theme === 'system' && meta.media.includes('dark'));
        meta.content = dark ? '#0E1012' : '#0E6B6E';
      });
  }, [settings.theme]);

  // Track currently playing audio clip
  useEffect(() => audioManager.subscribe(setPlayingId), []);
  useEffect(() => audioManager.setIgnoreRinger(settings.ignoreRinger), [settings.ignoreRinger]);

  // Leaving a page silences it. Done in cleanup so it runs before the next page's autoplay.
  useEffect(
    () => () => audioManager.stop(),
    [tab, selectedEntry?.i, mobileDetailOpen, activeTopicId, activeDeck, wordPopup]
  );

  const randomHistoryRef = useRef<number[]>([]);
  const [randomHistoryLen, setRandomHistoryLen] = useState(0);

  const handleRandom = useCallback(() => {
    const dict = dataRef.current;
    if (!dict) return;
    const currentId = snapRef.current.selectedEntryId;
    const pool = dict.entries.filter((e) => e.k !== 's' && e.i !== currentId);
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const alreadyRandom = Boolean(snapRef.current.isRandom);

    if (alreadyRandom && currentId !== null) {
      const nextHist = [...randomHistoryRef.current, currentId].slice(-50);
      randomHistoryRef.current = nextHist;
      setRandomHistoryLen(nextHist.length);
    } else {
      randomHistoryRef.current = [];
      setRandomHistoryLen(0);
    }

    navigateTo(
      {
        selectedEntryId: pick.i,
        mobileDetailOpen: !isDesktop,
        isRandom: true,
      },
      alreadyRandom
    );
    setHistory((prev) => {
      const next = [pick.i, ...prev.filter((id) => id !== pick.i)].slice(0, 60);
      void kvSet('history', next);
      return next;
    });
  }, [isDesktop, navigateTo]);

  const handleRandomBack = useCallback(() => {
    if (randomHistoryRef.current.length === 0) return;
    const prevId = randomHistoryRef.current[randomHistoryRef.current.length - 1];
    const nextHist = randomHistoryRef.current.slice(0, -1);
    randomHistoryRef.current = nextHist;
    setRandomHistoryLen(nextHist.length);
    navigateTo(
      {
        selectedEntryId: prevId,
        mobileDetailOpen: !isDesktop,
        isRandom: true,
      },
      true
    );
  }, [isDesktop, navigateTo]);

  // Global keyboard shortcuts (Escape closes overlays, Alt+Left goes Back, A plays audio, R picks random)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inField =
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA';
      if (e.key === 'Escape') {
        if (modalOpenRef.current) closeModal();
        else if (mobileDetailOpen) handleBack();
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handleBack();
      } else if (e.key.toLowerCase() === 'a' && selectedEntry && tab !== 'study' && !inField) {
        void audioManager.play(selectedEntry);
      } else if (
        e.key.toLowerCase() === 'r' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        tab !== 'study' &&
        !inField
      ) {
        handleRandom();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeModal, handleBack, handleRandom, mobileDetailOpen, selectedEntry, tab]);

  const index = useMemo(
    () => (data ? new DictionaryIndex(data.entries, data.topics) : null),
    [data]
  );
  useEffect(() => index?.warmUp(), [index]);

  // A word counts as saved whichever copy of it was bookmarked
  const bookmarkSet = useMemo(() => new Set(bookmarks.flatMap(sameWordIds)), [bookmarks]);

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

  const handleQueryChange = useCallback((nextQ: string) => {
    setQuery(nextQ);
    const updated: NavSnapshot = { ...snapRef.current, query: nextQ };
    if (navStackRef.current.length > 0) {
      navStackRef.current[navStackRef.current.length - 1] = updated;
    }
    if (window.history.state?.kalamakNav) {
      window.history.replaceState({ ...window.history.state, kalamakNav: updated }, '');
    }
  }, []);

  const handleTabChange = useCallback(
    (nextTab: TabId) => {
      navigateTo({
        tab: nextTab,
        mobileDetailOpen: false,
      });
    },
    [navigateTo]
  );

  const handleSelectEntry = useCallback(
    (entry: RawEntry, form?: OwnedForm) => {
      setOpenForm(form ?? null);
      navigateTo({
        selectedEntryId: entry.i,
        mobileDetailOpen: !isDesktop,
      });
      setHistory((prev) => {
        const next = [entry.i, ...prev.filter((id) => id !== entry.i)].slice(0, 60);
        void kvSet('history', next);
        return next;
      });
    },
    [isDesktop, navigateTo]
  );

  const handleToggleBookmark = useCallback(
    (id: number) => {
      setBookmarks((prev) => {
        const copies = sameWordIds(id);
        const exists = prev.some((x) => copies.includes(x));
        const next = exists ? prev.filter((x) => !copies.includes(x)) : [id, ...prev];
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

  const handleOpenTopic = useCallback(
    (topicId: number) => {
      navigateTo({
        tab: 'browse',
        activeTopicId: topicId,
        mobileDetailOpen: false,
      });
    },
    [navigateTo]
  );

  const handleSelectTopic = useCallback(
    (topicId: number | null) => {
      if (topicId === null) {
        handleBack();
        return;
      }
      navigateTo({
        activeTopicId: topicId,
      });
    },
    [handleBack, navigateTo]
  );

  const handleStudyTopic = useCallback(
    (topicId: number) => {
      if (!data) return;
      const topic = data.topics.find((t) => t.id === topicId);
      const ids = data.entries.filter((e) => e.t === topicId).map((e) => e.i);
      navigateTo({
        tab: 'study',
        deckLabel: topic?.name || 'Topic Deck',
        deckEntryIds: studyIds(ids, srs),
        mobileDetailOpen: false,
      });
    },
    [data, navigateTo, srs]
  );

  const handleStudyIds = useCallback(
    (label: string, entryIds: number[]) => {
      navigateTo({
        tab: 'study',
        deckLabel: label,
        deckEntryIds: studyIds(entryIds, srs),
        mobileDetailOpen: false,
      });
    },
    [navigateTo, srs]
  );

  const handleStudySingle = useCallback(
    (entry: RawEntry) => {
      navigateTo({
        tab: 'study',
        deckLabel: 'Quick Review',
        deckEntryIds: studyIds([entry.i], srs),
        mobileDetailOpen: false,
      });
    },
    [navigateTo, srs]
  );

  const handleStartDeck = useCallback(
    (deck: ActiveDeck | null) => {
      if (deck === null) {
        handleBack();
        return;
      }
      navigateTo({
        deckLabel: deck.label,
        deckEntryIds: studyIds(deck.entryIds, srs),
      });
    },
    [handleBack, navigateTo, srs]
  );

  const handleTapWord = useCallback(
    (token: string) => {
      if (!index) return;
      const { analysis, matches } = index.lookupWordWithMorphology(token);
      openModalState('word');
      setWordPopup({ token, analysis, matches });
    },
    [index, openModalState]
  );

  const handleOpenAddToList = useCallback(
    (entry: RawEntry) => {
      openModalState('list');
      setListModalEntry(entry);
    },
    [openModalState]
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
        <button type="button" className="btn primary" onClick={() => window.location.reload()}>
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
      form={openForm?.entry.i === selectedEntry.i ? openForm : undefined}
      index={index}
      bookmarked={bookmarkSet.has(selectedEntry.i)}
      srsCard={srs[String(studyIds([selectedEntry.i], srs)[0])]}
      playingId={playingId}
      pronunciation={settings.pronunciation}
      showTashkeel={settings.showTashkeel}
      isOverlay={!isDesktop}
      canGoBack={navDepth > 1}
      isRandom={isRandomMode}
      canRandomBack={randomHistoryLen > 0}
      onBack={handleBack}
      onClose={() => {
        if (isDesktop) navigateTo({ selectedEntryId: null });
        else handleBack();
      }}
      onRandom={handleRandom}
      onRandomBack={handleRandomBack}
      onToggleBookmark={handleToggleBookmark}
      onChangePronunciation={(style) => updateSettings({ pronunciation: style })}
      onOpenAddToList={handleOpenAddToList}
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
        <BottomNav activeTab={tab} onSelect={handleTabChange} dueCount={dueCount} />
      )}

      <main className="app-main">
        <section className={`primary-pane${showSplitDetail ? ' with-detail' : ''}`}>
          {tab === 'search' && (
            <SearchView
              query={query}
              onQueryChange={handleQueryChange}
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
              onRandom={handleRandom}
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
              onSelectTopic={handleSelectTopic}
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
              playingId={playingId}
              activeDeck={activeDeck}
              onStartDeck={handleStartDeck}
              onGrade={handleGrade}
              onToggleBookmark={handleToggleBookmark}
              onExportBackup={handleExportBackup}
              onUpdateSettings={updateSettings}
              onOpenEntry={(entry) => {
                navigateTo({
                  tab: isDesktop ? 'search' : tab,
                  selectedEntryId: entry.i,
                  mobileDetailOpen: !isDesktop,
                });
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
        <BottomNav activeTab={tab} onSelect={handleTabChange} dueCount={dueCount} />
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
          onClose={closeModal}
          onOpenEntry={handleSelectEntry}
          onSearchQuery={(q) => {
            navigateTo({
              tab: 'search',
              query: q,
              mobileDetailOpen: false,
            });
          }}
        />
      )}

      {listModalEntry && (
        <AddToListModal
          entry={listModalEntry}
          lists={lists}
          onToggleEntry={handleToggleEntryInList}
          onCreateList={handleCreateList}
          onClose={closeModal}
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
