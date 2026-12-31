import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Languages, Volume2 } from 'lucide-react';
import type { DictionaryIndex } from '../lib/search';
import { getSavedTranslation, translate, type TranslateTo } from '../lib/translate';
import { audioManager } from '../lib/audio';
import { isTtsSupported, speakArabicPreview } from '../lib/tts';
import type { RawEntry } from '../lib/types';

interface TranslateCardProps {
  text: string;
  to: TranslateTo;
  entries: RawEntry[];
  index: DictionaryIndex;
  onTranslate: () => void;
  onLookUp: (masry: string) => void;
}

/** Offers to translate the searched sentence. Nothing is sent until it's tapped. */
export function TranslateCard({ text, to, entries, index, onTranslate, onLookUp }: TranslateCardProps) {
  const [result, setResult] = useState(() => getSavedTranslation(text, to));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = async () => {
    setBusy(true);
    setError('');
    onTranslate();
    try {
      const answer = await translate(text, to, entries, index);
      if (mounted.current) setResult(answer);
    } catch (e) {
      if (mounted.current) setError((e as Error).message);
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result!.text);
      setCopied(true);
    } catch {
      setError("Couldn't copy. Press and hold the text instead.");
    }
  };

  const masry = to === 'masry';
  return (
    <section className="translate-card" aria-label="Translation" aria-live="polite">
      {result ? (
        <>
          <div className="translate-label">AI translation</div>
          <div className={`translate-text${masry ? ' ar' : ''}`} dir={masry ? 'rtl' : 'ltr'} lang={masry ? 'arz' : 'en'}>
            {result.text}
          </div>
          {result.formal.length > 0 && (
            <div className="translate-note warn">Sounds formal, not Masry: {result.formal.join('، ')}</div>
          )}
          {result.unknown.length > 0 && (
            <div className="translate-note">Not in the dictionary, so double-check: {result.unknown.join('، ')}</div>
          )}
          <div className="translate-actions">
            {masry && (
              <button type="button" className="btn" onClick={() => onLookUp(result.text)}>
                Word by word
              </button>
            )}
            {masry && isTtsSupported() && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  audioManager.stop();
                  speakArabicPreview(result.text);
                }}
              >
                <Volume2 size={14} />
                TTS
              </button>
            )}
            <button type="button" className="btn" onClick={() => void copy()}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="translate-start" disabled={busy} onClick={() => void run()}>
          <Languages size={18} />
          <span>
            <span className="translate-start-title">
              {busy ? 'Translating…' : masry ? 'Translate to Masry' : 'Translate to English'}
            </span>
            <span className="translate-start-sub">Sends this text to an online AI</span>
          </span>
        </button>
      )}
      {error && (
        <div className="translate-note warn" role="alert">
          {error}
        </div>
      )}
    </section>
  );
}
