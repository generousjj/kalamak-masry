export const SPEECH_MODEL = 'onnx-community/whisper-tiny';
/** Pinned, so the model can't change under the scoring thresholds */
export const SPEECH_MODEL_REVISION = 'ff4177021cc41f7db950912b73ea4fdf7d01d8e7';
/** Model plus the runtime that runs it, for telling people before they download */
export const SPEECH_MODEL_SIZE = '60 MB';
/** Where transformers.js keeps downloads. public/sw.js must not delete it. */
export const SPEECH_MODEL_CACHE = 'transformers-cache';
