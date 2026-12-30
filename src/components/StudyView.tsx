import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, ChevronRight, Mic, RotateCcw, Volume2 } from 'lucide-react';
import { formatPronunciation, getDisplayArabic } from '../lib/arabic';
import { audioManager } from '../lib/audio';
import { isCardDue, previewInterval, type ReviewGrade } from '../lib/srs';
import type {
  RawEntry,
  ReviewStats,
  SrsCard,
  Topic,
  UserList,
  UserSettings,
} from '../lib/types';
import { studyIds } from '../lib/sameWords';
import { clearLinkedReadAloudId, getLinkedReadAloudId, resolveSpeechCheck } from '../lib/speech';
import { ReadAloudView } from './ReadAloudView';

export interface ActiveDeck {
  label: string;
  entryIds: number[];
}

interface StudyViewProps {
  entries: RawEntry[];
  topics: Topic[];
  bookmarks: number[];
  lists: UserList[];
  srs: Record<string, SrsCard>;
  reviewStats: ReviewStats;
  settings: UserSettings;
  playingId: number | null;
  activeDeck: ActiveDeck | null;
  onStartDeck: (deck: ActiveDeck | null) => void;
  onGrade: (entryId: number, grade: ReviewGrade) => void;
  onOpenEntry: (entry: RawEntry) => void;
  onToggleBookmark: (id: number) => void;
  onExportBackup: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const SESSION_LIMIT = 20;

export function StudyView({
  entries,
  topics,
  bookmarks,
  lists,
  srs,
  reviewStats,
  settings,
  playingId,
  activeDeck,
  onStartDeck,
  onGrade,
  onOpenEntry,
  onToggleBookmark,
  onExportBackup,
  onUpdateSettings,
}: StudyViewProps) {
  const [queue, setQueue] = useState<number[]>([]);
  const [doneCount, setDoneCount] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [linkedId] = useState(getLinkedReadAloudId);
  const [readAloudOpen, setReadAloudOpen] = useState(linkedId !== null);
  useEffect(clearLinkedReadAloudId, []);
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const byId = useMemo(() => {
    const m = new Map<number, RawEntry>();
    for (const e of entries) m.set(e.i, e);
    return m;
  }, [entries]);

  const dueIds = useMemo(() => {
    const now = Date.now();
    return Object.values(srs)
      .filter((c) => isCardDue(c, now) && byId.has(c.entryId))
      .sort((a, b) => a.due - b.due)
      .map((c) => c.entryId);
  }, [srs, byId]);

  const learnedCount = useMemo(
    () => Object.values(srs).filter((c) => c.reps >= 1).length,
    [srs]
  );

  useEffect(() => {
    if (!activeDeck) {
      setQueue([]);
      setDoneCount(0);
      setInitialTotal(0);
      setRevealed(false);
      setSaveNote(null);
      return;
    }
    const now = Date.now();
    const dueFirst = activeDeck.entryIds.filter((id) => isCardDue(srs[String(id)], now));
    const newOnes = activeDeck.entryIds.filter((id) => !srs[String(id)]);
    const rest = activeDeck.entryIds.filter((id) => srs[String(id)] && !isCardDue(srs[String(id)], now));
    const ordered =
      dueFirst.length + newOnes.length > 0
        ? [...dueFirst, ...newOnes].slice(0, SESSION_LIMIT)
        : rest.slice(0, SESSION_LIMIT);
    setQueue(ordered);
    setInitialTotal(ordered.length);
    setDoneCount(0);
    setRevealed(false);
    setSaveNote(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDeck]);

  const currentEntry = queue.length > 0 ? byId.get(queue[0]) ?? null : null;

  // Ready this card and the next two; go quiet when the card changes or the view closes
  const upcomingIds = queue.slice(0, 3).join(',');
  useEffect(() => {
    queue.slice(0, 3).forEach((id) => audioManager.preload(byId.get(id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upcomingIds, byId]);
  useEffect(() => () => audioManager.stop(), [currentEntry?.i]);

  useEffect(() => {
    if (!currentEntry || !settings.autoPlayAudio || currentEntry.au === 0) return;
    if (settings.flashcardPrompt === 'arabic' && !revealed) {
      void audioManager.play(currentEntry);
    } else if (settings.flashcardPrompt === 'english' && revealed) {
      void audioManager.play(currentEntry);
    }
  }, [currentEntry?.i, revealed, settings.autoPlayAudio, settings.flashcardPrompt]);

  const handleGrade = (grade: ReviewGrade) => {
    if (!currentEntry) return;
    const intervalText = previewInterval(srs[String(currentEntry.i)], currentEntry.i, grade);
    onGrade(currentEntry.i, grade);
    setSaveNote(`Saved on device · next in ${intervalText}`);
    const [, ...rest] = queue;
    if (grade === 'again') {
      const pos = Math.min(2, rest.length);
      setQueue([...rest.slice(0, pos), currentEntry.i, ...rest.slice(pos)]);
    } else {
      setQueue(rest);
      setDoneCount((c) => c + 1);
    }
    setRevealed(false);
  };

  useEffect(() => {
    if (!activeDeck || !currentEntry) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ') {
        e.preventDefault();
        if (!revealed) setRevealed(true);
      } else if (e.key.toLowerCase() === 'a') {
        void audioManager.play(currentEntry);
      } else if (revealed) {
        if (e.key === '1') handleGrade('again');
        else if (e.key === '2') handleGrade('hard');
        else if (e.key === '3') handleGrade('good');
        else if (e.key === '4') handleGrade('easy');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (activeDeck) {
    const progress = initialTotal > 0 ? Math.min(100, Math.round((doneCount / initialTotal) * 100)) : 100;

    return (
      <div className="view">
        <div className="view-header with-pad">
          <div className="view-header-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0, overflow: 'hidden' }}>
              <button
                type="button"
                className="icon-btn"
                style={{ flexShrink: 0 }}
                aria-label="Exit study session"
                onClick={() => onStartDeck(null)}
              >
                <ArrowLeft size={19} />
              </button>
              <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                <h1
                  className="view-title"
                  style={{
                    display: 'block',
                    fontSize: 16,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeDeck.label}
                </h1>
                <div className="view-subtitle tabular">
                  {doneCount} / {initialTotal} reviewed
                </div>
              </div>
            </div>
            {currentEntry && (
              <button
                type="button"
                className="text-link"
                style={{ flexShrink: 0 }}
                onClick={() => onOpenEntry(currentEntry)}
              >
                Entry
              </button>
            )}
          </div>
        </div>

        <div className="flashcard-stage">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>

          {!currentEntry ? (
            <div className="empty-state" style={{ margin: 'auto 0' }}>
              <CheckCircle2 size={38} color="var(--success)" strokeWidth={1.7} />
              <div className="empty-state-title" style={{ fontSize: 18, marginTop: 4 }}>
                Session complete
              </div>
              <div style={{ fontSize: 13.5, maxWidth: 260 }}>
                Reviewed {doneCount} {doneCount === 1 ? 'card' : 'cards'} in {activeDeck.label}.
              </div>
              <button
                type="button"
                className="btn primary"
                style={{ marginTop: 12 }}
                onClick={() => onStartDeck(null)}
              >
                Back to Decks
              </button>
            </div>
          ) : (
            <>
              <div
                className="flashcard"
                role="button"
                tabIndex={0}
                onClick={() => setRevealed((r) => !r)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setRevealed((r) => !r);
                }}
              >
                {settings.flashcardPrompt === 'arabic' ? (
                  <>
                    <div className={`fc-ar${currentEntry.k === 's' ? ' is-sentence' : ''}`}>
                      {getDisplayArabic(currentEntry, settings.showTashkeel)}
                    </div>
                    {(revealed || settings.showPronunciationOnCard) && currentEntry.r && (
                      <div className="fc-pron">
                        {formatPronunciation(currentEntry, settings.pronunciation)}
                      </div>
                    )}
                    {revealed && (
                      <>
                        <div className="fc-divider" />
                        <div className="fc-en">{currentEntry.e}</div>
                        {currentEntry.pl && (
                          <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                            Plural: <span className="ar" style={{ fontSize: 17, color: 'var(--ink-secondary)' }}>{currentEntry.pl}</span>
                          </div>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <div className="fc-en" style={{ fontSize: 26 }}>
                      {currentEntry.e}
                    </div>
                    {revealed && (
                      <>
                        <div className="fc-divider" />
                        <div className={`fc-ar${currentEntry.k === 's' ? ' is-sentence' : ''}`}>
                          {getDisplayArabic(currentEntry, settings.showTashkeel)}
                        </div>
                        {currentEntry.r && (
                          <div className="fc-pron">
                            {formatPronunciation(currentEntry, settings.pronunciation)}
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}

                {currentEntry.au !== 0 && (revealed || settings.flashcardPrompt === 'arabic') && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      marginTop: 12,
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      id="flashcard-repeat-audio"
                      className={`btn${playingId === currentEntry.i ? ' primary' : ''}`}
                      style={{ height: 34, fontSize: 12.5 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        void audioManager.play(currentEntry, 1);
                      }}
                    >
                      {playingId === currentEntry.i ? <Volume2 size={14} /> : <RotateCcw size={13} />}
                      {playingId === currentEntry.i ? 'Playing…' : 'Repeat'}
                    </button>
                    <button
                      type="button"
                      className="btn"
                      style={{ height: 34, fontSize: 12.5, padding: '0 10px' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        void audioManager.play(currentEntry, 0.72);
                      }}
                      title="Play slowly at 0.72× speed"
                    >
                      0.7×
                    </button>
                  </div>
                )}

                {!revealed && <div className="fc-hint">Tap card to reveal</div>}
              </div>

              {!revealed ? (
                <button
                  type="button"
                  id="flashcard-reveal-btn"
                  className="reveal-btn"
                  onClick={() => setRevealed(true)}
                >
                  Show Answer
                </button>
              ) : (
                <div className="grade-row">
                  {(['again', 'hard', 'good', 'easy'] as ReviewGrade[]).map((grade, idx) => (
                    <button
                      key={grade}
                      type="button"
                      className={`grade-btn ${grade}`}
                      onClick={() => handleGrade(grade)}
                      title={`Keyboard: ${idx + 1}`}
                    >
                      <strong style={{ textTransform: 'capitalize' }}>{grade}</strong>
                      <span className="tabular">
                        {previewInterval(srs[String(currentEntry.i)], currentEntry.i, grade)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  marginTop: 10,
                  fontSize: 11.5,
                  color: 'var(--ink-muted)',
                }}
              >
                <Check size={12} color="var(--success)" />
                <span className="tabular">
                  {saveNote || `Saved on this device · ${reviewStats.totalReviews} reviews`}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (readAloudOpen) {
    return (
      <ReadAloudView
        entries={entries}
        bookmarks={bookmarkSet}
        playingId={playingId}
        pronunciation={settings.pronunciation}
        speechCheck={resolveSpeechCheck(settings.speechCheck)}
        initialId={linkedId}
        onUseInAppCheck={() => onUpdateSettings({ speechCheck: 'device' })}
        onToggleBookmark={onToggleBookmark}
        onOpenEntry={onOpenEntry}
        onBack={() => setReadAloudOpen(false)}
      />
    );
  }

  const starterTopics = topics.slice(0, 8);

  return (
    <div className="view">
      <div className="view-header with-pad">
        <div className="view-header-row">
          <h1 className="view-title">Study</h1>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span className="view-subtitle tabular">{learnedCount} learned</span>
            <button type="button" className="text-link" onClick={onExportBackup}>
              Export
            </button>
          </div>
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 3 }}>
          Progress is stored locally in this browser (no cloud sync yet)
        </div>
      </div>

      <div className="scroll-area">
        <div className="study-stats">
          <div className="stat-cell">
            <div className="stat-val accent">{dueIds.length}</div>
            <div className="stat-label">Due</div>
          </div>
          <div className="stat-cell">
            <div className="stat-val">{reviewStats.reviewedToday}</div>
            <div className="stat-label">Today</div>
          </div>
          <div className="stat-cell">
            <div className="stat-val">{reviewStats.streak}</div>
            <div className="stat-label">Streak</div>
          </div>
        </div>

        <div className="k-section-head" style={{ paddingTop: 8 }}>
          <span>Reading Practice</span>
        </div>

        <button
          type="button"
          id="open-read-aloud-btn"
          className="deck-row"
          style={{ borderTop: '1px solid var(--rule)' }}
          onClick={() => setReadAloudOpen(true)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <Mic size={17} color="var(--accent)" />
            <div>
              <div className="deck-title">Read Aloud</div>
              <div className="deck-sub">Random cards without vowels · mic check</div>
            </div>
          </div>
          <ChevronRight size={15} color="var(--rule-strong)" />
        </button>

        <div className="k-section-head">
          <span>Decks</span>
        </div>

        <button
          type="button"
          className="deck-row"
          disabled={dueIds.length === 0}
          style={{ opacity: dueIds.length === 0 ? 0.5 : 1, borderTop: '1px solid var(--rule)' }}
          onClick={() => onStartDeck({ label: 'Due Today', entryIds: dueIds })}
        >
          <div>
            <div className="deck-title">Due for Review</div>
            <div className="deck-sub">Scheduled cards ready right now</div>
          </div>
          <span className="deck-count">{dueIds.length}</span>
        </button>

        <button
          type="button"
          className="deck-row"
          disabled={bookmarks.length === 0}
          style={{ opacity: bookmarks.length === 0 ? 0.5 : 1 }}
          onClick={() => onStartDeck({ label: 'Saved Words', entryIds: bookmarks })}
        >
          <div>
            <div className="deck-title">Bookmarks</div>
            <div className="deck-sub">Every starred word</div>
          </div>
          <span className="deck-count">{bookmarks.length}</span>
        </button>

        {lists.map((list) => (
          <button
            key={list.id}
            type="button"
            className="deck-row"
            disabled={list.entryIds.length === 0}
            style={{ opacity: list.entryIds.length === 0 ? 0.5 : 1 }}
            onClick={() => onStartDeck({ label: list.name, entryIds: list.entryIds })}
          >
            <div>
              <div className="deck-title">{list.name}</div>
              <div className="deck-sub">Custom list</div>
            </div>
            <span className="deck-count">{list.entryIds.length}</span>
          </button>
        ))}

        <div className="k-section-head">
          <span>Topics</span>
        </div>
        {starterTopics.map((topic, idx) => {
          const topicIds = studyIds(
            entries.filter((e) => e.t === topic.id).map((e) => e.i),
            srs
          );
          const reviewed = topicIds.filter((id) => srs[String(id)]).length;
          return (
            <button
              key={topic.id}
              type="button"
              className="deck-row"
              style={idx === 0 ? { borderTop: '1px solid var(--rule)' } : undefined}
              onClick={() => onStartDeck({ label: topic.name, entryIds: topicIds })}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                <span className="topic-code">{topic.code}</span>
                <div>
                  <div className="deck-title">{topic.name}</div>
                  <div className="deck-sub tabular">
                    {reviewed} / {topic.count} started
                  </div>
                </div>
              </div>
              <span className="topic-count">{topic.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
