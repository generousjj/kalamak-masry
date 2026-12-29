import { stopTts } from './tts';
import type { RawEntry } from './types';

export const AUDIO_CACHE_NAME = 'kalamak-audio-v1';

type PlayListener = (playingId: number | null) => void;

/** Decoded clips kept in memory (about 0.3 MB each) */
const MAX_BUFFERS = 48;
/** Give up on a tap if the device refuses to start audio, rather than playing late */
const RESUME_TIMEOUT_MS = 1500;
/** A working context's clock has moved by this long after a clip starts */
const STALL_CHECK_MS = 350;
/** Release the audio hardware after this long without playback */
const IDLE_SUSPEND_MS = 15_000;

/**
 * iOS offers a page two kinds of sound, and neither does everything:
 *  - an <audio> element is heard with the ringer off, but stops other apps' audio.
 *    WebKit never tells those apps they may resume, so music stays paused.
 *  - Web Audio mixes with other apps' audio, but is muted by the ringer switch.
 * `ignoreRinger` picks between them. Elsewhere both sound the same.
 */
class AudioManager {
  private ignoreRinger = true;
  private element: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  /** The context was interrupted (speech, a call…) and may be silent even if it says it runs */
  private stale = false;
  private source: AudioBufferSourceNode | null = null;
  private currentId: number | null = null;
  private listeners = new Set<PlayListener>();
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private slowBuffers = new WeakMap<AudioBuffer, Map<number, AudioBuffer>>();
  /** Bumped by every play/stop so a clip still loading knows it was superseded */
  private token = 0;
  private idleTimer: number | null = null;

  constructor() {
    if (typeof document === 'undefined') return;
    const leave = () => {
      this.stop();
      this.suspend();
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') leave();
    });
    window.addEventListener('pagehide', leave);
  }

  getAudioUrl(entry: RawEntry): string | null {
    if (entry.au === 0) return null;
    const id = entry.au ?? entry.i;
    return `./audio/${id}.mp3`;
  }

  subscribe(listener: PlayListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(id: number | null) {
    if (this.currentId === id) return;
    this.currentId = id;
    this.listeners.forEach((l) => l(id));
  }

  setIgnoreRinger(on: boolean): void {
    if (on === this.ignoreRinger) return;
    this.stop();
    this.suspend();
    this.element = null;
    this.ignoreRinger = on;
    this.applySession();
  }

  /** The microphone can't open while the session is pinned to playing only */
  setMicActive(active: boolean): void {
    if (active) this.stop();
    this.applySession(active);
  }

  private applySession(micActive = false) {
    // Pin the mixing kind: iOS otherwise remembers that the element was playing
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    try {
      if (session) session.type = this.ignoreRinger || micActive ? 'auto' : 'ambient';
    } catch {
      // Unsupported before Safari 17
    }
  }

  getPlayingId(): number | null {
    return this.currentId;
  }

  /** Fetch and decode a clip so a later tap plays immediately. Safe to call repeatedly. */
  preload(entry: RawEntry | null | undefined): void {
    const url = entry && this.getAudioUrl(entry);
    if (url) this.load(url).catch(() => undefined);
  }

  private load(url: string): Promise<AudioBuffer> {
    const existing = this.buffers.get(url);
    if (existing) {
      // Move to the end: the Map doubles as a least-recently-used list
      this.buffers.delete(url);
      this.buffers.set(url, existing);
      return existing;
    }
    const pending = (async () => {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const bytes = await resp.arrayBuffer();
      // An offline context can decode before the first tap, when live audio is still locked
      return new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes);
    })();
    this.buffers.set(url, pending);
    pending.catch(() => {
      // Let a failed clip be retried
      if (this.buffers.get(url) === pending) this.buffers.delete(url);
    });
    while (this.buffers.size > MAX_BUFFERS) {
      this.buffers.delete(this.buffers.keys().next().value as string);
    }
    return pending;
  }

  private atRate(buffer: AudioBuffer, rate: number): AudioBuffer {
    if (rate === 1) return buffer;
    let byRate = this.slowBuffers.get(buffer);
    if (!byRate) this.slowBuffers.set(buffer, (byRate = new Map()));
    let out = byRate.get(rate);
    if (!out) byRate.set(rate, (out = timeStretch(buffer, rate)));
    return out;
  }

  /** The current context, or a new one if it was interrupted. iOS doesn't always revive one. */
  private freshContext(): AudioContext {
    const old = this.ctx;
    if (old && !this.stale && (old.state === 'running' || old.state === 'suspended')) return old;
    if (old) {
      old.onstatechange = null;
      if (old.state !== 'closed') old.close().catch(() => undefined);
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.stale = false;
    ctx.onstatechange = () => {
      // "interrupted" is iOS-only, so it is missing from the standard types
      if (this.ctx !== ctx || (ctx.state as string) !== 'interrupted') return;
      this.stale = true;
      if (this.source) this.stop();
    };
    return ctx;
  }

  /** Stop the element and unload its clip, so it doesn't linger in Now Playing */
  private releaseElement() {
    const el = this.element;
    if (!el?.hasAttribute('src')) return;
    el.onended = el.onerror = null;
    el.pause();
    el.removeAttribute('src');
    el.load();
  }

  private async playElement(entry: RawEntry, url: string, rate: number, token: number) {
    const el = (this.element ??= new Audio());
    const finish = () => {
      if (token !== this.token) return;
      this.releaseElement();
      this.emit(null);
    };
    this.emit(entry.i);
    try {
      el.src = url;
      el.defaultPlaybackRate = el.playbackRate = rate;
      el.preservesPitch = true;
      el.onended = el.onerror = finish;
      await el.play();
      return token === this.token;
    } catch {
      finish();
      return false;
    }
  }

  private stopSource() {
    this.releaseElement();
    const src = this.source;
    this.source = null;
    if (!src) return;
    src.onended = null;
    try {
      src.stop();
    } catch {
      // already stopped
    }
    src.disconnect();
  }

  private clearIdleTimer() {
    if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
    this.idleTimer = null;
  }

  private suspend() {
    this.clearIdleTimer();
    if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => undefined);
  }

  private scheduleIdleSuspend() {
    this.clearIdleTimer();
    this.idleTimer = window.setTimeout(() => this.suspend(), IDLE_SUSPEND_MS);
  }

  stop() {
    this.token += 1;
    this.stopSource();
    if (stopTts()) this.stale = true;
    if (this.ctx) this.scheduleIdleSuspend();
    this.emit(null);
  }

  async play(entry: RawEntry, rate = 1, isRetry = false): Promise<boolean> {
    const url = this.getAudioUrl(entry);
    if (!url || document.visibilityState === 'hidden') return false;

    const token = ++this.token;
    this.stopSource();
    if (stopTts()) this.stale = true;
    this.clearIdleTimer();
    if (this.ignoreRinger) return this.playElement(entry, url, rate, token);

    try {
      // Must happen before any await: iOS only unlocks audio inside the tap itself
      const ctx = this.freshContext();
      const resumed = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
      resumed.catch(() => undefined);
      this.emit(entry.i);

      const buffer = await this.load(url);
      await Promise.race([
        resumed,
        new Promise((resolve) => window.setTimeout(resolve, RESUME_TIMEOUT_MS)),
      ]);
      if (token !== this.token) return false;
      if (ctx.state !== 'running') {
        this.stale = true;
        throw new Error('Audio is locked');
      }

      const src = ctx.createBufferSource();
      src.buffer = this.atRate(buffer, rate);
      src.connect(ctx.destination);
      src.onended = () => {
        if (this.source !== src) return;
        this.source = null;
        this.scheduleIdleSuspend();
        this.emit(null);
      };
      this.source = src;
      const startedAt = ctx.currentTime;
      src.start();
      window.setTimeout(() => {
        // iOS can report "running" while producing nothing: rebuild and try once more
        if (this.source !== src || ctx.currentTime > startedAt) return;
        this.stale = true;
        if (!isRetry) void this.play(entry, rate, true);
        else this.stop();
      }, STALL_CHECK_MS);
      return true;
    } catch {
      if (token === this.token) {
        this.scheduleIdleSuspend();
        this.emit(null);
      }
      return false;
    }
  }
}

/**
 * Change speed without changing pitch (Web Audio's own playbackRate shifts both).
 * WSOLA: overlap-add short windows, nudging each to best line up with the last.
 */
function timeStretch(input: AudioBuffer, rate: number): AudioBuffer {
  const sr = input.sampleRate;
  const hop = Math.round(sr * 0.015);
  const win = hop * 2;
  const seek = Math.round(sr * 0.008);
  const outLen = Math.ceil(input.length / rate);
  const out = new AudioBuffer({
    length: outLen,
    numberOfChannels: input.numberOfChannels,
    sampleRate: sr,
  });
  const guide = input.getChannelData(0);

  // Choose where each window is read from, once, so channels stay in phase
  const starts: number[] = [];
  let prev = 0;
  for (let o = 0; o < outLen; o += hop) {
    const ideal = Math.round(o * rate);
    let best = ideal;
    if (starts.length > 0) {
      const target = prev + hop;
      let bestScore = -Infinity;
      for (let d = -seek; d <= seek; d += 2) {
        const at = ideal + d;
        if (at < 0) continue;
        let dot = 0;
        let energy = 1e-9;
        for (let n = 0; n < hop; n += 4) {
          const x = guide[at + n] ?? 0;
          dot += x * (guide[target + n] ?? 0);
          energy += x * x;
        }
        const score = dot / Math.sqrt(energy);
        if (score > bestScore) {
          bestScore = score;
          best = at;
        }
      }
    }
    starts.push(best);
    prev = best;
  }

  for (let c = 0; c < input.numberOfChannels; c++) {
    const src = input.getChannelData(c);
    const dst = out.getChannelData(c);
    starts.forEach((from, k) => {
      const o = k * hop;
      for (let n = 0; n < win && o + n < outLen; n++) {
        // Hann windows at 50% overlap sum to 1; the first window has no fade-in
        const w = k === 0 && n < hop ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / win);
        dst[o + n] += (src[from + n] ?? 0) * w;
      }
    });
  }
  return out;
}

export const audioManager = new AudioManager();

export async function getCachedAudioCount(): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    return keys.length;
  } catch {
    return 0;
  }
}

export async function clearAudioCache(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    await caches.delete(AUDIO_CACHE_NAME);
  } catch {
    // ignore
  }
}

export async function downloadAllAudio(
  entries: RawEntry[],
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<{ done: number; total: number; aborted: boolean }> {
  if (typeof caches === 'undefined') {
    return { done: 0, total: 0, aborted: true };
  }

  const uniqueUrls = new Set<string>();
  for (const e of entries) {
    const u = audioManager.getAudioUrl(e);
    if (u) uniqueUrls.add(u);
  }
  const urls = Array.from(uniqueUrls);
  const total = urls.length;
  const cache = await caches.open(AUDIO_CACHE_NAME);

  let done = 0;
  let nextIdx = 0;
  const CONCURRENCY = 8;

  const worker = async () => {
    while (nextIdx < total) {
      if (signal?.aborted) return;
      const url = urls[nextIdx++];
      try {
        const existing = await cache.match(url);
        if (!existing) {
          const resp = await fetch(url, { signal });
          if (resp.ok) {
            await cache.put(url, resp);
          }
        }
      } catch {
        // Ignore transient single-clip errors so rest of pack downloads cleanly
      } finally {
        done += 1;
        if (done % 10 === 0 || done === total) {
          onProgress(done, total);
        }
      }
    }
  };

  onProgress(0, total);
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  return { done, total, aborted: Boolean(signal?.aborted) };
}
