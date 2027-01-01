import { useEffect, useRef } from 'react';
import { Star, Volume2 } from 'lucide-react';
import { formatPronunciation, getDisplayArabic } from '../lib/arabic';
import { audioManager } from '../lib/audio';
import { describeVerbPattern } from '../lib/verbInfo';
import type { OwnedForm } from '../lib/search';
import type { PronunciationStyle, RawEntry } from '../lib/types';

interface EntryRowProps {
  entry: RawEntry;
  selected?: boolean;
  bookmarked?: boolean;
  playingId: number | null;
  pronunciation: PronunciationStyle;
  showTashkeel: boolean;
  matchNote?: string;
  /** Show one form of the word (مراتي, my wife) instead of the bare word */
  form?: OwnedForm;
  onSelect: (entry: RawEntry, form?: OwnedForm) => void;
}

export function EntryRow({
  entry,
  selected,
  bookmarked,
  playingId,
  pronunciation,
  showTashkeel,
  matchNote,
  form,
  onSelect,
}: EntryRowProps) {
  const ar = form ? (showTashkeel ? form.ar : form.arPlain) : getDisplayArabic(entry, showTashkeel);
  const pron = form ? form.ro : formatPronunciation(entry, pronunciation);
  const isPlaying = playingId === entry.i;
  const vpInfo = describeVerbPattern(entry.vp);
  // The recording is of the bare word
  const hasAudio = entry.au !== 0 && !form;

  // Load the clip once the row has been on screen for a moment, so scrolling and typing stay cheap
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rowRef.current;
    if (!el || !hasAudio || typeof IntersectionObserver === 'undefined') return;
    let timer = 0;
    const observer = new IntersectionObserver(([hit]) => {
      window.clearTimeout(timer);
      if (hit.isIntersecting) timer = window.setTimeout(() => audioManager.preload(entry), 300);
    });
    observer.observe(el);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [entry, hasAudio]);

  return (
    <div
      ref={rowRef}
      role="button"
      tabIndex={0}
      className={`entry-row${selected ? ' selected' : ''}`}
      onClick={() => onSelect(entry, form)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(entry, form);
        }
      }}
    >
      <div className="entry-row-left">
        <div className="entry-row-en">
          {form ? form.label : entry.e}
        </div>
        <div className="entry-row-sub">
          {pron ? <span className="entry-row-pron">{pron}</span> : null}
          {form?.note ? <span className="entry-row-pos">· {form.note}</span> : null}
          {vpInfo && !form ? <span className="entry-row-pos">· {vpInfo.formName}</span> : null}
          {entry.k === 's' ? <span className="entry-row-pos">· Phrase</span> : null}
          {!vpInfo && !form && entry.g && entry.g[0] ? (
            <span className="entry-row-pos">· {entry.g[0]}</span>
          ) : null}
          {matchNote ? (
            <span className="entry-row-pos" style={{ fontStyle: 'italic' }}>
              · {matchNote}
            </span>
          ) : null}
          {bookmarked ? (
            <Star size={11} fill="var(--gold)" color="var(--gold)" aria-label="Bookmarked" />
          ) : null}
        </div>
      </div>

      <div className="entry-row-right">
        <div className={`entry-row-ar${entry.k === 's' ? ' is-sentence' : ''}`}>{ar}</div>
        {hasAudio && (
          <button
            type="button"
            className={`icon-btn entry-row-play${isPlaying ? ' playing' : ''}`}
            aria-label={`Play pronunciation for ${entry.e}`}
            onClick={(e) => {
              e.stopPropagation();
              if (isPlaying) audioManager.stop();
              else void audioManager.play(entry);
            }}
          >
            <Volume2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
