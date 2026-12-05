// The school side's own photo shrinker (C566): the admission scan and the student photo. The Family app has its own
// (src/lib/family/photo-shrink.ts); school code never imports family code (docs/family-app/03 §14), so this is the
// small school copy: open the picture, draw its longer side at most `maxSide`, encode a JPEG.

const HEIC_TYPES = ['image/heic', 'image/heif', '.heic', '.heif'];
// What the gallery picker offers: what the server takes, and an iPhone's HEIC, which the phone converts.
export const IMAGE_PICK_ACCEPT = ['image/png', 'image/jpeg', 'image/webp', ...HEIC_TYPES].join(',');

export function fitSize(width: number, height: number, maxSide: number): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

async function openPicture(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  try {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw new Error('no image');
      return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
    } catch (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
  }
}

export async function shrinkImage(file: Blob, opts: { maxSide?: number; quality?: number } = {}): Promise<Blob> {
  const picture = await openPicture(file);
  const size = fitSize(picture.width, picture.height, opts.maxSide ?? 1600);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  try {
    canvas.getContext('2d')!.drawImage(picture.source, 0, 0, size.width, size.height);
  } finally {
    picture.close();
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', opts.quality ?? 0.8));
  if (!blob || blob.size === 0) throw new Error('no image');
  return blob;
}
