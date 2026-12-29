import {
  AutoProcessor,
  AutoTokenizer,
  env,
  Tensor,
  WhisperForConditionalGeneration,
} from '@huggingface/transformers';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { SPEECH_MODEL, SPEECH_MODEL_REVISION } from './speechModelInfo';

/**
 * Scores a recording against given Arabic texts with Whisper tiny. It is not asked to
 * transcribe: at this size it gets Egyptian words wrong, but it is good at telling how
 * well a recording fits a text that is already known. Common words score well on any
 * audio, so each score is how much better the text fits the recording than silence.
 */

export type WorkerRequest =
  | { type: 'load' }
  | { type: 'prepare'; texts: string[] }
  | { type: 'score'; id: number; audio: Float32Array; texts: string[] };

export type WorkerResponse =
  | { type: 'progress'; percent: number }
  | { type: 'ready' }
  | { type: 'failed'; message: string }
  | { type: 'scores'; id: number; scores: number[] }
  | { type: 'score-failed'; id: number; message: string };

const ctx = self as unknown as {
  postMessage: (m: WorkerResponse) => void;
  onmessage: ((e: MessageEvent<WorkerRequest>) => void) | null;
};

env.allowLocalModels = false;
env.useWasmCache = false;
// Set here rather than per call: the tokenizer loader ignores the revision option, and would
// need the network on every visit to look at a version that isn't cached
env.remotePathTemplate = `{model}/resolve/${SPEECH_MODEL_REVISION}/`;
const wasm = env.backends.onnx.wasm;
if (wasm) {
  wasm.wasmPaths = { wasm: new URL(wasmUrl, self.location.href).href };
  // More threads need response headers that GitHub Pages can't send
  wasm.numThreads = 1;
}

async function load() {
  const files = new Map<string, { loaded: number; total: number }>();
  let last = -1;
  const options = {
    progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status !== 'progress' || !p.file?.endsWith('.onnx')) return;
      files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
      if (files.size < 2) return;
      let loaded = 0;
      let total = 0;
      files.forEach((f) => {
        loaded += f.loaded;
        total += f.total;
      });
      const percent = total ? Math.floor((loaded / total) * 100) : 0;
      if (percent > last) ctx.postMessage({ type: 'progress', percent: (last = percent) });
    },
  };
  const [processor, tokenizer, model] = await Promise.all([
    AutoProcessor.from_pretrained(SPEECH_MODEL, options),
    AutoTokenizer.from_pretrained(SPEECH_MODEL, options),
    WhisperForConditionalGeneration.from_pretrained(SPEECH_MODEL, {
      ...options,
      dtype: 'q8',
      device: 'wasm',
    }),
  ]);
  return { processor, tokenizer, model };
}

let loading: ReturnType<typeof load> | null = null;

let silence: Promise<Tensor> | null = null;
const baselines = new Map<string, number>();

/** Run the encoder once per recording and share it between texts; the library would repeat it */
async function encodeAudio(audio: Float32Array): Promise<Tensor> {
  const { processor, model } = await (loading ??= load());
  const { input_features } = await processor(audio);
  const { model: encoder } = model.sessions as Record<
    string,
    { run: (inputs: object) => Promise<{ last_hidden_state: { data: Float32Array; dims: number[] } }> }
  >;
  const { last_hidden_state } = await encoder.run({
    input_features: (input_features as Tensor & { ort_tensor: unknown }).ort_tensor,
  });
  return new Tensor('float32', last_hidden_state.data, last_hidden_state.dims);
}

async function score(audio: Float32Array, texts: string[]): Promise<number[]> {
  const heard = await textFit(await encodeAudio(audio), texts);
  await prepare(texts);
  return heard.map((s, i) => s - baselines.get(texts[i])!);
}

/** Score texts against silence. Sent when recording starts, so it's done before speech ends. */
async function prepare(texts: string[]): Promise<void> {
  const missing = texts.filter((t) => !baselines.has(t));
  if (missing.length === 0) return;
  const scores = await textFit(await (silence ??= encodeAudio(new Float32Array(16000))), missing);
  missing.forEach((t, i) => baselines.set(t, scores[i]));
}

/** Mean log-probability of each text's tokens */
async function textFit(encoded: Tensor, texts: string[]): Promise<number[]> {
  const { tokenizer, model } = await (loading ??= load());
  const encode = (text: string): number[] =>
    (tokenizer(text, { add_special_tokens: false }).input_ids.tolist()[0] as bigint[]).map(Number);
  const prefix = encode('<|startoftranscript|><|ar|><|transcribe|><|notimestamps|>');
  const [end] = encode('<|endoftext|>');

  const scores: number[] = [];
  for (const text of texts) {
    const target = [...encode(' ' + text), end];
    const ids = [...prefix, ...target.slice(0, -1)];
    const output = await model({
      encoder_outputs: encoded,
      decoder_input_ids: new Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    });
    const vocab = output.logits.dims[2];
    const logits = output.logits.data as Float32Array;
    let sum = 0;
    target.forEach((token, k) => {
      const at = (prefix.length - 1 + k) * vocab;
      let max = -Infinity;
      for (let j = 0; j < vocab; j++) max = Math.max(max, logits[at + j]);
      let z = 0;
      for (let j = 0; j < vocab; j++) z += Math.exp(logits[at + j] - max);
      sum += logits[at + token] - max - Math.log(z);
    });
    scores.push(sum / target.length);
  }
  return scores;
}

const text = (e: unknown) => (e instanceof Error ? e.message : String(e));

// One at a time: the runtime can't run a model twice at once
let queue: Promise<void> = Promise.resolve();
ctx.onmessage = ({ data }) => {
  queue = queue.then(() => handle(data));
};

async function handle(data: WorkerRequest): Promise<void> {
  if (data.type === 'load') {
    try {
      await (loading ??= load());
      ctx.postMessage({ type: 'ready' });
    } catch (e) {
      loading = null;
      ctx.postMessage({ type: 'failed', message: text(e) });
    }
    return;
  }
  if (data.type === 'prepare') {
    // Only a head start: scoring does this itself if it failed
    await prepare(data.texts).catch(() => {
      silence = null;
    });
    return;
  }
  try {
    ctx.postMessage({ type: 'scores', id: data.id, scores: await score(data.audio, data.texts) });
  } catch (e) {
    ctx.postMessage({ type: 'score-failed', id: data.id, message: text(e) });
  }
}
