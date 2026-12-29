/** Records one spoken word or phrase and returns it as 16 kHz mono, trimmed to the speech. */

const TARGET_RATE = 16_000;
const FRAME_MS = 30;
/** Silence after speech that ends the recording */
const END_SILENCE_MS = 800;
/** Give up if nobody has spoken by now */
const NO_SPEECH_MS = 7000;
const MAX_MS = 12_000;
/** Kept around the speech. Generous: soft first and last sounds fall below the speech level */
const PADDING_MS = 600;
/** Speech is this much louder than the quietest moment so far */
const SPEECH_RATIO = 3;
const MIN_SPEECH_LEVEL = 0.006;
const MIN_SPEECH_FRAMES = 4;

const WORKLET = `registerProcessor('capture', class extends AudioWorkletProcessor {
  process([input]) {
    if (input[0]) this.port.postMessage(input[0].slice());
    return true;
  }
});`;

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof AudioWorkletNode !== 'undefined' &&
    typeof Worker !== 'undefined'
  );
}

export interface Recording {
  /** The speech, or null if nothing was said or the recording was cancelled */
  audio: Promise<Float32Array | null>;
  /** End now and use what was said so far */
  stop: () => void;
  /** End now and throw it away */
  cancel: () => void;
}

/** Call from inside a tap. `onReady` fires once the microphone is live. */
export function recordSpeech(onReady: () => void): Recording {
  let end: (keep: boolean) => void = () => undefined;
  let ended: boolean | null = null;
  const request = (keep: boolean) => {
    ended ??= keep;
    end(ended);
  };

  const audio = (async () => {
    // Created before any await: iOS only unlocks audio inside the tap itself
    const ctx = new AudioContext();
    void ctx.resume().catch(() => undefined);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
      const moduleUrl = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
      await ctx.audioWorklet.addModule(moduleUrl).finally(() => URL.revokeObjectURL(moduleUrl));
      if (ended !== null) return null;

      const rate = ctx.sampleRate;
      const frameLen = Math.round((rate * FRAME_MS) / 1000);
      const chunks: Float32Array[] = [];
      let length = 0;
      let quietest = Infinity;
      let sum = 0;
      let inFrame = 0;
      let speechFrames = 0;
      let firstSpeech = -1;
      let lastSpeech = -1;
      const ms = (samples: number) => (samples / rate) * 1000;

      const source = ctx.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(ctx, 'capture', { numberOfOutputs: 1 });
      const keep = await new Promise<boolean>((resolve, reject) => {
        end = resolve;
        // Covers a microphone that opens but never delivers sound
        const timer = window.setTimeout(() => resolve(true), MAX_MS + 1000);
        stream!.getAudioTracks()[0].onended = () => {
          window.clearTimeout(timer);
          reject(new Error('The microphone was disconnected'));
        };
        node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
          chunks.push(data);
          for (const v of data) {
            sum += v * v;
            length += 1;
            if (++inFrame < frameLen) continue;
            const level = Math.sqrt(sum / frameLen);
            sum = inFrame = 0;
            if (level > 0) quietest = Math.min(quietest, level);
            if (level > Math.max(MIN_SPEECH_LEVEL, Math.min(quietest, 0.05) * SPEECH_RATIO)) {
              speechFrames += 1;
              if (firstSpeech < 0) firstSpeech = length - frameLen;
              lastSpeech = length;
            } else if (speechFrames < MIN_SPEECH_FRAMES && ms(length - lastSpeech) > 300) {
              // A click or bump, not speech
              speechFrames = 0;
              firstSpeech = lastSpeech = -1;
            }
          }
          const spoke = speechFrames >= MIN_SPEECH_FRAMES;
          if (
            (spoke && ms(length - lastSpeech) > END_SILENCE_MS) ||
            (!spoke && ms(length) > NO_SPEECH_MS) ||
            ms(length) > MAX_MS
          ) {
            window.clearTimeout(timer);
            resolve(true);
          }
        };
        source.connect(node);
        // Silent, but some browsers only run nodes that reach the output
        node.connect(ctx.destination);
        onReady();
      });
      node.port.onmessage = null;
      if (!keep || speechFrames < MIN_SPEECH_FRAMES) return null;

      const all = new Float32Array(length);
      let at = 0;
      for (const c of chunks) {
        all.set(c, at);
        at += c.length;
      }
      const pad = Math.round((rate * PADDING_MS) / 1000);
      return await toSpeechRate(
        all.subarray(Math.max(0, firstSpeech - pad), Math.min(length, lastSpeech + pad)),
        rate
      );
    } finally {
      stream?.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      void ctx.close().catch(() => undefined);
    }
  })();

  return { audio, stop: () => request(true), cancel: () => request(false) };
}

async function toSpeechRate(samples: Float32Array, rate: number): Promise<Float32Array> {
  // Even out quiet and loud speakers
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? Math.min(0.7 / peak, 20) : 1;

  const offline = new OfflineAudioContext(
    1,
    Math.max(1, Math.ceil((samples.length * TARGET_RATE) / rate)),
    TARGET_RATE
  );
  const buffer = offline.createBuffer(1, samples.length, rate);
  const channel = buffer.getChannelData(0);
  samples.forEach((v, i) => (channel[i] = v * gain));
  const src = offline.createBufferSource();
  src.buffer = buffer;
  src.connect(offline.destination);
  src.start();
  return (await offline.startRendering()).getChannelData(0).slice();
}
