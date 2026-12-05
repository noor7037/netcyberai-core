// The student's passport-size photo on the admission form (C566): the ID card prints it (the captured document of type
// student_photograph, src/lib/capture/scan.ts). Cropped on the phone to the passport ratio, 35 × 45 mm, and made small
// before it is sent: the server has no image library (C525), and drawing it again on a canvas drops the camera's EXIF
// (the place it was taken). The crop is pure and tested; cropPassport needs a canvas, so it runs only in the browser.

export const PASSPORT_RATIO = 35 / 45;
// What is sent: 420 × 540 px (12 px per mm), a JPEG of a few tens of KB, sharp enough for a printed ID card.
export const PASSPORT_WIDTH = 420;
export const PASSPORT_HEIGHT = 540;
export const PASSPORT_QUALITY = 0.85;

// The part of a width × height picture to keep: the largest 35:45 box, centred across, and a little above the middle
// down (a face sits in the upper part of a photo taken of a child standing or sitting). `shift` (-1 to 1) lets the
// office move the box up (-1) or down (1) along the free direction.
export function passportCrop(width: number, height: number, shift = 0): { sx: number; sy: number; sw: number; sh: number } {
  const s = Math.max(-1, Math.min(1, Number.isFinite(shift) ? shift : 0));
  if (width <= 0 || height <= 0) return { sx: 0, sy: 0, sw: 0, sh: 0 };
  if (width / height > PASSPORT_RATIO) {
    // Wider than a passport photo: the full height, a centred band across (moved left or right by `shift`).
    const sw = Math.round(height * PASSPORT_RATIO);
    const free = width - sw;
    return { sx: Math.round(free / 2 + (s * free) / 2), sy: 0, sw, sh: height };
  }
  // Taller: the full width, the band starting a third of the free height down (moved by `shift`).
  const sh = Math.round(width / PASSPORT_RATIO);
  const free = height - sh;
  const at = free / 3 + s * (free / 3);
  return { sx: 0, sy: Math.round(Math.max(0, Math.min(free, at))), sw: width, sh };
}

// The browser part: open the picture, draw the crop at PASSPORT_WIDTH × PASSPORT_HEIGHT, encode a JPEG.
export async function cropPassport(file: Blob, shift = 0): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const c = passportCrop(bitmap.width, bitmap.height, shift);
    const canvas = document.createElement('canvas');
    canvas.width = PASSPORT_WIDTH;
    canvas.height = PASSPORT_HEIGHT;
    canvas.getContext('2d')!.drawImage(bitmap, c.sx, c.sy, c.sw, c.sh, 0, 0, PASSPORT_WIDTH, PASSPORT_HEIGHT);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', PASSPORT_QUALITY));
    if (!blob || blob.size === 0) throw new Error('no image');
    return blob;
  } finally {
    bitmap.close();
  }
}
