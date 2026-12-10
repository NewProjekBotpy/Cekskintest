export type MlbbStalkResponse = {
  profil: {
    nickname: string;
    userId: number;
    zoneId: number;
    level: { celestialLevel: number; totalLevel: number; display: string };
    region: { countryCode: string; display: string };
    rankSekarang: { display: string; name: string; division: string | null; stars: number | null; level: number };
    rankTertinggi: { display: string; name: string; division: string | null; stars: number | null; level: number };
    creditScore: number;
    bio: string;
    sosial: { followers: number; following: number; likes: number; popularitasLive: number; watchers: number };
    loginTerakhir: { timestamp: number; iso: string; wib: string };
  };
  koleksiHeroDanSkin: {
    totalHero: number;
    totalSkin: number;
    collector: { level: number; tier: string; points: number; skinLevel: number; skinPoints: number; cosmeticPoints: number; heroSetLengkap: number; skinSeriesLengkap: number };
    rincianKoleksi: { skinDasar: number; paintedSkin: number; koleksiSkin: number; koleksiLuarPertandingan: number; koleksiDalamPertandingan: number };
    tierSkin: Record<string, number>;
    estimasiNilai: { diamond: number; rupiah: number };
  };
  statistikKarier: {
    totalMatch: number; win: number; lose: number; winRate: number; mvp: number; loseMvp: number;
    multiKill: { savage: number; maniac: number; triple: number; double: number; legendary: number };
    rataRata: { kda: number | null; teamfight: number | null; gold: number; heroDmg: number; taken: number; turret: number };
  };
  winRatePerMode: unknown[];
  matchTerakhir: unknown[];
  totalHeroDimainkan: number;
  daftarHero: unknown[];
};

export async function fetchMlbbProfile(userId: string, zoneId: string, signal?: AbortSignal): Promise<MlbbStalkResponse> {
  const id = userId.trim();
  const zone = zoneId.trim();
  if (!/^\d+$/.test(id) || !/^\d+$/.test(zone)) throw new Error('User ID dan Zone ID harus berupa angka.');
  const url = new URL('https://api.sansekai.my.id/api/mlbb/stalk');
  url.searchParams.set('userId', id);
  url.searchParams.set('zoneId', zone);
  const response = await fetch(url.toString(), { method: 'GET', headers: { accept: 'application/json' }, signal });
  if (response.status === 429) throw new Error('Batas permintaan API tercapai. Tunggu sekitar satu menit lalu coba lagi.');
  if (!response.ok) throw new Error(`API MLBB gagal (HTTP ${response.status}).`);
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error('API profil mengirim respons yang bukan JSON. Coba lagi beberapa saat.');
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Respons API profil tidak valid.');
  }

  const payload = data as Record<string, unknown>;
  const isRecord = (value: unknown): value is Record<string, unknown> =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  const sections = ['profil', 'koleksiHeroDanSkin', 'statistikKarier'] as const;
  const hasAnySection = sections.some((key) => isRecord(payload[key]));

  if (!hasAnySection) {
    const message = typeof payload.message === 'string' ? payload.message : '';
    throw new Error(message || 'API tidak mengembalikan data profil, koleksi, atau statistik untuk akun ini.');
  }

  // Tiap kelompok bersifat independen: satu bagian yang kosong tidak membatalkan bagian lain.
  return {
    ...payload,
    profil: isRecord(payload.profil) ? payload.profil : undefined,
    koleksiHeroDanSkin: isRecord(payload.koleksiHeroDanSkin) ? payload.koleksiHeroDanSkin : undefined,
    statistikKarier: isRecord(payload.statistikKarier) ? payload.statistikKarier : undefined,
  } as unknown as MlbbStalkResponse;
}
