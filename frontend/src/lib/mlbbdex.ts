import type { Skin } from '@workspace/api-client-react';

// Same-origin Vercel rewrite avoids browser CORS failures while keeping upstream API cached.
const API = '/api/mlbbdex';

class HttpResponseError extends Error {
  constructor(readonly status: number, url: string) {
    super(`MLBBDex HTTP ${status} untuk ${url}`);
  }
}
const ASSET_ORIGIN = 'https://mlbbdex.com';

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const asArray = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const firstString = (...values: unknown[]): string => {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
};
const unwrap = (value: unknown): unknown => {
  const root = asRecord(value);
  return root.data ?? root.donnees ?? value;
};
const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const assetUrl = (value: unknown): string => {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value.trim(), ASSET_ORIGIN);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch {
    return '';
  }
};

async function waitBeforeRetry(attempt: number, signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, 400 * attempt);
    const abort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', abort, { once: true });
  });
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    try {
      const response = await fetch(url, {
        signal,
        headers: { Accept: 'application/json' },
        // Hormati HTTP cache agar kunjungan berikutnya tidak mengulang 134 request tanpa perlu.
        cache: 'default',
      });
      if (response.ok) {
        const payload: unknown = await response.json();
        if (!payload || typeof payload !== 'object') throw new Error('Respons MLBBDex bukan JSON objek.');
        return payload;
      }
      const error = new HttpResponseError(response.status, url);
      if (response.status < 500 && response.status !== 429) throw error;
      lastError = error;
    } catch (error) {
      if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError') || (error instanceof HttpResponseError && error.status < 500 && error.status !== 429)) throw error;
      if (error instanceof SyntaxError) throw new Error('Respons MLBBDex bukan JSON yang valid.');
      lastError = error;
    }
    if (attempt < 3) await waitBeforeRetry(attempt, signal);
  }
  throw lastError instanceof Error ? lastError : new Error('Tidak dapat menghubungi MLBBDex.');
}

/**
 * Mengambil roster lengkap lalu detail setiap hero. Katalog hanya dikembalikan
 * jika semua detail hero lolos validasi; tidak pernah mengembalikan katalog parsial.
 */
export async function loadMlbbDexSkins(signal?: AbortSignal): Promise<Skin[]> {
  const heroResponse = await fetchJson(`${API}/heroes`, signal);
  const heroPayload = unwrap(heroResponse);
  const heroes = asArray(heroPayload);
  const declaredTotal = Number(asRecord(heroResponse).total);
  if (!heroes.length) throw new Error('Daftar hero MLBBDex kosong atau format respons berubah.');
  if (Number.isFinite(declaredTotal) && declaredTotal > 0 && heroes.length !== declaredTotal) {
    throw new Error(`Roster MLBBDex tidak lengkap: ${heroes.length} dari ${declaredTotal} hero.`);
  }

  const details: Skin[][] = new Array(heroes.length);
  const controller = new AbortController();
  const relayAbort = () => controller.abort(signal?.reason);
  if (signal?.aborted) relayAbort();
  else signal?.addEventListener('abort', relayAbort, { once: true });

  let cursor = 0;
  let firstFailure: unknown = null;
  const worker = async () => {
    while (!controller.signal.aborted) {
      const index = cursor++;
      if (index >= heroes.length) return;
      const hero = asRecord(heroes[index]);
      const slug = firstString(hero.slug, hero.id, hero.key);
      const heroName = firstString(hero.name, hero.heroName, hero.title);
      if (!slug || !heroName) throw new Error(`Identitas hero ke-${index + 1} tidak valid.`);

      const rawResponse = await fetchJson(`${API}/heroes/${encodeURIComponent(slug)}`, controller.signal);
      const payload = asRecord(unwrap(rawResponse));
      const detailHero = asRecord(payload.hero ?? payload);
      const resolvedHeroName = firstString(detailHero.name, detailHero.heroName, heroName);
      const rawSkins = payload.skins ?? detailHero.skins;
      if (!Array.isArray(rawSkins)) {
        throw new Error(`Daftar skin untuk ${heroName} tidak ditemukan pada detail MLBBDex.`);
      }

      const expectedCount = Number(hero.skins);
      if (Number.isFinite(expectedCount) && expectedCount >= 0 && rawSkins.length !== expectedCount) {
        throw new Error(`Data skin ${heroName} belum lengkap (${rawSkins.length}/${expectedCount}).`);
      }

      const images = asRecord(payload.images ?? detailHero.images);
      const skinImages = asRecord(images.skins);
      const illustrations = asRecord(payload.illustrations ?? detailHero.illustrations);
      const mapped = rawSkins.map((rawSkin, skinIndex): Skin => {
        const skin = asRecord(rawSkin);
        const skinName = firstString(skin.name, skin.skinName, skin.title);
        if (!skinName) throw new Error(`Nama skin ke-${skinIndex + 1} milik ${heroName} kosong.`);

        const id = firstString(skin.id, skin.slug, skin.key) || `${slug}-${slugify(skinName)}-${skinIndex}`;
        const rarity = firstString(skin.rarity, skin.tier) || 'Unclassified';
        // MLBBDex membedakan rarity (Common/Exquisite/Deluxe) dan label seri
        // (Elite/Epic/Collector). Pertahankan keduanya tanpa mengarang data.
        const tag = firstString(skin.label, skin.tag, skin.series) || rarity;
        const imagePath = firstString(
          skin.artwork, skin.image, skin.imageUrl, skin.splash, skin.splashArt,
          skin.cover, skin.portrait, skin.icon, skinImages[id], illustrations[skinName],
        );
        return {
          id: `${slug}:${id}`,
          heroName: resolvedHeroName,
          skinName,
          rarity,
          tag,
          imageUrl: assetUrl(imagePath),
        };
      });
      details[index] = mapped;
    }
  };

  try {
    // MLBBDex menyatakan API publik tanpa kuota; enam koneksi paralel mempercepat 133 detail hero
    // tanpa membuat lonjakan request berlebihan. Cache HTTP dipakai ulang oleh browser.
    const workers = Array.from({ length: Math.min(6, heroes.length) }, async () => {
      try {
        await worker();
      } catch (error) {
        firstFailure ??= error;
        controller.abort(error);
      }
    });
    await Promise.all(workers);
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (firstFailure) throw firstFailure;
  } finally {
    signal?.removeEventListener('abort', relayAbort);
  }

  const allSkins = details.flat();
  const unique = new Map<string, Skin>();
  for (const skin of allSkins) {
    if (unique.has(skin.id)) throw new Error(`ID skin duplikat ditemukan: ${skin.id}.`);
    unique.set(skin.id, skin);
  }
  if (!unique.size) throw new Error('MLBBDex tidak mengembalikan data skin.');
  if (details.some((items) => !items)) throw new Error('Sebagian detail hero belum berhasil dimuat.');
  return [...unique.values()].sort((a, b) =>
    a.heroName.localeCompare(b.heroName) || a.skinName.localeCompare(b.skinName),
  );
}
