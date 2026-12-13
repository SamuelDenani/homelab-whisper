import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FORMATS, transcribe, wordErrorRate } from '../src/smoke.ts';

describe('wordErrorRate', () => {
  it('ignores case and punctuation', () => {
    expect(wordErrorRate('O café está pronto.', 'o café, está pronto')).toBe(0);
  });

  it('counts a substitution, a deletion and an insertion', () => {
    expect(wordErrorRate('a b c d', 'a x c d')).toBe(0.25);
    expect(wordErrorRate('a b c d', 'a c d')).toBe(0.25);
    expect(wordErrorRate('a b c d', 'a b b c d')).toBe(0.25);
  });

  it('treats a missing accent as an error', () => {
    expect(wordErrorRate('está', 'esta')).toBe(1);
  });

  it('is 1 when nothing was transcribed', () => {
    expect(wordErrorRate('a b', '')).toBe(1);
  });

  it('rejects an empty expected text', () => {
    expect(() => wordErrorRate(' . ', 'a')).toThrow('não tem palavras');
  });
});

describe('transcribe', () => {
  const target = { baseUrl: 'http://whisper', apiKey: 'segredo', model: 'modelo' };
  const audio = new Uint8Array([1, 2, 3]);

  it('posts the audio with the key, the model and the language', async () => {
    const calls: [string, RequestInit][] = [];
    const fakeFetch = async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      return Response.json({ text: 'olá' });
    };

    expect(await transcribe(target, audio, undefined, fakeFetch as typeof fetch)).toBe('olá');

    const [[url, init]] = calls;
    const form = init.body as FormData;
    const file = form.get('file') as File;
    expect(url).toBe('http://whisper/v1/audio/transcriptions');
    expect(init.headers).toEqual({ Authorization: 'Bearer segredo' });
    expect(form.get('model')).toBe('modelo');
    expect(form.get('language')).toBe('pt');
    expect(form.get('response_format')).toBe('json');
    expect([file.name, file.type]).toEqual(['fala.wav', 'audio/wav']);
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(audio);
  });

  it('names the file and its type the way Aro does for each container', async () => {
    const sent: string[] = [];
    const fakeFetch = async (_url: string, init: RequestInit) => {
      const file = (init.body as FormData).get('file') as File;
      sent.push(`${file.name} ${file.type}`);
      return Response.json({ text: '' });
    };

    for (const format of FORMATS) await transcribe(target, audio, format, fakeFetch as typeof fetch);

    expect(sent).toEqual(['fala.wav audio/wav', 'fala.webm audio/webm', 'fala.ogg audio/ogg', 'fala.m4a audio/mp4']);
  });

  it('fails with the status and the body when the server refuses', async () => {
    const fakeFetch = async () => new Response('chave errada', { status: 401 });

    await expect(transcribe(target, audio, undefined, fakeFetch as typeof fetch)).rejects.toThrow('401: chave errada');
  });
});

describe('FORMATS', () => {
  it('has the sample recorded in every container the smoke sends', () => {
    for (const { extension } of FORMATS) {
      expect(statSync(`test/amostra.${extension}`).size, extension).toBeGreaterThan(1000);
    }
  });
});
