import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Mic,
  MicOff,
  RotateCcw,
  Shuffle,
  Star,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import { formatPronunciation, getDisplayArabic } from '../lib/arabic';
import { audioManager } from '../lib/audio';
import {
  createArabicRecognizer,
  isSpeechRecognitionSupported,
  scoreArabicReading,
  type ReadingScore,
  type SpeechRecognitionLike,
} from '../lib/speech';
import type { PronunciationStyle, RawEntry } from '../lib/types';

type PoolMode = 'mixed' | 'words' | 'phrases';

interface ReadAloudViewProps {
  entries: RawEntry[];
  bookmarks: Set<number>;
  playingId: number | null;
  pronunciation: PronunciationStyle;
  onToggleBookmark: (id: number) => void;
  onOpenEntry: (entry: RawEntry) => void;
  onBack: () => void;
}

export function ReadAloudView({
  entries,
  bookmarks,
  playingId,
  pronunciation,
  onToggleBookmark,
  onOpenEntry,
  onBack,
}: ReadAloudViewProps) {
  const [poolMode, setPoolMode] = useState<PoolMode>('words');
  const [showTashkeel, setShowTashkeel] = useState(false); // OFF by default for real fast-reading skills!
  const [current, setCurrent] = useState<RawEntry | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [result, setResult] = useState<ReadingScore | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stats, setStats] = useState({ attempted: 0, matched: 0 });
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  const pool = useMemo(() => {
    const base = entries.filter((e) => e.au !== 0 && Boolean(e.r));
    if (poolMode === 'words') return base.filter((e) => e.k !== 's');
    if (poolMode === 'phrases') return base.filter((e) => e.k === 's');
    return base;
  }, [entries, poolMode]);

  const stopListening = useCallback(() => {
    if (recRef.current) {
      try {
        recRef.current.abort();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
    setListening(false);
  }, []);

  const pickNext = useCallback(
    (avoidId?: number) => {
      stopListening();
      if (pool.length === 0) return;
      const candidates =
        avoidId !== undefined && pool.length > 1
          ? pool.filter((e) => e.i !== avoidId)
          : pool;
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      setCurrent(next);
      setRevealed(false);
      setResult(null);
      setInterim('');
      setErrorMsg(null);
    },
    [pool, stopListening]
  );

  // Pick initial card and refresh when switching Words / Phrases / Mixed
  useEffect(() => {
    pickNext();
    return () => stopListening();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolMode, pool.length]);

  useEffect(() => {
    audioManager.preload(current);
    return () => audioManager.stop();
  }, [current]);

  const startSpeaking = useCallback(() => {
    if (!current) return;
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    const rec = createArabicRecognizer();
    if (!rec) {
      setErrorMsg('Speech recognition is not supported on this browser. Try Chrome or Safari.');
      return;
    }

    setErrorMsg(null);
    setResult(null);
    setInterim('');
    recRef.current = rec;
    setListening(true);

    let finalAlts: string[] = [];

    rec.onresult = (event) => {
      let interimText = '';
      const finals: string[] = [];
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          for (let k = 0; k < res.length; k++) {
            finals.push(res[k].transcript);
          }
        } else {
          interimText += res[0].transcript;
        }
      }
      if (interimText) setInterim(interimText);
      if (finals.length > 0) {
        finalAlts = finals;
        const scored = scoreArabicReading(current.a, finals);
        setResult(scored);
        setRevealed(true);
        setInterim('');
        setStats((prev) => ({
          attempted: prev.attempted + 1,
          matched: prev.matched + (scored.verdict === 'match' ? 1 : 0),
        }));
      }
    };

    rec.onerror = (e) => {
      setListening(false);
      recRef.current = null;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setErrorMsg('Microphone permission denied. Allow mic access in browser settings.');
      } else if (e.error === 'no-speech') {
        setErrorMsg('No speech detected — tap Speak and try again.');
      } else if (e.error === 'aborted') {
        // user canceled
      } else {
        setErrorMsg(`Speech check unavailable (${e.error}). You can still reveal & compare with audio.`);
      }
    };

    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      if (finalAlts.length === 0) {
        setInterim('');
      }
    };

    try {
      audioManager.stop();
      rec.start();
    } catch {
      setListening(false);
      recRef.current = null;
      setErrorMsg('Could not start microphone.');
    }
  }, [current, listening]);

  // Keyboard shortcuts: Space to speak/stop, R for next card, A to listen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ') {
        e.preventDefault();
        if (speechSupported) startSpeaking();
        else setRevealed(true);
      } else if (e.key.toLowerCase() === 'r' && current) {
        pickNext(current.i);
      } else if (e.key.toLowerCase() === 'a' && current) {
        void audioManager.play(current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, pickNext, speechSupported, startSpeaking]);

  if (!current) return null;

  const isStarred = bookmarks.has(current.i);
  const isPlaying = playingId === current.i;
  const shownAr = getDisplayArabic(current, showTashkeel);
  const pron = formatPronunciation(current, pronunciation);

  return (
    <div className="view">
      <div className="view-header">
        <div className="view-header-row" style={{ paddingBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
            <button
              type="button"
              className="icon-btn"
              style={{ flexShrink: 0 }}
              aria-label="Back to Study"
              onClick={onBack}
            >
              <ArrowLeft size={19} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1 className="view-title" style={{ fontSize: 16 }}>
                Read Aloud
              </h1>
              <div className="view-subtitle tabular">
                {stats.attempted > 0
                  ? `${stats.matched} / ${stats.attempted} matched`
                  : 'Fast reading & pronunciation'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <button
              type="button"
              id="read-tashkeel-toggle"
              className={`tashkeel-toggle${showTashkeel ? ' on' : ''}`}
              onClick={() => setShowTashkeel((v) => !v)}
              title="Toggle Arabic vowel marks (tashkeel)"
            >
              {showTashkeel ? 'Vowels ON' : 'No Vowels'}
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => onOpenEntry(current)}
            >
              Entry
            </button>
          </div>
        </div>

        <div className="underline-tabs" role="tablist" aria-label="Reading card type">
          {([
            ['words', 'Words'],
            ['phrases', 'Phrases'],
            ['mixed', 'Mixed'],
          ] as [PoolMode, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={poolMode === key}
              className={`u-tab${poolMode === key ? ' active' : ''}`}
              onClick={() => setPoolMode(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flashcard-stage" style={{ justifyContent: 'space-between' }}>
        <div
          className="flashcard"
          style={{ cursor: 'default', maxHeight: 420, padding: '26px 20px' }}
        >
          <div
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              display: 'flex',
              gap: 2,
            }}
          >
            <button
              type="button"
              className={`icon-btn${isStarred ? ' starred' : ''}`}
              aria-label={isStarred ? 'Remove bookmark' : 'Save word'}
              onClick={() => onToggleBookmark(current.i)}
            >
              <Star size={17} fill={isStarred ? 'var(--gold)' : 'none'} />
            </button>
          </div>

          <div className={`fc-ar${current.k === 's' ? ' is-sentence' : ''}`} id="read-target-ar">
            {shownAr}
          </div>

          {!revealed && !listening && !interim && (
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Read aloud in Egyptian Arabic, then check your pronunciation.
            </div>
          )}

          {listening && (
            <div style={{ fontSize: 13.5, color: 'var(--accent)', fontWeight: 500 }}>
              {interim ? (
                <span className="ar" style={{ fontSize: 20 }}>
                  {interim}
                </span>
              ) : (
                'Listening (ar-EG)…'
              )}
            </div>
          )}

          {result && (
            <div className={`read-verdict ${result.verdict}`} id="read-verdict">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 650 }}>
                {result.verdict === 'match' && <CheckCircle2 size={16} />}
                {result.verdict !== 'match' && <AlertCircle size={16} />}
                <span>
                  {result.verdict === 'match'
                    ? `Match · ${result.scorePct}%`
                    : result.verdict === 'close'
                    ? `Close · ${result.scorePct}%`
                    : `Try again · ${result.scorePct}%`}
                </span>
              </div>
              {result.bestTranscript && (
                <div style={{ fontSize: 12.5, marginTop: 3, opacity: 0.9 }}>
                  Heard: <span className="ar" style={{ fontSize: 16 }}>{result.bestTranscript}</span>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div style={{ fontSize: 12.5, color: 'var(--danger)', maxWidth: 280 }}>
              {errorMsg}
            </div>
          )}

          {revealed && (
            <>
              <div className="fc-divider" />
              {!showTashkeel && current.a !== current.p && (
                <div className="ar" style={{ fontSize: 24, fontWeight: 500, color: 'var(--ink-secondary)' }}>
                  {current.a}
                </div>
              )}
              {pron && <div className="fc-pron">{pron}</div>}
              <div className="fc-en" style={{ fontSize: 18 }}>{current.e}</div>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <button
                  type="button"
                  className={`btn${isPlaying ? ' primary' : ''}`}
                  style={{ height: 34, fontSize: 12.5 }}
                  onClick={() => void audioManager.play(current, 1)}
                >
                  <Volume2 size={14} />
                  {isPlaying ? 'Playing…' : 'Listen'}
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ height: 34, fontSize: 12.5, padding: '0 10px' }}
                  onClick={() => void audioManager.play(current, 0.72)}
                >
                  0.7×
                </button>
              </div>
            </>
          )}
        </div>

        <div>
          <div className="read-controls">
            <button
              type="button"
              className="random-action"
              onClick={() => setRevealed((r) => !r)}
              aria-label="Reveal pronunciation and meaning"
            >
              <span className="random-circle">
                <Eye size={18} />
              </span>
              <span className="random-action-label">{revealed ? 'Hide' : 'Reveal'}</span>
            </button>

            <button
              type="button"
              id="read-speak-btn"
              className="random-action"
              onClick={startSpeaking}
              disabled={!speechSupported}
              aria-label={listening ? 'Stop listening' : 'Speak aloud'}
            >
              <span
                className={`random-circle primary${listening ? ' listening' : ''}`}
                style={{ opacity: speechSupported ? 1 : 0.45 }}
              >
                {speechSupported ? (
                  listening ? <RotateCcw size={21} /> : <Mic size={22} />
                ) : (
                  <MicOff size={20} />
                )}
              </span>
              <span className="random-action-label">
                {listening ? 'Stop' : result ? 'Retry' : 'Speak'}
              </span>
            </button>

            <button
              type="button"
              id="read-next-btn"
              className="random-action"
              onClick={() => pickNext(current.i)}
              aria-label="Next random card"
            >
              <span className="random-circle">
                <Shuffle size={18} />
              </span>
              <span className="random-action-label">Next</span>
            </button>
          </div>

          <div
            style={{
              textAlign: 'center',
              fontSize: 11,
              color: 'var(--ink-muted)',
              marginTop: 8,
            }}
          >
            {speechSupported
              ? 'Uses browser speech recognition (ar-EG) · compare with Listen for exact accent'
              : 'Speech recognition unavailable in this browser — use Reveal & Listen to practice'}
          </div>
        </div>
      </div>
    </div>
  );
}
