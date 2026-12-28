import type { RawEntry } from './types';

export const AUDIO_CACHE_NAME = 'kalamak-audio-v1';

type PlayListener = (playingId: number | null) => void;

class AudioManager {
  private audio: HTMLAudioElement | null = null;
  private currentId: number | null = null;
  private loadedUrl: string | null = null;
  private listeners = new Set<PlayListener>();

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
    this.currentId = id;
    this.listeners.forEach((l) => l(id));
  }

  getPlayingId(): number | null {
    return this.currentId;
  }

  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
    this.emit(null);
  }

  async play(entry: RawEntry, rate = 1): Promise<boolean> {
    const url = this.getAudioUrl(entry);
    if (!url) return false;

    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'auto';
      this.audio.addEventListener('ended', () => this.emit(null));
      this.audio.addEventListener('error', () => this.emit(null));
    }

    try {
      this.audio.pause();
      if (this.loadedUrl !== url) {
        this.audio.src = url;
        this.loadedUrl = url;
      } else {
        this.audio.currentTime = 0;
      }
      this.audio.playbackRate = rate;
      // Preserve natural pitch on slow playback where supported
      const a = this.audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      if (typeof a.preservesPitch === 'boolean') a.preservesPitch = true;
      if (typeof a.webkitPreservesPitch === 'boolean') a.webkitPreservesPitch = true;

      this.emit(entry.i);
      await this.audio.play();
      return true;
    } catch {
      this.emit(null);
      return false;
    }
  }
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
