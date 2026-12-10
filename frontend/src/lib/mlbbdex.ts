import type { Skin } from '@workspace/api-client-react';

const API = 'https://mlbbdex.com/api/v1';
const ASSET_ORIGIN = 'https://mlbbdex.com';
const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const asArray = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const firstString = (...values: unknown[]): string => {
  for (const value of values) if (typeof value === 'string' && value.trim()) return value.trim();
  return '';
};
const unwrap = (value: unknown): unknown => {
  const root = asRecord(value);
  return root.data ?? root.donnees ?? value;
};
const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const assetUrl = (value: unknown): string => {
  if (typeof value !== 'string' || !value.trim()) return '';
  try { return new URL(value.trim(), ASSET_ORIGIN).toString(); } catch { return ''; }
};

/**
 * Fetch the full skin catalogue from MLBBDex. The public API lists heroes first;
 * each hero detail contains its own skin collection. We deliberately normalize
 * several known presentation-field aliases so missing optional fields do not
 * break the catalogue.
 */
export async function loadMlbbDexSkins(signal?: AbortSignal): Promise<Skin[]> {
  const heroesResponse = await fetch(`${API}/heroes`, { signal, headers: { Accept: 'application/json' } });
  if (!heroesResponse.ok) throw new Error(`MLBBDex heroes: HTTP ${heroesResponse.status}`);
  const heroPayload = unwrap(await heroesResponse.json());
  const heroes = asArray(heroPayload);
  if (!heroes.length) throw new Error('Daftar hero MLBBDex kosong atau format respons berubah.');

  const details: Skin[][] = new Array(heroes.length);
  const detailController = new AbortController();
  const relayAbort = () => detailController.abort(signal?.reason);
  if (signal?.aborted) relayAbort();
  else signal?.addEventListener('abort', relayAbort, { once: true });
  let cursor = 0;
  const worker = async () => {
    while (cursor < heroes.length) {
      const index = cursor++;
      const hero = asRecord(heroes[index]);
      const slug = firstString(hero.slug, hero.id, hero.key, hero.name);
      const heroName = firstString(hero.name, hero.heroName, hero.title);
      if (!slug || !heroName) {
        throw new Error(`Data hero MLBBDex ke-${index + 1} tidak memiliki slug atau nama.`);
      }

      const response = await fetch(`${API}/heroes/${encodeURIComponent(slug)}`, {
        signal: detailController.signal,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`Detail hero ${heroName} gagal dimuat (HTTP ${response.status}).`);
      }

      const payload = asRecord(unwrap(await response.json()));
      const detailHero = asRecord(payload.hero ?? payload);
      const resolvedHeroName = firstString(detailHero.name, detailHero.heroName, heroName);
      const rawSkinValue = payload.skins ?? detailHero.skins ?? asRecord(payload.data).skins;
      if (!Array.isArray(rawSkinValue)) {
        throw new Error(`Struktur daftar skin untuk ${heroName} tidak dikenali.`);
      }
      const rawSkins = asArray(rawSkinValue);
      // MLBBDex menyimpan URL artwork pada images.skins dengan skin ID sebagai key,
      // bukan sebagai properti image di setiap objek skin.
      const skinImages = asRecord(asRecord(payload.images ?? detailHero.images).skins);
      const illustrations = asRecord(payload.illustrations ?? detailHero.illustrations);
      details[index] = rawSkins.flatMap((rawSkin, skinIndex) => {
        const skin = asRecord(rawSkin);
        const skinName = firstString(skin.name, skin.skinName, skin.title);
        if (!skinName) return [];
        // Pisahkan rarity (tingkat kelangkaan) dari tag/series (kelompok skin).
        const rarity = firstString(skin.rarity, skin.tier) || 'Unclassified';
        const tag = firstString(skin.label, skin.tag, skin.series) || rarity;
        const id = firstString(skin.id, skin.slug, skin.key) || `${slug}-${slugify(skinName)}-${skinIndex}`;
        const imagePath = firstString(
          skin.artwork, skin.image, skin.imageUrl, skin.splash, skin.splashArt,
          skin.cover, skin.portrait, skin.icon, skinImages[id], illustrations[skinName],
        );
        const imageUrl = assetUrl(imagePath);
        return [{ id, heroName: resolvedHeroName, skinName, rarity, tag, imageUrl }];
      });
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(6, heroes.length) }, () => worker()));
  } catch (error) {
    detailController.abort();
    throw error;
  } finally {
    signal?.removeEventListener('abort', relayAbort);
  }

  const unique = new Map<string, Skin>();
  for (const skin of details.flat()) unique.set(skin.id, skin);
  const result = [...unique.values()].sort((a, b) => a.heroName.localeCompare(b.heroName) || a.skinName.localeCompare(b.skinName));
  if (!result.length) throw new Error('Data skin belum ditemukan pada respons detail hero MLBBDex.');
  return result;
}
