export type MlbbStalkResponse = {
  profil?: {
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
  koleksiHeroDanSkin?: {
    totalHero: number;
    totalSkin: number;
    collector: { level: number; tier: string; points: number; skinLevel: number; skinPoints: number; cosmeticPoints: number; heroSetLengkap: number; skinSeriesLengkap: number };
    rincianKoleksi: { skinDasar: number; paintedSkin: number; koleksiSkin: number; koleksiLuarPertandingan: number; koleksiDalamPertandingan: number };
    tierSkin: Record<string, number>;
    estimasiNilai: { diamond: number; rupiah: number };
  };
  statistikKarier?: {
    totalMatch: number; win: number; lose: number; winRate: number; mvp: number; loseMvp: number;
    multiKill: { savage: number; maniac: number; triple: number; double: number; legendary: number };
    rataRata: { kda: number | null; teamfight: number | null; gold: number; heroDmg: number; taken: number; turret: number };
  };
  winRatePerMode: unknown[];
  matchTerakhir: unknown[];
  totalHeroDimainkan: number;
  daftarHero: unknown[];
};

let profileRequestSequence = 0;

export async function fetchMlbbProfile(userId: string, zoneId: string, signal?: AbortSignal): Promise<MlbbStalkResponse> {
  const id = userId.trim();
  const zone = zoneId.trim();

  if (!/^\d+$/.test(id) || !/^\d+$/.test(zone)) {
    throw new Error('User ID dan Zone ID harus berupa angka.');
  }

  // Same-origin Vercel rewrite avoids browser CORS restrictions on the upstream API.
  const url = new URL('/api/mlbb-profile', window.location.origin);
  url.searchParams.set('userId', id);
  url.searchParams.set('zoneId', zone);
  // Pastikan setiap lookup memakai URL unik agar cache perantara tidak
  // mengembalikan profil dari permintaan ID/server sebelumnya.
  profileRequestSequence += 1;
  url.searchParams.set('_request', `${Date.now()}-${profileRequestSequence}`);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 25000);
  const forwardAbort = () => controller.abort(signal?.reason);
  if (signal?.aborted) forwardAbort();
  else signal?.addEventListener('abort', forwardAbort, { once: true });

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        accept: 'application/json',
        'cache-control': 'no-cache, no-store, max-age=0',
        pragma: 'no-cache',
      },
      signal: controller.signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(signal?.aborted ? 'Permintaan profil dibatalkan.' : 'Layanan profil terlalu lama merespons (timeout 25 detik).');
    }
    if (error instanceof TypeError) {
      throw new Error('Tidak dapat menghubungi layanan profil. Periksa koneksi atau coba beberapa saat lagi.');
    }
    throw new Error(error instanceof Error ? error.message : 'Gagal menghubungi layanan profil.');
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', forwardAbort);
  }

  const raw = await response.text();
  let data: unknown = null;
  if (raw) {
    try {
      data = JSON.parse(raw) as unknown;
    } catch {
      if (!response.ok) {
        throw new Error(`Layanan profil membalas HTTP ${response.status} dengan respons yang tidak dapat dibaca.`);
      }
      throw new Error('Layanan profil mengirim respons yang bukan JSON.');
    }
  }

  const isRecord = (value: unknown): value is Record<string, unknown> =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value);

  const errorMessage = isRecord(data) && typeof data.message === 'string'
    ? data.message
    : isRecord(data) && typeof data.error === 'string'
      ? data.error
      : '';

  if (response.status === 429) {
    throw new Error('Batas permintaan API tercapai. Tunggu sekitar satu menit lalu coba lagi.');
  }
  if (response.status === 404 || response.status === 405) {
    throw new Error(`Endpoint profil tidak tersedia (HTTP ${response.status}). Admin API perlu memperbarui rutenya.`);
  }
  if (!response.ok) {
    throw new Error(errorMessage || `Layanan profil gagal (HTTP ${response.status}).`);
  }
  if (!isRecord(data)) {
    throw new Error('Respons layanan profil kosong atau tidak valid.');
  }

  // Beberapa gateway membungkus data di dalam data/result/content.
  let payload: Record<string, unknown> = data;
  const sections = ['profil', 'koleksiHeroDanSkin', 'statistikKarier'] as const;
  const hasProfileSection = (value: Record<string, unknown>) =>
    sections.some((key) => isRecord(value[key]));

  for (let depth = 0; depth < 3 && !hasProfileSection(payload); depth += 1) {
    const nested = payload.data ?? payload.result ?? payload.content ?? payload.response;
    if (!isRecord(nested)) break;
    payload = nested;
  }

  if (payload.success === false || payload.status === false || payload.status === 'error') {
    throw new Error(typeof payload.message === 'string' ? payload.message : 'Layanan profil menolak permintaan akun ini.');
  }

  if (!hasProfileSection(payload)) {
    throw new Error(typeof payload.message === 'string'
      ? payload.message
      : 'Format respons tidak berisi data profil, koleksi, atau statistik MLBB.');
  }

  return {
    ...payload,
    profil: isRecord(payload.profil) ? payload.profil : undefined,
    koleksiHeroDanSkin: isRecord(payload.koleksiHeroDanSkin) ? payload.koleksiHeroDanSkin : undefined,
    statistikKarier: isRecord(payload.statistikKarier) ? payload.statistikKarier : undefined,
  } as unknown as MlbbStalkResponse;
}
