// Smoke test against the running Compose: transcribes the sample in every container Aro sends and checks the text.
import { existsSync, readFileSync } from 'node:fs';
import { FORMATS, transcribe, wordErrorRate } from '../src/smoke.ts';

const EXPECTED = readFileSync('test/amostra.txt', 'utf8');
const MAX_WER = 0.1;
// Length of test/amostra.wav (16 kHz mono 16-bit PCM, as `say` wrote it), the same speech in every container.
const AUDIO_SECONDS = 8.07;

// The key comes from Bitwarden (./start.sh smoke); .env only holds the optional settings.
if (existsSync('.env')) process.loadEnvFile('.env');
const { WHISPER_API_KEY, WHISPER_MODEL, WHISPER_PORT } = process.env;
if (!WHISPER_API_KEY) {
  console.error('Falta WHISPER_API_KEY: rode com ./start.sh smoke, que a lê do Bitwarden.');
  process.exit(1);
}
const target = {
  baseUrl: `http://127.0.0.1:${WHISPER_PORT || 8000}`,
  apiKey: WHISPER_API_KEY,
  model: WHISPER_MODEL || 'deepdml/faster-whisper-large-v3-turbo-ct2',
};

let failed = false;
for (const format of FORMATS) {
  const audio = new Uint8Array(readFileSync(`test/amostra.${format.extension}`));
  const start = performance.now();
  const text = await transcribe(target, audio, format);
  const seconds = (performance.now() - start) / 1000;
  const wer = wordErrorRate(EXPECTED, text);
  failed ||= wer > MAX_WER;
  console.log(
    `${format.extension}: WER ${(wer * 100).toFixed(1)}% (máximo ${MAX_WER * 100}%), ` +
      `${seconds.toFixed(1)} s para ${AUDIO_SECONDS} s de áudio (${(AUDIO_SECONDS / seconds).toFixed(1)}x tempo real)`,
  );
  console.log(`  ${text.trim()}`);
}
if (failed) {
  console.error('Falhou: alguma transcrição ficou longe demais do texto esperado.');
  process.exit(1);
}
