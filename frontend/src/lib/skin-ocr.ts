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
 * Membuat satu gambar gabungan yang sama untuk preview dan OCR.
 * Skala dibatasi berdasarkan jumlah piksel agar aman untuk perangkat mobile.
 */
export async function composeScreenshotSheet(files: File[]): Promise<File> {
  if (!files.length) throw new Error('Pilih minimal satu screenshot.');
  const bitmaps: ImageBitmap[] = [];
  try {
    for (const file of files) bitmaps.push(await createImageBitmap(file));
    const columns = Math.min(2, bitmaps.length);
    const rows = Math.ceil(bitmaps.length / columns);
    const gap = 24;
    const maxPixels = 24_000_000;
    const sourceWidth = Math.max(...bitmaps.map((item) => item.width));
    const sourceHeight = Math.max(...bitmaps.map((item) => item.height));
    const baseWidth = columns * sourceWidth + (columns + 1) * gap;
    const baseHeight = rows * sourceHeight + (rows + 1) * gap;
    const scale = Math.min(1, Math.sqrt(maxPixels / (baseWidth * baseHeight)));
    const cellWidth = Math.max(1, Math.floor(sourceWidth * scale));
    const cellHeight = Math.max(1, Math.floor(sourceHeight * scale));
    const padding = Math.max(8, Math.round(gap * scale));
    const canvas = document.createElement('canvas');
    canvas.width = columns * cellWidth + (columns + 1) * padding;
    canvas.height = rows * cellHeight + (rows + 1) * padding;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas tidak tersedia untuk menggabungkan screenshot.');

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    bitmaps.forEach((bitmap, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const ratio = Math.min(cellWidth / bitmap.width, cellHeight / bitmap.height);
      const width = Math.round(bitmap.width * ratio);
      const height = Math.round(bitmap.height * ratio);
      const x = padding + col * (cellWidth + padding);
      const y = padding + row * (cellHeight + padding);
      context.drawImage(bitmap, x, y, width, height);
    });

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Gagal membuat gambar gabungan.')), 'image/jpeg', 0.92);
    });
    return new File([blob], 'screenshot-gabungan.jpg', { type: 'image/jpeg' });
  } finally {
    bitmaps.forEach((bitmap) => bitmap.close());
  }
}

/** Membaca tepat satu file gabungan yang sudah ditinjau pengguna. */
export async function recognizeCombinedImage(
  file: File,
  onProgress: (progress: number) => void,
): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (message: { status: string; progress: number }) => {
      if (message.status === 'recognizing text') onProgress(message.progress);
    },
  });
  try {
    const { data } = await worker.recognize(file);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
