const words = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean);

/** Word error rate: word-level edit distance over the number of expected words. */
export function wordErrorRate(expected: string, got: string): number {
  const a = words(expected);
  const b = words(got);
  if (a.length === 0) throw new Error('O texto esperado não tem palavras.');
  let row = b.map((_, j) => j + 1);
  for (let i = 0; i < a.length; i++) {
    let diagonal = i;
    let left = i + 1;
    row = row.map((up, j) => {
      const cell = Math.min(up + 1, left + 1, diagonal + (a[i] === b[j] ? 0 : 1));
      diagonal = up;
      left = cell;
      return cell;
    });
  }
  return (row.at(-1) ?? a.length) / a.length;
}

export interface Target {
  baseUrl: string;
  apiKey: string;
  model: string;
}

/**
 * The containers Aro's hub forwards (echo-dot-firmware, hub/hub.ts), with the file name it gives each:
 * Chrome and Android record webm, Firefox ogg, Safari mp4, and the device sends wav.
 */
export const FORMATS = [
  { extension: 'wav', type: 'audio/wav' },
  { extension: 'webm', type: 'audio/webm' },
  { extension: 'ogg', type: 'audio/ogg' },
  { extension: 'm4a', type: 'audio/mp4' },
] as const;

export type Format = (typeof FORMATS)[number];

/** Sends the audio the way Aro's hub does: same fields, same file name, same content type. */
export async function transcribe(
  target: Target,
  audio: Uint8Array<ArrayBuffer>,
  format: Format = FORMATS[0],
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const form = new FormData();
  form.set('model', target.model);
  form.set('language', 'pt');
  form.set('response_format', 'json');
  form.set('file', new Blob([audio], { type: format.type }), `fala.${format.extension}`);
  const response = await fetchFn(`${target.baseUrl}/v1/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${target.apiKey}` },
    body: form,
  });
  if (!response.ok) {
    throw new Error(`O servidor respondeu ${response.status}: ${await response.text()}`);
  }
  return ((await response.json()) as { text: string }).text;
}
