// Reading a QR code in the browser without BarcodeDetector (C565): from a photo of the card, or from the live camera's
// frames, with jsQR (pure JavaScript, about 45 kB, loaded only when needed). Used by the Scan button where the
// browser has no BarcodeDetector (Firefox, Safari, some Android WebViews) or the camera cannot be opened (the
// Android app, which asks for no camera permission: a photo through the system camera still works there).

export type QrDecoder = (pixels: Uint8ClampedArray, width: number, height: number) => string | null;

let loading: Promise<QrDecoder> | null = null;

export function loadQrDecoder(): Promise<QrDecoder> {
  loading ??= import('jsqr').then((m) => {
    const jsQR = m.default as unknown as (d: Uint8ClampedArray, w: number, h: number, o?: { inversionAttempts?: 'dontInvert' | 'onlyInvert' | 'attemptBoth' | 'invertFirst' }) => { data: string } | null;
    // Both ways round: a card shown on a dark screen, or printed light-on-dark, is read too.
    return (pixels, width, height) => jsQR(pixels, width, height, { inversionAttempts: 'attemptBoth' })?.data ?? null;
  });
  return loading;
}

// Draws a source onto a canvas no larger than `maxSide` on its longest side and reads it.
function readScaled(source: CanvasImageSource, w: number, h: number, maxSide: number, decode: QrDecoder, canvas: HTMLCanvasElement = document.createElement('canvas')): string | null {
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, cw, ch);
  return decode(ctx.getImageData(0, 0, cw, ch).data, cw, ch);
}

async function bitmapOf(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; done: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    return { source: bmp, width: bmp.width, height: bmp.height, done: () => bmp.close() };
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
}

// A phone photo is large and the code small in it: a few sizes are tried, largest first.
export async function decodeQrFromImage(file: Blob): Promise<string | null> {
  const decode = await loadQrDecoder();
  const img = await bitmapOf(file);
  try {
    for (const side of [1600, 1000, 700]) {
      const found = readScaled(img.source, img.width, img.height, side, decode);
      if (found) return found;
    }
    return null;
  } finally {
    img.done();
  }
}

// One frame of the live camera.
export function decodeQrFromVideo(video: HTMLVideoElement, decode: QrDecoder, canvas: HTMLCanvasElement): string | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  return readScaled(video, video.videoWidth, video.videoHeight, 720, decode, canvas);
}
