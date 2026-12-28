/**
 * Optional browser Speech Synthesis (TTS) preview strictly for curated entries
 * that have no native MP3 recording (`au === 0`).
 * Never replaces native recordings and prefers an Egyptian (`ar-EG`) voice
 * when available on the user's device.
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

export function stopTts(): void {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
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
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
