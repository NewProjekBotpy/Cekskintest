/** Draf poster disimpan sementara per tab; tidak ada data login atau password akun. */
export type DraftSkin = {
  key: string;
  heroName: string;
  skinName: string;
  rarity: string;
  tag: string;
  imageUrl: string;
  source: 'ocr' | 'manual';
};

export type PosterDraft = {
  profile: 'DEMO';
  frameId: string;
  title: string;
  price: string;
  contact: string;
  note: string;
  skins: DraftSkin[];
};

const DRAFT_KEY = 'nxe-poster-draft';

export function loadDraft(): PosterDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const draft = value as Partial<PosterDraft>;
    if (typeof draft.frameId !== 'string' || typeof draft.title !== 'string' || !Array.isArray(draft.skins)) return null;
    const skins = draft.skins.flatMap((item): DraftSkin[] => {
      if (!item || typeof item !== 'object') return [];
      const skin = item as Partial<DraftSkin>;
      if (typeof skin.key !== 'string' || typeof skin.heroName !== 'string' || typeof skin.skinName !== 'string') return [];
      return [{
        key: skin.key,
        heroName: skin.heroName,
        skinName: skin.skinName,
        rarity: typeof skin.rarity === 'string' ? skin.rarity : 'Unclassified',
        tag: typeof skin.tag === 'string' ? skin.tag : 'Unclassified',
        imageUrl: typeof skin.imageUrl === 'string' && !skin.imageUrl.includes('..') && (/^https:\/\//i.test(skin.imageUrl) || /^\/images\/[a-z0-9._/-]+$/i.test(skin.imageUrl)) ? skin.imageUrl : '',
        source: skin.source === 'manual' ? 'manual' : 'ocr',
      }];
    });
    return {
      profile: 'DEMO',
      frameId: draft.frameId,
      title: draft.title.slice(0, 48),
      price: typeof draft.price === 'string' ? draft.price.replace(/\D/g, '').slice(0, 10) : '',
      contact: typeof draft.contact === 'string' ? draft.contact.slice(0, 40) : '',
      note: typeof draft.note === 'string' ? draft.note.slice(0, 160) : '',
      skins: skins.slice(0, 50),
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: PosterDraft): boolean {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}
