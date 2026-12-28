import type { SrsCard } from './types';

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

export function createNewCard(entryId: number): SrsCard {
  return {
    entryId,
    reps: 0,
    interval: 0,
    ease: 2.5,
    lapses: 0,
    due: 0,
    lastReview: 0,
  };
}

export function reviewCard(prev: SrsCard | undefined, entryId: number, grade: ReviewGrade, now = Date.now()): SrsCard {
  const card: SrsCard = prev ? { ...prev } : createNewCard(entryId);
  card.lastReview = now;

  if (grade === 'again') {
    card.reps = 0;
    card.lapses += 1;
    card.interval = 0;
    card.ease = Math.max(1.3, card.ease - 0.2);
    card.due = now + 1 * MIN;
    return card;
  }

  if (card.reps === 0) {
    if (grade === 'hard') {
      card.interval = 0.007; // ~10 min
      card.ease = Math.max(1.3, card.ease - 0.15);
      card.due = now + 10 * MIN;
      card.reps = 1;
    } else if (grade === 'good') {
      card.interval = 1;
      card.due = now + 1 * DAY;
      card.reps = 1;
    } else {
      card.interval = 4;
      card.ease = Math.min(3.2, card.ease + 0.15);
      card.due = now + 4 * DAY;
      card.reps = 1;
    }
    return card;
  }

  if (card.reps === 1) {
    if (grade === 'hard') {
      card.interval = Math.max(1, Math.round(card.interval * 1.2));
      card.ease = Math.max(1.3, card.ease - 0.15);
    } else if (grade === 'good') {
      card.interval = 6;
    } else {
      card.interval = 10;
      card.ease = Math.min(3.2, card.ease + 0.15);
    }
    card.reps = 2;
    card.due = now + card.interval * DAY;
    return card;
  }

  if (grade === 'hard') {
    card.interval = Math.max(1, Math.round(card.interval * 1.2));
    card.ease = Math.max(1.3, card.ease - 0.15);
  } else if (grade === 'good') {
    card.interval = Math.max(1, Math.round(card.interval * card.ease));
  } else {
    card.interval = Math.max(2, Math.round(card.interval * card.ease * 1.3));
    card.ease = Math.min(3.2, card.ease + 0.15);
  }

  card.reps += 1;
  card.due = now + card.interval * DAY;
  return card;
}

export function previewInterval(prev: SrsCard | undefined, entryId: number, grade: ReviewGrade): string {
  const now = 1_000_000;
  const next = reviewCard(prev, entryId, grade, now);
  const diffMs = next.due - now;
  const mins = Math.round(diffMs / MIN);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const days = Math.round(diffMs / DAY);
  if (days < 30) return `${days}d`;
  if (days < 365) return `${(days / 30).toFixed(1).replace(/\.0$/, '')}mo`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, '')}y`;
}

export function isCardDue(card: SrsCard | undefined, now = Date.now()): boolean {
  if (!card) return false;
  return card.due <= now;
}
