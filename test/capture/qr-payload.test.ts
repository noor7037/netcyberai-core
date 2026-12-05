import QRCode from 'qrcode';
import { describe, expect, it } from 'vitest';
import { describeShape, generateQrSvg, generateToken, parseQrPayload, payloadShape, qrPayloadToToken, tokenToQrPayload } from '@/lib/capture/qr';
import { loadQrDecoder } from '@/lib/capture/qr-decode';

// C565: what a student ID card's QR code says, and every way a reader may hand it back.
const TOKEN = 'Ab3_-xYz0123456789AbCd'; // 22 base64url characters, mixed case

describe('the card payload (C565)', () => {
  it('a new card carries our own address with only the token in it', () => {
    const p = tokenToQrPayload(TOKEN);
    expect(p).toBe(`https://www.netcyberai.com/id/${TOKEN}`);
    expect(qrPayloadToToken(p)).toBe(TOKEN);
  });

  it('a generated token round-trips', () => {
    const t = generateToken();
    expect(t).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(qrPayloadToToken(tokenToQrPayload(t))).toBe(t);
  });

  it('reads the old printed form, in any prefix case', () => {
    expect(parseQrPayload(`nca:s:${TOKEN}`)).toBe(TOKEN);
    expect(parseQrPayload(`NCA:S:${TOKEN}`)).toBe(TOKEN);
    expect(parseQrPayload(`Nca:s:${TOKEN}`)).toBe(TOKEN);
  });

  it('forgives spaces, line breaks and invisible characters around or inside', () => {
    expect(parseQrPayload(`  nca:s:${TOKEN}\n`)).toBe(TOKEN);
    expect(parseQrPayload(`﻿https://www.netcyberai.com/id/${TOKEN}\r\n`)).toBe(TOKEN);
    expect(parseQrPayload(`nca:s: ${TOKEN}`)).toBe(TOKEN);
    expect(parseQrPayload(`\t${TOKEN} `)).toBe(TOKEN);
  });

  it('reads the address in the shapes other readers hand back', () => {
    for (const form of [
      `https://www.netcyberai.com/id/${TOKEN}`,
      `HTTPS://WWW.NETCYBERAI.COM/id/${TOKEN}`,
      `http://netcyberai.com/id/${TOKEN}/`,
      `www.netcyberai.com/id/${TOKEN}`,
      `https://www.netcyberai.com/id/${TOKEN}?utm=lens`,
      `https://www.netcyberai.com/id/${TOKEN}#x`,
      `https://preview.example.app/id/${TOKEN}`,
      `https://www.netcyberai.com/app/id/${TOKEN}`,
    ]) {
      expect(parseQrPayload(form), form).toBe(TOKEN);
    }
  });

  it('never changes the token itself: its letter case is kept', () => {
    expect(parseQrPayload(`NCA:S:${TOKEN.toLowerCase()}`)).toBe(TOKEN.toLowerCase());
    expect(parseQrPayload(`https://www.netcyberai.com/ID/${TOKEN}`)).toBe(TOKEN);
  });

  it('refuses garbage', () => {
    for (const bad of [
      '',
      '   ',
      'hello',
      'nca:s:',
      `nca:s:${TOKEN}x`, // 23 characters
      `nca:s:${TOKEN.slice(1)}`, // 21
      `nca:x:${TOKEN}`,
      `https://www.netcyberai.com/verify/${TOKEN}`,
      `https://www.netcyberai.com/id/${TOKEN}/extra`,
      `https://www.netcyberai.com/id/${TOKEN.slice(0, 20)}!!`,
      'Rahul Sharma, Class 8-A',
      'x'.repeat(400),
    ]) {
      expect(parseQrPayload(bad), bad).toBeNull();
    }
    expect(parseQrPayload(undefined)).toBeNull();
    expect(parseQrPayload(42)).toBeNull();
  });

  it('describes a payload by its shape only, never its value', () => {
    expect(payloadShape(`https://www.netcyberai.com/id/${TOKEN}`)).toEqual({ kind: 'address', length: 52, spaces: false });
    expect(payloadShape(` nca:s:${TOKEN}`)).toEqual({ kind: 'prefix', length: 29, spaces: true });
    expect(payloadShape(TOKEN).kind).toBe('token');
    expect(payloadShape('').kind).toBe('empty');
    expect(payloadShape('Rahul Sharma').kind).toBe('other');
    const described = describeShape(payloadShape(`https://www.netcyberai.com/id/${TOKEN}`));
    expect(described).toBe('[qr address len=52]');
    expect(described).not.toContain(TOKEN);
  });
});

describe('the printed QR code (C565)', () => {
  it('is black on an opaque white square, sized by the card, never by the SVG', async () => {
    const svg = await generateQrSvg(TOKEN);
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain('stroke="#000000"');
    expect(svg).not.toMatch(/<svg[^>]*\swidth=/);
  });

  it('keeps a 4-module quiet zone', async () => {
    const qr = QRCode.create(tokenToQrPayload(TOKEN), { errorCorrectionLevel: 'M' });
    const svg = await generateQrSvg(TOKEN);
    const side = qr.modules.size + 8;
    expect(svg).toContain(`viewBox="0 0 ${side} ${side}"`);
  });

  it('is read back by the in-browser decoder the Scan button uses for photos', async () => {
    const qr = QRCode.create(tokenToQrPayload(TOKEN), { errorCorrectionLevel: 'M' });
    const n = qr.modules.size;
    const scale = 6;
    const quiet = 4;
    const w = (n + quiet * 2) * scale;
    const px = new Uint8ClampedArray(w * w * 4).fill(255);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        if (!qr.modules.get(y, x)) continue;
        for (let dy = 0; dy < scale; dy++)
          for (let dx = 0; dx < scale; dx++) {
            const i = (((y + quiet) * scale + dy) * w + (x + quiet) * scale + dx) * 4;
            px[i] = px[i + 1] = px[i + 2] = 0;
          }
      }
    const decode = await loadQrDecoder();
    const read = decode(px, w, w);
    expect(read).toBe(tokenToQrPayload(TOKEN));
    expect(qrPayloadToToken(read as string)).toBe(TOKEN);
    // Shown inverted (light on dark), it is still read.
    const inverted = new Uint8ClampedArray(px.map((v, i) => (i % 4 === 3 ? v : 255 - v)));
    expect(decode(inverted, w, w)).toBe(tokenToQrPayload(TOKEN));
  });
});
