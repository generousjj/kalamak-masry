import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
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
import { isRecordingSupported, recordSpeech, type Recording } from '../lib/microphone';
import {
  ARABIC_SPEECH_LANGS,
  createArabicRecognizer,
  isIos,
  isIosHomeScreenApp,
  isSpeechRecognitionSupported,
  openReadAloudInSafari,
  scoreArabicReading,
  type ReadingScore,
  type SpeechRecognitionLike,
} from '../lib/speech';
import {
  checkReading,
  isSpeechModelDownloaded,
  loadSpeechModel,
  prepareReading,
  unloadSpeechModel,
} from '../lib/speechCheck';
import { SPEECH_MODEL_SIZE } from '../lib/speechModelInfo';
import type { PronunciationStyle, RawEntry } from '../lib/types';

/** Say so if the recognizer hasn't started by now */
const NO_START_MS = 8000;
/** Give up if it started but heard nothing */
const NO_SPEECH_MS = 10_000;
/** Silence that ends an attempt when the browser doesn't end it itself */
const PAUSE_MS = 1500;
/** After Stop, how long to wait for a last result */
const STOP_MS = 1200;

const NO_SPEECH_MESSAGE = 'No speech detected — tap Speak and try again.';

/** The language that has produced a result here, so later attempts skip the others */
let speechLang: string | null = null;

function unavailableMessage(): string {
  if (isIos()) {
    return 'Speech checking isn’t available. Turn on Siri, and Dictation under Settings → General → Keyboard, or switch to the in-app checker under More.';
  }
  return 'Arabic speech checking isn’t available in this browser. You can still reveal & compare with audio.';
}

/** `browser`: use the browser's own speech recognition, by choice or because the model failed */
type ModelState = 'unknown' | 'missing' | 'loading' | 'ready' | 'browser';

type PoolMode = 'mixed' | 'words' | 'phrases';

interface ReadAloudViewProps {
  entries: RawEntry[];
  bookmarks: Set<number>;
  playingId: number | null;
  pronunciation: PronunciationStyle;
  speechCheck: 'browser' | 'device';
  /** Word to start on instead of a random one */
  initialId: number | null;
  onUseInAppCheck: () => void;
  onToggleBookmark: (id: number) => void;
  onOpenEntry: (entry: RawEntry) => void;
  onBack: () => void;
}

export function ReadAloudView({
  entries,
  bookmarks,
  playingId,
  pronunciation,
  speechCheck,
  initialId,
  onUseInAppCheck,
  onToggleBookmark,
  onOpenEntry,
  onBack,
}: ReadAloudViewProps) {
  const initialEntry = useRef(entries.find((e) => e.i === initialId) ?? null);
  const [poolMode, setPoolMode] = useState<PoolMode>(
    initialEntry.current?.k === 's' ? 'phrases' : 'words'
  );
  const [showTashkeel, setShowTashkeel] = useState(false); // OFF by default for real fast-reading skills!
  const [current, setCurrent] = useState<RawEntry | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [result, setResult] = useState<ReadingScore | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stats, setStats] = useState({ attempted: 0, matched: 0 });
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const recordingRef = useRef<Recording | null>(null);
  const canRecord = useMemo(() => isRecordingSupported(), []);
  const speechSupported = useMemo(
    () => canRecord || isSpeechRecognitionSupported() || isIosHomeScreenApp(),
    [canRecord]
  );
  const [model, setModel] = useState<ModelState>('unknown');
  const [modelPercent, setModelPercent] = useState(0);
  const [scoring, setScoring] = useState(false);
  // Apple's recognition doesn't work in Home Screen apps, so offer Safari instead
  const needsSafari = model === 'browser' && isIosHomeScreenApp();

  const startModel = useCallback(() => {
    setErrorMsg(null);
    setModel('loading');
    setModelPercent(0);
    loadSpeechModel(setModelPercent).then(
      () => setModel('ready'),
      () => setModel((m) => (m === 'loading' ? 'browser' : m))
    );
  }, []);

  // Start it straight away if it is already on this device; otherwise ask first
  useEffect(() => {
    if (!canRecord || (speechCheck === 'browser' && (isIos() || isSpeechRecognitionSupported()))) {
      setModel('browser');
      return;
    }
    let left = false;
    void isSpeechModelDownloaded().then((downloaded) => {
      if (left) return;
      if (downloaded) startModel();
      else setModel('missing');
    });
    return () => {
      left = true;
      unloadSpeechModel();
    };
  }, [canRecord, speechCheck, startModel]);

  const pool = useMemo(() => {
    const base = entries.filter((e) => e.au !== 0 && Boolean(e.r));
    if (poolMode === 'words') return base.filter((e) => e.k !== 's');
    if (poolMode === 'phrases') return base.filter((e) => e.k === 's');
    return base;
  }, [entries, poolMode]);

  const stopListening = useCallback(() => {
    if (recordingRef.current) {
      recordingRef.current.cancel();
      recordingRef.current = null;
      audioManager.setMicActive(false);
    }
    setScoring(false);
    if (recRef.current) {
      try {
        recRef.current.abort();
      } catch {
        // ignore
      }
      recRef.current = null;
      audioManager.setMicActive(false);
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
    if (initialEntry.current) {
      setCurrent(initialEntry.current);
      initialEntry.current = null;
    } else {
      pickNext();
    }
    return () => stopListening();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolMode, pool.length]);

  useEffect(() => {
    audioManager.preload(current);
    return () => audioManager.stop();
  }, [current]);

  const startSpeaking = useCallback(() => {
    if (!current || scoring || model === 'unknown' || model === 'loading') return;
    if (listening) {
      stopRef.current?.();
      return;
    }
    if (model === 'missing') {
      startModel();
      return;
    }
    if (needsSafari) {
      setErrorMsg(null);
      openReadAloudInSafari(current.i, () =>
        setErrorMsg(`If Safari didn’t open, go to ${window.location.host}${window.location.pathname} there.`)
      );
      return;
    }

    if (model === 'ready') {
      setErrorMsg(null);
      setResult(null);
      setInterim('');
      setListening(true);
      audioManager.setMicActive(true);
      const recording = recordSpeech(() => undefined);
      recordingRef.current = recording;
      prepareReading(current, entries);
      stopRef.current = recording.stop;
      const isCurrent = () => recordingRef.current === recording;
      void (async () => {
        try {
          const audio = await recording.audio.finally(() => {
            if (!isCurrent()) return;
            audioManager.setMicActive(false);
            setListening(false);
          });
          if (!isCurrent()) return;
          if (!audio) {
            setErrorMsg(NO_SPEECH_MESSAGE);
            return;
          }
          setScoring(true);
          const scored = await checkReading(current, audio, entries);
          if (!isCurrent()) return;
          setResult(scored);
          setRevealed(true);
          setStats((prev) => ({
            attempted: prev.attempted + 1,
            matched: prev.matched + (scored.verdict === 'match' ? 1 : 0),
          }));
        } catch (e) {
          if (!isCurrent()) return;
          const denied = e instanceof DOMException && e.name === 'NotAllowedError';
          setErrorMsg(
            denied
              ? 'Microphone permission denied. Allow mic access for this site, then try again.'
              : 'Could not check that recording. Try again, or reveal & compare with audio.'
          );
        } finally {
          if (isCurrent()) {
            recordingRef.current = null;
            setScoring(false);
          }
        }
      })();
      return;
    }

    setErrorMsg(null);
    setResult(null);
    setInterim('');

    const listen = (langIndex: number) => {
      const lang = speechLang ?? ARABIC_SPEECH_LANGS[langIndex];
      const rec = createArabicRecognizer(lang);
      if (!rec) {
        setErrorMsg('Speech recognition is not supported on this browser. Try Chrome or Safari.');
        return;
      }
      recRef.current = rec;
      setListening(true);
      audioManager.setMicActive(true);

      let heard: string[] = [];
      let settled = false;
      let timer = 0;
      const wait = (ms: number, then: () => void) => {
        window.clearTimeout(timer);
        timer = window.setTimeout(then, ms);
      };
      /** False once another attempt or card has replaced this one */
      const isCurrent = () => recRef.current === rec;

      const finish = (message?: string) => {
        window.clearTimeout(timer);
        if (settled || !isCurrent()) return;
        settled = true;
        recRef.current = null;
        setListening(false);
        setInterim('');
        audioManager.setMicActive(false);
        if (heard.length > 0) {
          const scored = scoreArabicReading(current.a, heard);
          setResult(scored);
          setRevealed(true);
          setErrorMsg(null);
          setStats((prev) => ({
            attempted: prev.attempted + 1,
            matched: prev.matched + (scored.verdict === 'match' ? 1 : 0),
          }));
        } else if (message) {
          setErrorMsg(message);
        }
        try {
          rec.abort();
        } catch {
          // already ended
        }
      };

      stopRef.current = () => {
        setListening(false);
        wait(STOP_MS, () => finish());
        try {
          rec.stop();
        } catch {
          finish();
        }
      };

      rec.onstart = () => {
        if (!isCurrent()) return;
        setErrorMsg(null);
        wait(NO_SPEECH_MS, () => finish(NO_SPEECH_MESSAGE));
      };

      rec.onresult = (event) => {
        if (!isCurrent()) return;
        speechLang = lang;
        const finals: string[] = [];
        let partial = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            for (let k = 0; k < res.length; k++) finals.push(res[k].transcript);
          }
          partial += res[0].transcript;
        }
        if (finals.length > 0) {
          heard = finals;
          finish();
        } else if (partial.trim()) {
          // Some iOS versions never mark a result final, so settle after a pause
          heard = [partial];
          setInterim(partial);
          wait(PAUSE_MS, () => finish());
        }
      };

      rec.onerror = (e) => {
        if (!isCurrent()) return;
        const unavailable =
          e.error === 'service-not-allowed' || e.error === 'language-not-supported';
        if (unavailable && !speechLang && langIndex + 1 < ARABIC_SPEECH_LANGS.length) {
          window.clearTimeout(timer);
          recRef.current = null;
          listen(langIndex + 1);
        } else if (unavailable) {
          finish(unavailableMessage());
        } else if (e.error === 'not-allowed') {
          finish('Microphone permission denied. Allow mic access in browser settings.');
        } else if (e.error === 'no-speech') {
          finish(NO_SPEECH_MESSAGE);
        } else {
          finish(
            e.error === 'aborted'
              ? undefined
              : `Speech check unavailable (${e.error}). You can still reveal & compare with audio.`
          );
        }
      };

      rec.onend = () => finish(NO_SPEECH_MESSAGE);

      // A dead recognizer sends no events at all. Only hint: a permission prompt may be open.
      wait(NO_START_MS, () => {
        if (isCurrent()) {
          setErrorMsg(isIos() ? unavailableMessage() : 'Still waiting for the microphone…');
        }
      });

      try {
        rec.start();
      } catch {
        finish('Could not start microphone.');
      }
    };

    listen(0);
  }, [current, entries, listening, model, needsSafari, scoring, startModel]);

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
  const pct = result?.scorePct === undefined ? '' : ` · ${result.scorePct}%`;
  const busy = scoring || model === 'loading' || model === 'unknown';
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

          {!revealed && !listening && !scoring && !interim && (
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', maxWidth: 290 }}>
              {model === 'missing'
                ? `Checking your pronunciation needs a one-time ${SPEECH_MODEL_SIZE} download. After that it’s free, works offline, and your voice stays on this device.`
                : model === 'loading'
                  ? 'Getting the pronunciation checker ready…'
                  : needsSafari
                    ? 'Apple’s speech check doesn’t work in Home Screen apps. Open this card in Safari to check it, or use the in-app checker here.'
                    : 'Read aloud in Egyptian Arabic, then check your pronunciation.'}
            </div>
          )}

          {needsSafari && canRecord && !revealed && (
            <button
              type="button"
              id="use-in-app-check-btn"
              className="btn"
              onClick={() => {
                setErrorMsg(null);
                if (speechCheck === 'device') startModel();
                else onUseInAppCheck();
              }}
            >
              Use in-app checker
            </button>
          )}

          {listening && (
            <div style={{ fontSize: 13.5, color: 'var(--accent)', fontWeight: 500 }}>
              {interim ? (
                <span className="ar" style={{ fontSize: 20 }}>
                  {interim}
                </span>
              ) : (
                'Listening…'
              )}
            </div>
          )}

          {scoring && (
            <div style={{ fontSize: 13.5, color: 'var(--accent)', fontWeight: 500 }}>Checking…</div>
          )}

          {result && (
            <div className={`read-verdict ${result.verdict}`} id="read-verdict">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 650 }}>
                {result.verdict === 'match' && <CheckCircle2 size={16} />}
                {result.verdict !== 'match' && <AlertCircle size={16} />}
                <span>
                  {result.verdict === 'match'
                    ? `Match${pct}`
                    : result.verdict === 'close'
                    ? `Close${pct}`
                    : `Try again${pct}`}
                </span>
              </div>
              {result.closerTo && (
                <div style={{ fontSize: 12.5, marginTop: 3, opacity: 0.9 }}>
                  Sounded closer to:{' '}
                  <span className="ar" style={{ fontSize: 16 }}>{result.closerTo.a}</span>
                </div>
              )}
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
              disabled={!speechSupported || busy}
              aria-label={
                listening
                  ? 'Stop listening'
                  : model === 'missing'
                    ? 'Download the pronunciation checker'
                    : needsSafari
                      ? 'Open in Safari'
                    : 'Speak aloud'
              }
            >
              <span
                className={`random-circle primary${listening ? ' listening' : ''}`}
                style={{ opacity: speechSupported && !busy ? 1 : 0.45 }}
              >
                {speechSupported ? (
                  listening ? (
                    <RotateCcw size={21} />
                  ) : model === 'missing' ? (
                    <Download size={21} />
                  ) : needsSafari ? (
                    <ExternalLink size={21} />
                  ) : (
                    <Mic size={22} />
                  )
                ) : (
                  <MicOff size={20} />
                )}
              </span>
              <span className="random-action-label">
                {listening
                  ? 'Stop'
                  : model === 'missing'
                    ? 'Download'
                    : needsSafari
                      ? 'Safari'
                    : model === 'loading'
                      ? `${modelPercent}%`
                      : result
                        ? 'Retry'
                        : 'Speak'}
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
              ? needsSafari
                ? 'Safari keeps its own bookmarks and settings'
                : model === 'browser'
                ? `Uses ${isIos() ? 'Apple' : 'browser'} speech recognition · compare with Listen for exact accent`
                : 'Checked on this device · compare with Listen for exact accent'
              : 'Speech recognition unavailable in this browser — use Reveal & Listen to practice'}
          </div>
        </div>
      </div>
    </div>
  );
}
