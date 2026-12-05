import { randomBytes } from 'crypto';
import QRCode from 'qrcode';
import { siteUrl } from '@/lib/site-config';
import { parseQrPayload } from './qr-payload';

export { parseQrPayload, payloadShape, describeShape, type PayloadShape } from './qr-payload';

// PRD Sec6.2, non-negotiable: the QR payload is an OPAQUE RANDOM TOKEN,
// never name/admission number/class/phone/DOB/school name. 128-bit
// random, base64url-encoded (22 chars, no padding) so the printed QR
// stays small and scans reliably even on a cheap phone camera.
export function generateToken(): string {
  return randomBytes(16).toString('base64url');
}

// C565: the card carries an address on our own site, `https://www.netcyberai.com/id/<token>`, still nothing but the
// token. A phone's own camera or Google Lens then opens a page of ours (src/app/id/[token]) instead of showing bare
// text, and the app's Scan button reads the same address. Cards printed before this carry `nca:s:<token>`, which is
// still read (qr-payload.ts).
export function tokenToQrPayload(token: string): string {
  return `${siteUrl}/id/${token}`;
}

export function qrPayloadToToken(payload: string): string | null {
  return parseQrPayload(payload);
}

// SVG, not PNG: scales cleanly for print (ID cards get printed at
// varying sizes) with no raster artifacts, and is small enough to
// inline directly into the card page with no separate image request.
// C565: always black modules on an opaque white square with a 4-module quiet zone, and no fixed size: the card sets
// the size (about 20 mm), and a dark screen theme can never invert it.
export async function generateQrSvg(token: string): Promise<string> {
  return QRCode.toString(tokenToQrPayload(token), { type: 'svg', margin: 4, errorCorrectionLevel: 'M' });
}
