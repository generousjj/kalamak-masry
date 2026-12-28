import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Flame, Gauge, Volume2 } from 'lucide-react';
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
  activeDeck: ActiveDeck | null;
  onStartDeck: (deck: ActiveDeck | null) => void;
  onGrade: (entryId: number, grade: ReviewGrade) => void;
  onOpenEntry: (entry: RawEntry) => void;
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
  activeDeck,
  onStartDeck,
  onGrade,
  onOpenEntry,
}: StudyViewProps) {
  const [queue, setQueue] = useState<number[]>([]);
  const [doneCount, setDoneCount] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [revealed, setRevealed] = useState(false);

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

  // Initialize queue whenever activeDeck changes
  useEffect(() => {
    if (!activeDeck) {
      setQueue([]);
      setDoneCount(0);
      setInitialTotal(0);
      setRevealed(false);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDeck]);

  const currentEntry = queue.length > 0 ? byId.get(queue[0]) ?? null : null;

  // Auto-play audio on card display when prompt is Arabic (or on reveal if prompt is English)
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
    onGrade(currentEntry.i, grade);
    const [, ...rest] = queue;
    if (grade === 'again') {
      // Re-insert shortly in the same session so learner gets immediate reinforcement
      const pos = Math.min(2, rest.length);
      const nextQueue = [...rest.slice(0, pos), currentEntry.i, ...rest.slice(pos)];
      setQueue(nextQueue);
    } else {
      setQueue(rest);
      setDoneCount((c) => c + 1);
    }
    setRevealed(false);
  };

  // Keyboard shortcuts for desktop power users (Space to reveal, 1-4 to grade, A to replay audio)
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
        <div className="view-header">
          <div className="view-header-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="icon-btn"
                aria-label="Exit study session"
                onClick={() => onStartDeck(null)}
              >
                <ArrowLeft size={20} />
              </button>
              <div>
                <h1 className="view-title" style={{ fontSize: 17 }}>
                  {activeDeck.label}
                </h1>
                <div className="view-subtitle tabular">
                  {doneCount} / {initialTotal} done
                </div>
              </div>
            </div>
            {currentEntry && (
              <button
                type="button"
                className="chip"
                onClick={() => onOpenEntry(currentEntry)}
              >
                Details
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
              <CheckCircle2 size={46} color="var(--success)" strokeWidth={1.8} />
              <div className="empty-state-title" style={{ fontSize: 20, marginTop: 6 }}>
                Session complete
              </div>
              <div style={{ fontSize: 14, maxWidth: 280 }}>
                Nice work! Reviewed <strong>{doneCount}</strong> {doneCount === 1 ? 'card' : 'cards'} in {activeDeck.label}.
              </div>
              <button
                type="button"
                className="action-btn primary"
                style={{ marginTop: 14 }}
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
                {currentEntry.au !== 0 && (
                  <div className="fc-audio-row">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Play slow"
                      onClick={(e) => {
                        e.stopPropagation();
                        void audioManager.play(currentEntry, 0.72);
                      }}
                    >
                      <Gauge size={18} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Play audio"
                      onClick={(e) => {
                        e.stopPropagation();
                        void audioManager.play(currentEntry);
                      }}
                    >
                      <Volume2 size={20} />
                    </button>
                  </div>
                )}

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
                          <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                            Plural / Alt: <span className="ar" style={{ fontSize: 18 }}>{currentEntry.pl}</span>
                          </div>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <div className="fc-en" style={{ fontSize: 28 }}>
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

                {!revealed && <div className="fc-hint">Tap card or press Space to reveal</div>}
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
            </>
          )}
        </div>
      </div>
    );
  }

  const starterTopics = topics.slice(0, 8);

  return (
    <div className="view">
      <div className="view-header">
        <h1 className="view-title">Study</h1>
        <div className="view-subtitle">Spaced repetition flashcards backed by native audio</div>
      </div>

      <div className="scroll-area">
        <div className="content-narrow">
          <div className="study-stats-row">
            <div className="stat-card">
              <div className="stat-val accent">{dueIds.length}</div>
              <div className="stat-label">Due Now</div>
            </div>
            <div className="stat-card">
              <div className="stat-val">{reviewStats.reviewedToday}</div>
              <div className="stat-label">Today</div>
            </div>
            <div className="stat-card">
              <div className="stat-val gold" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Flame size={18} />
                {reviewStats.streak}
              </div>
              <div className="stat-label">Day Streak</div>
            </div>
          </div>

          <div className="section-label">
            <span>Review Decks</span>
            <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 500 }}>
              {learnedCount} learned
            </span>
          </div>

          <button
            type="button"
            className="deck-card"
            disabled={dueIds.length === 0}
            style={{ opacity: dueIds.length === 0 ? 0.6 : 1 }}
            onClick={() => onStartDeck({ label: 'Due Today', entryIds: dueIds })}
          >
            <div>
              <div className="deck-title">Due for Review</div>
              <div className="deck-sub">
                {dueIds.length > 0
                  ? 'Cards scheduled by SM-2 for right now'
                  : 'All caught up — start a topic deck below!'}
              </div>
            </div>
            <span className="deck-pill">{dueIds.length}</span>
          </button>

          <button
            type="button"
            className="deck-card"
            disabled={bookmarks.length === 0}
            style={{ opacity: bookmarks.length === 0 ? 0.6 : 1 }}
            onClick={() => onStartDeck({ label: 'Saved Words', entryIds: bookmarks })}
          >
            <div>
              <div className="deck-title">Bookmarked Words</div>
              <div className="deck-sub">
                {bookmarks.length > 0
                  ? 'Practice every word you starred'
                  : 'Star words in the dictionary to build your deck'}
              </div>
            </div>
            <span className="deck-pill">{bookmarks.length}</span>
          </button>

          {lists.map((list) => (
            <button
              key={list.id}
              type="button"
              className="deck-card"
              disabled={list.entryIds.length === 0}
              style={{ opacity: list.entryIds.length === 0 ? 0.6 : 1 }}
              onClick={() => onStartDeck({ label: list.name, entryIds: list.entryIds })}
            >
              <div>
                <div className="deck-title">{list.name}</div>
                <div className="deck-sub">Custom list</div>
              </div>
              <span className="deck-pill">{list.entryIds.length}</span>
            </button>
          ))}

          <div className="section-label" style={{ marginTop: 22 }}>
            <span>Start a Topic Deck</span>
          </div>
          {starterTopics.map((topic) => {
            const topicIds = entries.filter((e) => e.t === topic.id).map((e) => e.i);
            const reviewed = topicIds.filter((id) => srs[String(id)]).length;
            return (
              <button
                key={topic.id}
                type="button"
                className="deck-card"
                onClick={() => onStartDeck({ label: topic.name, entryIds: topicIds })}
              >
                <div>
                  <div className="deck-title">
                    <span style={{ color: 'var(--accent)', fontSize: 12.5, marginRight: 6 }} className="tabular">
                      {topic.code}
                    </span>
                    {topic.name}
                  </div>
                  <div className="deck-sub tabular">
                    {reviewed} / {topic.count} started
                  </div>
                </div>
                <span className="deck-pill">{topic.count}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
