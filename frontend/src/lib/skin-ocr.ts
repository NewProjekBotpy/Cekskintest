import type { Skin } from '@workspace/api-client-react';

export const normalize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[b.length];
}

export function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}

export type OcrResult = { matches: Skin[] };

/**
 * OCR hanya dipakai untuk mengenali pasangan nama hero + nama skin.
 * Informasi lain pada screenshot (harga, diskon, tombol, dan sebagainya) diabaikan.
 */
export function matchSkins(text: string, catalog: Skin[]): OcrResult {
  // Cocokkan nama di baris OCR yang sama/berdekatan. Jangan mencari hero dan
  // skin secara terpisah di seluruh screenshot karena bisa memasangkan dua
  // kartu berbeda yang kebetulan tampil pada gambar yang sama.
  const lines = text
    .split(/\r?\n/)
    .map((line) => normalize(line))
    .filter(Boolean);

  const lineContains = (line: string, name: string) => {
    const target = normalize(name);
    if (!target) return false;
    if (line.includes(target)) return true;
    const targetWords = target.split(' ');
    const words = line.split(' ');
    for (let i = 0; i + targetWords.length <= words.length; i++) {
      if (similarity(words.slice(i, i + targetWords.length).join(' '), target) >= 0.84) return true;
    }
    return false;
  };

  const appearsNear = (name: string, anchorIndexes: number[]) =>
    lines.some((line, index) =>
      (anchorIndexes.length === 0 || anchorIndexes.some((anchor) => Math.abs(anchor - index) <= 1)) &&
      lineContains(line, name),
    );

  const matches: Skin[] = [];
  for (const skin of catalog) {
    const heroLines = lines
      .map((line, index) => lineContains(line, skin.heroName) ? index : -1)
      .filter((index) => index >= 0);
    if (!heroLines.length) continue;
    if (appearsNear(skin.skinName, heroLines)) matches.push(skin);
  }

  return { matches };
}

/**
 * Menggabungkan seluruh screenshot menjadi satu contact sheet beresolusi tinggi,
 * kemudian menjalankan satu kali OCR pada gambar gabungan tersebut.
 */
export async function recognizeImages(
  files: { id: string; file: File }[],
  onProgress: (id: string, progress: number) => void,
  onResult: (id: string, text: string | null) => void,
) {
  const { createWorker } = await import('tesseract.js');
  const ids = files.map((item) => item.id);
  let bitmaps: ImageBitmap[] = [];
  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;

  try {
    bitmaps = await Promise.all(files.map((item) => createImageBitmap(item.file)));
    if (!bitmaps.length) return;

    // Dua kolom menjaga setiap screenshot tetap cukup besar untuk dibaca.
    const columns = Math.min(2, bitmaps.length);
    const rows = Math.ceil(bitmaps.length / columns);
    const gap = 32;
    const initialScale = 2;
    const cellWidth = Math.max(...bitmaps.map((bitmap) => bitmap.width)) * initialScale;
    const cellHeight = Math.max(...bitmaps.map((bitmap) => bitmap.height)) * initialScale;
    const maxPixels = 30_000_000;
    const rawWidth = columns * cellWidth + (columns + 1) * gap;
    const rawHeight = rows * cellHeight + (rows + 1) * gap;
    const scale = initialScale * Math.min(1, Math.sqrt(maxPixels / (rawWidth * rawHeight)));
    const scaledCellWidth = Math.ceil(cellWidth * scale / initialScale);
    const scaledCellHeight = Math.ceil(cellHeight * scale / initialScale);
    const padding = Math.max(12, Math.round(gap * scale / initialScale));

    const canvas = document.createElement('canvas');
    canvas.width = columns * scaledCellWidth + (columns + 1) * padding;
    canvas.height = rows * scaledCellHeight + (rows + 1) * padding;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas OCR tidak tersedia.');

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    bitmaps.forEach((bitmap, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = padding + column * (scaledCellWidth + padding);
      const y = padding + row * (scaledCellHeight + padding);
      const ratio = Math.min(
        scaledCellWidth / bitmap.width,
        scaledCellHeight / bitmap.height,
      );
      const width = Math.round(bitmap.width * ratio);
      const height = Math.round(bitmap.height * ratio);
      context.drawImage(bitmap, x, y, width, height);
    });

    worker = await createWorker('eng', 1, {
      logger: (message: { status: string; progress: number }) => {
        if (message.status === 'recognizing text') {
          ids.forEach((id) => onProgress(id, message.progress));
        }
      },
    });

    const { data } = await worker.recognize(canvas);
    // Satu hasil OCR dibagikan sebagai satu batch; pemanggil melakukan pencocokan sekali.
    onResult(ids[0] ?? '', data.text);
  } catch {
    ids.forEach((id) => onResult(id, null));
  } finally {
    bitmaps.forEach((bitmap) => bitmap.close());
    if (worker) await worker.terminate();
  }
}
