import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  FolderPlus,
  Gauge,
  GraduationCap,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import {
  cleanToken,
  formatPronunciation,
  formatRawRomanization,
  getDisplayArabic,
  getDisplayPlural,
  tokenizeArabicSentence,
} from '../lib/arabic';
import { audioManager } from '../lib/audio';
import type { DictionaryIndex } from '../lib/search';
import type { PronunciationStyle, RawEntry, SrsCard } from '../lib/types';
import { describeVerbPattern, formatGrammarTag } from '../lib/verbInfo';

interface EntryDetailProps {
  entry: RawEntry;
  index: DictionaryIndex;
  bookmarked: boolean;
  srsCard?: SrsCard;
  playingId: number | null;
  pronunciation: PronunciationStyle;
  showTashkeel: boolean;
  isOverlay?: boolean;
  onClose?: () => void;
  onToggleBookmark: (id: number) => void;
  onOpenAddToList: (entry: RawEntry) => void;
  onOpenTopic: (topicId: number) => void;
  onSelectEntry: (entry: RawEntry) => void;
  onTapWord: (token: string) => void;
  onStudyEntry: (entry: RawEntry) => void;
  onToast: (msg: string) => void;
}

export function EntryDetail({
  entry,
  index,
  bookmarked,
  srsCard,
  playingId,
  pronunciation,
  showTashkeel,
  isOverlay,
  onClose,
  onToggleBookmark,
  onOpenAddToList,
  onOpenTopic,
  onSelectEntry,
  onTapWord,
  onStudyEntry,
  onToast,
}: EntryDetailProps) {
  const [localTashkeel, setLocalTashkeel] = useState(showTashkeel);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLocalTashkeel(showTashkeel);
  }, [entry.i, showTashkeel]);

  const arDisplay = getDisplayArabic(entry, localTashkeel);
  const pluralDisplay = getDisplayPlural(entry, localTashkeel);
  const pronDisplay = formatPronunciation(entry, pronunciation);
  const topic = index.getTopic(entry.t);
  const vpInfo = describeVerbPattern(entry.vp);
  const isPlaying = playingId === entry.i;
  const hasAudio = entry.au !== 0;

  const examples: RawEntry[] = (entry.ex || [])
    .map((id) => index.getById(id))
    .filter((e): e is RawEntry => Boolean(e));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(arDisplay);
      setCopied(true);
      onToast('Copied Arabic text');
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      onToast('Could not copy');
    }
  };

  const renderTappableArabic = (text: string) => {
    const tokens = tokenizeArabicSentence(text);
    return tokens.map((tok, idx) => {
      const cleaned = cleanToken(tok);
      return (
        <span key={`${tok}-${idx}`}>
          {cleaned ? (
            <span
              className="tap-word"
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onTapWord(cleaned);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTapWord(cleaned);
                }
              }}
            >
              {tok}
            </span>
          ) : (
            tok
          )}
          {idx < tokens.length - 1 ? ' ' : ''}
        </span>
      );
    });
  };

  return (
    <div className={isOverlay ? 'detail-overlay' : 'view'} style={{ background: 'var(--bg-elevated)' }}>
      <div className="detail-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isOverlay && onClose ? (
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Back">
              <ArrowLeft size={21} />
            </button>
          ) : null}
          {topic ? (
            <button
              type="button"
              className="info-pill topic"
              onClick={() => onOpenTopic(topic.id)}
            >
              {topic.code} · {topic.name}
            </button>
          ) : null}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            className="chip"
            style={{
              height: 30,
              fontSize: 11.5,
              fontWeight: 600,
              background: localTashkeel ? 'var(--accent-soft)' : 'var(--bg-subtle)',
              color: localTashkeel ? 'var(--accent)' : 'var(--ink-secondary)',
              borderColor: 'transparent',
            }}
            onClick={() => setLocalTashkeel((v) => !v)}
            title="Toggle vowel marks (tashkeel)"
          >
            Vowels {localTashkeel ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`icon-btn${bookmarked ? ' starred' : ''}`}
            onClick={() => onToggleBookmark(entry.i)}
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark entry'}
            title={bookmarked ? 'Bookmarked' : 'Bookmark'}
          >
            <Star size={19} fill={bookmarked ? 'var(--gold)' : 'none'} />
          </button>
          {!isOverlay && onClose ? (
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close detail">
              <X size={19} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="detail-body">
        <div className="detail-headword-block">
          <div className={`detail-arabic selectable${entry.k === 's' ? ' is-sentence' : ''}`}>
            {entry.k === 's' || arDisplay.includes(' ')
              ? renderTappableArabic(arDisplay)
              : arDisplay}
          </div>

          {pluralDisplay ? (
            <div className="detail-plural-line">
              {entry.plr ? (
                <span>{formatRawRomanization(entry.plr, pronunciation)}</span>
              ) : null}
              <span className="ar">{pluralDisplay}</span>
              <span className="mini-tag">Plural / Alt</span>
            </div>
          ) : null}

          {pronDisplay ? (
            <div className="detail-pron-row">
              <span className="detail-pron selectable">{pronDisplay}</span>
            </div>
          ) : (
            <div className="detail-pron-row">
              <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                Audio available — no romanization in source deck
              </span>
            </div>
          )}

          <div className="detail-en selectable">
            {entry.e}
            {entry.sn ? (
              <span style={{ color: 'var(--ink-muted)', fontSize: 16, fontWeight: 500 }}>
                {' '}
                (sense {entry.sn})
              </span>
            ) : null}
          </div>

          <div className="detail-actions">
            {hasAudio && (
              <>
                <button
                  type="button"
                  id="detail-play-audio"
                  className="action-btn primary"
                  onClick={() => void audioManager.play(entry, 1)}
                >
                  <Volume2 size={17} />
                  {isPlaying ? 'Playing…' : 'Listen'}
                </button>
                <button
                  type="button"
                  className="action-btn"
                  onClick={() => void audioManager.play(entry, 0.72)}
                  title="Play slowly at 0.72× speed"
                >
                  <Gauge size={16} />
                  Slow
                </button>
              </>
            )}
            <button
              type="button"
              className={`action-btn${bookmarked ? ' gold' : ''}`}
              onClick={() => onToggleBookmark(entry.i)}
            >
              <Star size={16} fill={bookmarked ? 'var(--gold)' : 'none'} />
              {bookmarked ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              className="action-btn"
              onClick={() => onOpenAddToList(entry)}
            >
              <FolderPlus size={16} />
              List
            </button>
            <button
              type="button"
              className="action-btn"
              onClick={() => void handleCopy()}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              className="action-btn"
              onClick={() => onStudyEntry(entry)}
            >
              <GraduationCap size={16} />
              {srsCard ? 'Review' : 'Study'}
            </button>
          </div>
          {(entry.k === 's' || arDisplay.includes(' ')) && (
            <div className="tap-hint">Tip: tap any Arabic word above for an instant popup lookup.</div>
          )}
        </div>

        {(vpInfo || (entry.g && entry.g.length > 0) || entry.k === 's' || srsCard) && (
          <div className="detail-section">
            <div className="section-label">Grammar & Study</div>
            <div className="info-pills">
              {vpInfo && <span className="info-pill verb">{vpInfo.shortLabel}</span>}
              {entry.k === 's' && <span className="info-pill">Phrase / Sentence</span>}
              {entry.g?.map((g) => (
                <span key={g} className="info-pill">
                  {formatGrammarTag(g)}
                </span>
              ))}
              {srsCard && (
                <span className="info-pill">
                  SRS · {srsCard.reps} {srsCard.reps === 1 ? 'review' : 'reviews'}
                  {srsCard.interval >= 1 ? ` · ${Math.round(srsCard.interval)}d interval` : ''}
                </span>
              )}
            </div>
            {vpInfo && <div className="pattern-note">{vpInfo.explanation}</div>}
          </div>
        )}

        {entry.r && (
          <div className="detail-section">
            <div className="section-label">Transliteration Styles</div>
            <div className="pron-compare">
              <div className={`pron-box${pronunciation === 'franco' ? ' active' : ''}`}>
                <div className="pron-box-label">Franco / Arabizi</div>
                <div className="pron-box-val selectable">{entry.f || entry.r}</div>
              </div>
              <div className={`pron-box${pronunciation === 'simple' ? ' active' : ''}`}>
                <div className="pron-box-label">Simple</div>
                <div className="pron-box-val selectable">{entry.m || entry.f || entry.r}</div>
              </div>
              <div className={`pron-box${pronunciation === 'linguistic' ? ' active' : ''}`}>
                <div className="pron-box-label">Linguistic (ECAV)</div>
                <div className="pron-box-val selectable">{entry.r}</div>
              </div>
            </div>
          </div>
        )}

        {examples.length > 0 && (
          <div className="detail-section">
            <div className="section-label">
              In Context ({examples.length})
            </div>
            {examples.map((ex) => {
              const exAr = getDisplayArabic(ex, localTashkeel);
              const exPron = formatPronunciation(ex, pronunciation);
              const exPlaying = playingId === ex.i;
              return (
                <div key={ex.i} className="example-card">
                  <div className="example-card-top">
                    <div className="example-ar selectable">{renderTappableArabic(exAr)}</div>
                    {ex.au !== 0 && (
                      <button
                        type="button"
                        className={`icon-btn${exPlaying ? ' playing' : ''}`}
                        aria-label={`Play example sentence ${ex.e}`}
                        onClick={() => void audioManager.play(ex)}
                      >
                        <Volume2 size={18} />
                      </button>
                    )}
                  </div>
                  {exPron && <div className="example-pron selectable">{exPron}</div>}
                  <div className="example-en selectable">{ex.e}</div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="section-action"
                      onClick={() => onSelectEntry(ex)}
                    >
                      Open sentence →
                    </button>
                  </div>
                </div>
              );
            })}
            <div className="tap-hint">Tap any word inside an example to look it up immediately.</div>
          </div>
        )}
      </div>
    </div>
  );
}
