import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FolderPlus,
  GraduationCap,
  Shuffle,
  Star,
  Undo2,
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
import { isTtsSupported, speakArabicPreview } from '../lib/tts';
import type { PronunciationStyle, RawEntry, SrsCard } from '../lib/types';
import { generateNounVariations } from '../lib/variations';
import { generateVerbConjugation, type VerbTenseId } from '../lib/verbConjugation';
import { describeVerbPattern, formatGrammarTag } from '../lib/verbInfo';

import { EntryRow } from './EntryRow';

interface EntryDetailProps {
  entry: RawEntry;
  index: DictionaryIndex;
  bookmarked: boolean;
  srsCard?: SrsCard;
  playingId: number | null;
  pronunciation: PronunciationStyle;
  showTashkeel: boolean;
  isOverlay?: boolean;
  canGoBack?: boolean;
  isRandom?: boolean;
  canRandomBack?: boolean;
  onBack?: () => void;
  onClose?: () => void;
  onRandom?: () => void;
  onRandomBack?: () => void;
  onToggleBookmark: (id: number) => void;
  onChangePronunciation: (style: PronunciationStyle) => void;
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
  canGoBack,
  isRandom,
  canRandomBack,
  onBack,
  onClose,
  onRandom,
  onRandomBack,
  onToggleBookmark,
  onChangePronunciation,
  onOpenAddToList,
  onOpenTopic,
  onSelectEntry,
  onTapWord,
  onStudyEntry,
  onToast,
}: EntryDetailProps) {
  const [localTashkeel, setLocalTashkeel] = useState(showTashkeel);
  const [copied, setCopied] = useState(false);
  const [variationsOpen, setVariationsOpen] = useState(false);
  const [conjOpen, setConjOpen] = useState(false);
  const [conjTense, setConjTense] = useState<VerbTenseId>('present');

  useEffect(() => {
    setLocalTashkeel(showTashkeel);
    setVariationsOpen(false);
    setConjOpen(false);
    setConjTense('present');
  }, [entry.i, showTashkeel]);

  const variations = useMemo(
    () => generateNounVariations(entry, pronunciation),
    [entry, pronunciation]
  );

  const conjugation = useMemo(
    () => generateVerbConjugation(entry, pronunciation),
    [entry, pronunciation]
  );

  const ttsAvailable = useMemo(() => isTtsSupported(), []);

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

  const similar = useMemo(() => index.sameMeaning(entry), [index, entry]);

  // Have the clips ready before they are tapped
  useEffect(() => {
    audioManager.preload(entry);
    (entry.ex || []).slice(0, 6).forEach((id) => audioManager.preload(index.getById(id)));
  }, [entry, index]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(arDisplay);
      setCopied(true);
      onToast('Copied Arabic');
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
    <div className={isOverlay ? 'detail-overlay' : 'view'}>
      <div className="detail-topbar">
        <div className="detail-topbar-left">
          {(isOverlay || canGoBack) && (onBack || onClose) ? (
            <button
              type="button"
              id="detail-back-btn"
              className="icon-btn"
              style={{ flexShrink: 0 }}
              onClick={onBack || onClose}
              aria-label={isRandom ? 'Back to start' : 'Back'}
              title={isRandom ? 'Back to before random (Alt+←)' : 'Back (Alt+←)'}
            >
              <ArrowLeft size={20} />
            </button>
          ) : null}
          {topic ? (
            <button
              type="button"
              className="detail-breadcrumb"
              onClick={() => onOpenTopic(topic.id)}
              title={topic.name}
            >
              <span className="tabular" style={{ flexShrink: 0 }}>{topic.code}</span>
              <ChevronRight size={12} style={{ opacity: 0.6, flexShrink: 0 }} />
              <span className="detail-breadcrumb-name">{topic.name}</span>
            </button>
          ) : null}
        </div>

        <div className="detail-toolbar">
          {!isRandom && onRandom ? (
            <button
              type="button"
              id="detail-random-btn"
              className="icon-btn"
              onClick={onRandom}
              aria-label="Random word"
              title="Random word (R)"
            >
              <Shuffle size={16} />
            </button>
          ) : null}
          <button
            type="button"
            className={`tashkeel-toggle${localTashkeel ? ' on' : ''}`}
            onClick={() => setLocalTashkeel((v) => !v)}
            title="Toggle Arabic vowel marks (tashkeel)"
          >
            {localTashkeel ? 'Vowels' : 'Plain'}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => void handleCopy()}
            aria-label="Copy Arabic"
            title="Copy Arabic"
          >
            {copied ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onOpenAddToList(entry)}
            aria-label="Add to list"
            title="Add to list"
          >
            <FolderPlus size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onStudyEntry(entry)}
            aria-label="Study as flashcard"
            title={srsCard ? 'Review card' : 'Study as flashcard'}
          >
            <GraduationCap size={17} />
          </button>
          {!isRandom && (
            <button
              type="button"
              className={`icon-btn${bookmarked ? ' starred' : ''}`}
              onClick={() => onToggleBookmark(entry.i)}
              aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark entry'}
              title={bookmarked ? 'Bookmarked' : 'Bookmark'}
            >
              <Star size={17} fill={bookmarked ? 'var(--gold)' : 'none'} />
            </button>
          )}
          {!isOverlay && onClose ? (
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={17} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="detail-body">
        {isRandom && onRandom && (
          <div className="random-deck-bar" id="random-deck-bar" role="group" aria-label="Random word controls">
            <div className="random-action">
              <button
                type="button"
                id="random-prev-btn"
                className="random-circle"
                disabled={!canRandomBack}
                onClick={onRandomBack}
                aria-label="Previous random word"
                title="Previous random word"
              >
                <Undo2 size={18} />
              </button>
              <span className="random-action-label">Last</span>
            </div>

            <div className="random-action">
              <button
                type="button"
                id="detail-random-btn"
                className="random-circle primary"
                onClick={onRandom}
                aria-label="Next random word"
                title="Next random word (R)"
              >
                <Shuffle size={22} strokeWidth={2.2} />
              </button>
              <span className="random-action-label">Next</span>
            </div>

            <div className="random-action">
              <button
                type="button"
                id="random-save-btn"
                className={`random-circle${bookmarked ? ' starred' : ''}`}
                onClick={() => onToggleBookmark(entry.i)}
                aria-label={bookmarked ? 'Remove bookmark' : 'Save word'}
                title={bookmarked ? 'Saved' : 'Save word'}
              >
                <Star size={18} fill={bookmarked ? 'var(--gold)' : 'none'} />
              </button>
              <span className="random-action-label">{bookmarked ? 'Saved' : 'Save'}</span>
            </div>
          </div>
        )}

        <div className="detail-headword-row">
          {hasAudio ? (
            <div className="detail-audio-controls">
              <button
                type="button"
                id="detail-play-audio"
                className={`play-circle${isPlaying ? ' playing' : ''}`}
                aria-label="Listen"
                title="Listen (A)"
                onClick={() => void audioManager.play(entry, 1)}
              >
                <Volume2 size={19} />
              </button>
              <button
                type="button"
                className="slow-link"
                onClick={() => void audioManager.play(entry, 0.72)}
                title="Play at 0.72× speed"
              >
                0.7×
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
              <div
                style={{
                  fontSize: 10.5,
                  color: 'var(--ink-muted)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '3px 7px',
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                  textAlign: 'center',
                }}
                title="Curated Masry entry added without a native recording"
              >
                No audio · Curated
              </div>
              {ttsAvailable && (
                <button
                  type="button"
                  id="detail-tts-btn"
                  className="btn"
                  style={{ height: 40, fontSize: 13, padding: '0 14px' }}
                  title="Synthetic device speech preview (not a native recording)"
                  onClick={() => {
                    audioManager.stop();
                    const ok = speakArabicPreview(entry.a, 0.9);
                    if (!ok) onToast('Speech preview unavailable on this device');
                  }}
                >
                  <Volume2 size={15} />
                  TTS
                </button>
              )}
            </div>
          )}

          <div className={`detail-arabic selectable${entry.k === 's' ? ' is-sentence' : ''}`}>
            {entry.k === 's' || arDisplay.includes(' ')
              ? renderTappableArabic(arDisplay)
              : arDisplay}
          </div>
        </div>

        <div className="detail-pron-line">
          {pronDisplay ? (
            <>
              <span className="detail-pron selectable">{pronDisplay}</span>
              <span className="pron-switcher" role="group" aria-label="Pronunciation style">
                {([
                  ['franco', 'Franco'],
                  ['simple', 'Simple'],
                  ['linguistic', 'ECAV'],
                ] as [PronunciationStyle, string][]).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`pron-sw-btn${pronunciation === val ? ' active' : ''}`}
                    onClick={() => onChangePronunciation(val)}
                  >
                    {label}
                  </button>
                ))}
              </span>
            </>
          ) : (
            <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              No romanization in source deck
            </span>
          )}
        </div>

        <div className="detail-en-block">
          <div className="detail-en selectable">
            {entry.e}
          </div>
          {entry.x && entry.x.length > 0 && (
            <div className="selectable" style={{ fontSize: 15, color: 'var(--ink-secondary)', marginTop: 4 }}>
              Also: {entry.x.join(', ')}
            </div>
          )}
          {(vpInfo || entry.k === 's' || (entry.g && entry.g.length > 0)) && (
            <div className="detail-pos-inline">
              {vpInfo && <span>{vpInfo.shortLabel}</span>}
              {entry.k === 's' && <span>Phrase / Sentence</span>}
              {entry.g?.map((g) => (
                <span key={g}>{formatGrammarTag(g)}</span>
              ))}
            </div>
          )}
          {(entry.k === 's' || arDisplay.includes(' ')) && (
            <div className="tap-hint">Tap any Arabic word above to look up its stem and affixes.</div>
          )}
        </div>

        {pluralDisplay && (
          <div className="detail-section">
            <div className="detail-label">Plural / Alternate</div>
            <div className="detail-kv-row">
              <span style={{ fontSize: 15, color: 'var(--ink-secondary)' }} className="selectable">
                {entry.plr ? formatRawRomanization(entry.plr, pronunciation) : '—'}
              </span>
              <span className="detail-kv-ar selectable">{pluralDisplay}</span>
            </div>
          </div>
        )}

        {vpInfo && (
          <div className="detail-section">
            <div className="detail-label">Verb Pattern</div>
            <div className="detail-note" style={{ color: 'var(--ink)', fontWeight: 500, marginTop: 0 }}>
              {vpInfo.shortLabel}
              <span style={{ color: 'var(--ink-muted)', fontWeight: 400 }}> · {vpInfo.code}</span>
            </div>
            <div className="detail-note">{vpInfo.explanation}</div>
          </div>
        )}

        {conjugation && (
          <div className="detail-section">
            <button
              type="button"
              id="conjugation-toggle-btn"
              className="variations-toggle"
              aria-expanded={conjOpen}
              onClick={() => setConjOpen((v) => !v)}
            >
              <span className="detail-label" style={{ marginBottom: 0 }}>
                Conjugation
              </span>
              <span className="variations-meta tabular">
                {conjugation.totalForms} forms
                {conjOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </span>
            </button>

            {conjOpen && (
              <div className="variations-body" id="conjugation-panel">
                <div
                  className="underline-tabs"
                  role="tablist"
                  aria-label="Verb tenses"
                  style={{ margin: '2px -2px 8px', gap: 14, overflowX: 'auto' }}
                >
                  {conjugation.tenses.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={conjTense === t.id}
                      className={`u-tab${conjTense === t.id ? ' active' : ''}`}
                      style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                      onClick={() => setConjTense(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {(() => {
                  const active = conjugation.tenses.find((t) => t.id === conjTense) || conjugation.tenses[0];
                  return (
                    <>
                      <div className="variations-subhead" style={{ textTransform: 'none', letterSpacing: 0 }}>
                        {active.note}
                      </div>
                      {active.rows.map((row) => {
                        const text = localTashkeel ? row.ar : row.arPlain;
                        return (
                          <button
                            key={row.pronoun}
                            type="button"
                            className="var-row"
                            onClick={() => {
                              void navigator.clipboard
                                ?.writeText(text)
                                .then(() => onToast(`Copied ${text}`))
                                .catch(() => {});
                            }}
                            title="Tap to copy Arabic"
                          >
                            <span className="var-row-left">
                              <span className="var-label">{row.pronoun}</span>
                              <span className="var-ro">{row.ro}</span>
                            </span>
                            <span className="var-ar">{text}</span>
                          </button>
                        );
                      })}
                    </>
                  );
                })()}

                <div className="tap-hint">
                  Cairene Egyptian ({conjugation.patternLabel}) · tap any row to copy · rare irregulars may differ.
                </div>
              </div>
            )}
          </div>
        )}

        {variations && (
          <div className="detail-section">
            <button
              type="button"
              id="variations-toggle-btn"
              className="variations-toggle"
              aria-expanded={variationsOpen}
              onClick={() => setVariationsOpen((v) => !v)}
            >
              <span className="detail-label" style={{ marginBottom: 0 }}>
                Variations
              </span>
              <span className="variations-meta tabular">
                {variations.totalCount} forms
                {variationsOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </span>
            </button>

            {variationsOpen && (
              <div className="variations-body" id="variations-panel">
                <div className="variations-subhead">Possessives</div>
                {variations.possessives.map((item) => {
                  const text = localTashkeel ? item.ar : item.arPlain;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className="var-row"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(text)
                          .then(() => onToast(`Copied ${text}`))
                          .catch(() => {});
                      }}
                      title="Tap to copy Arabic"
                    >
                      <span className="var-row-left">
                        <span className="var-label">{item.label}</span>
                        <span className="var-ro">{item.ro}</span>
                      </span>
                      <span className="var-ar">{text}</span>
                    </button>
                  );
                })}

                {variations.numbers.length > 0 && (
                  <>
                    <div className="variations-subhead">Dual &amp; Plural</div>
                    {variations.numbers.map((item) => {
                      const text = localTashkeel ? item.ar : item.arPlain;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          className="var-row"
                          onClick={() => {
                            void navigator.clipboard
                              ?.writeText(text)
                              .then(() => onToast(`Copied ${text}`))
                              .catch(() => {});
                          }}
                          title="Tap to copy Arabic"
                        >
                          <span className="var-row-left">
                            <span className="var-label">
                              {item.label}
                              {item.isDeckPlural ? ' · dictionary' : ''}
                            </span>
                            <span className="var-ro">{item.ro}</span>
                          </span>
                          <span className="var-ar">{text}</span>
                        </button>
                      );
                    })}
                  </>
                )}

                <div className="tap-hint">
                  Cairene Egyptian patterns · tap any row to copy · rare irregulars may differ.
                </div>
              </div>
            )}
          </div>
        )}

        {similar.length > 0 && (
          <div className="detail-section" id="same-meaning">
            <div className="detail-label">Other Words for This</div>
            <div className="entry-list detail-entry-list">
              {similar.map((other) => (
                <EntryRow
                  key={other.i}
                  entry={other}
                  playingId={playingId}
                  pronunciation={pronunciation}
                  showTashkeel={localTashkeel}
                  onSelect={onSelectEntry}
                />
              ))}
            </div>
          </div>
        )}

        {examples.length > 0 && (
          <div className="detail-section">
            <div className="detail-label">Examples ({examples.length})</div>
            {examples.map((ex) => {
              const exAr = getDisplayArabic(ex, localTashkeel);
              const exPron = formatPronunciation(ex, pronunciation);
              const exPlaying = playingId === ex.i;
              return (
                <div key={ex.i} className="example-row">
                  <div className="example-row-top">
                    {ex.au !== 0 && (
                      <button
                        type="button"
                        className={`icon-btn${exPlaying ? ' playing' : ''}`}
                        style={{ width: 40, height: 40, margin: '-2px -4px 0 -8px' }}
                        aria-label={`Play example ${ex.e}`}
                        onClick={() => void audioManager.play(ex)}
                      >
                        <Volume2 size={15} />
                      </button>
                    )}
                    <div className="example-ar selectable">{renderTappableArabic(exAr)}</div>
                  </div>
                  {exPron && <div className="example-pron selectable">{exPron}</div>}
                  <div className="example-en selectable">
                    <span>{ex.e}</span>
                    <button
                      type="button"
                      className="text-link"
                      style={{ flexShrink: 0, padding: '10px 12px', margin: '-10px -12px' }}
                      onClick={() => onSelectEntry(ex)}
                    >
                      Open
                    </button>
                  </div>
                </div>
              );
            })}
            <div className="tap-hint">Tap any word inside an example to inspect its root & affixes.</div>
          </div>
        )}

        {srsCard && (
          <div className="detail-section">
            <div className="detail-label">Study Progress</div>
            <div className="detail-note" style={{ marginTop: 0 }}>
              {srsCard.reps} {srsCard.reps === 1 ? 'review' : 'reviews'}
              {srsCard.interval >= 1 ? ` · next interval ${Math.round(srsCard.interval)}d` : ''}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
