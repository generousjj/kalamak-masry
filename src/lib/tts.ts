/**
 * Optional browser Speech Synthesis (TTS) preview strictly for curated entries
 * that have no native MP3 recording (`au === 0`).
 * Never replaces native recordings and prefers an Egyptian (`ar-EG`) voice
 * when available on the user's device.
 *
 * On iOS this runs in a system speech engine that follows the ringer switch; a page
 * cannot override that.
 */

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickArabicVoice(): SpeechSynthesisVoice | null {
  if (!isTtsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const eg = voices.find((v) => v.lang.toLowerCase().startsWith('ar-eg'));
  if (eg) return eg;
  const ar = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
  return ar || null;
}

/** Set once speech has run, until a clip player has recovered from it */
let used = false;

/** Stop speech. Returns true if speech has run since the last call. */
export function stopTts(): boolean {
  if (!used) return false;
  used = false;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
  return true;
}

export function speakArabicPreview(text: string, rate = 0.92): boolean {
  if (!isTtsSupported()) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickArabicVoice();
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = 'ar-EG';
    }
    utter.rate = rate;
    used = true;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
