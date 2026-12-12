// Smoke test against the running Compose: transcribes test/amostra.wav and checks the text.
import { readFileSync } from 'node:fs';
import { transcribe, wordErrorRate } from '../src/smoke.ts';

const EXPECTED = readFileSync('test/amostra.txt', 'utf8');
const MAX_WER = 0.1;

process.loadEnvFile('.env');
const { WHISPER_API_KEY = '', WHISPER_MODEL, WHISPER_PORT } = process.env;
const target = {
  baseUrl: `http://127.0.0.1:${WHISPER_PORT || 8000}`,
  apiKey: WHISPER_API_KEY,
  model: WHISPER_MODEL || 'deepdml/faster-whisper-large-v3-turbo-ct2',
};

const audio = new Uint8Array(readFileSync('test/amostra.wav'));
// 16 kHz mono 16-bit PCM (how `say` wrote it); the few KB of header are noise here.
const audioSeconds = audio.length / 32000;

const start = performance.now();
const text = await transcribe(target, audio);
const seconds = (performance.now() - start) / 1000;
const wer = wordErrorRate(EXPECTED, text);

console.log(`Transcrição: ${text.trim()}`);
console.log(`WER: ${(wer * 100).toFixed(1)}% (máximo ${MAX_WER * 100}%)`);
console.log(`Tempo: ${seconds.toFixed(1)} s para ${audioSeconds.toFixed(1)} s de áudio (${(audioSeconds / seconds).toFixed(1)}x tempo real)`);
if (wer > MAX_WER) {
  console.error('Falhou: a transcrição ficou longe demais do texto esperado.');
  process.exit(1);
}
