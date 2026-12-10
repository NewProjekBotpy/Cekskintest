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

/** Membaca teks dari gambar di browser (tesseract.js dimuat saat dibutuhkan saja). */
export async function recognizeImages(
  files: { id: string; file: File }[],
  onProgress: (id: string, progress: number) => void,
  onResult: (id: string, text: string | null) => void,
) {
  const { createWorker } = await import('tesseract.js');
  let currentId = '';
  const worker = await createWorker('eng', 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text' && currentId) onProgress(currentId, m.progress);
    },
  });
  try {
    for (const item of files) {
      currentId = item.id;
      try {
        // Upscale screenshot sebelum OCR agar teks kecil pada kartu lebih mudah dibaca.
        const bitmap = await createImageBitmap(item.file);
        try {
          const canvas = document.createElement('canvas');
          const scale = 2;
          canvas.width = bitmap.width * scale;
          canvas.height = bitmap.height * scale;
          const context = canvas.getContext('2d');
          if (!context) throw new Error('Canvas OCR tidak tersedia.');
          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = 'high';
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const { data } = await worker.recognize(canvas);
          onResult(item.id, data.text);
        } finally {
          bitmap.close();
        }
      } catch {
        onResult(item.id, null);
      }
    }
  } finally {
    await worker.terminate();
  }
}
