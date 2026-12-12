import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, ReactNode } from 'react';
import { useLocation } from 'wouter';
import type { Skin } from '@workspace/api-client-react';
import {
  ArrowLeft,
  Check,
  CircleHelp,
  ChevronDown,
  ChevronUp,
  Download,
  ImagePlus,
  Loader2,
  Plus,
  ScanText,
  Trash2,
  X,
} from 'lucide-react';
import MlbbProfileHeader from '@/features/profile/components/mlbb-profile-header';
import ProfileLookupCard from '@/features/profile/components/profile-lookup-card';
import { localSkins } from '@/features/catalog/data/local-skins';
import { loadMlbbDexSkins } from '@/features/catalog/api/mlbbdex';
import { getSkinTagImage } from '@/features/catalog/data/skin-tags';
import { loadDraft, saveDraft } from '@/features/poster/lib/mlbb-session';
import { fetchMlbbProfile } from '@/features/profile/api/mlbb-stalk';
import type { MlbbStalkResponse } from '@/features/profile/api/mlbb-stalk';
import { composeScreenshotSheet, matchSkins, recognizeCombinedImage } from '@/features/poster/lib/skin-ocr';
import type { ScreenshotSheetLayout } from '@/features/poster/lib/skin-ocr';
import { GOLD_PALETTE, canvasToPng, makePalette, renderPoster } from '@/features/poster/lib/poster-render';
import type { Palette, PosterSkin } from '@/features/poster/lib/poster-render';

/* ------------------------------------------------------------------ */
/* Tipe & data                                                         */
/* ------------------------------------------------------------------ */

type Shot = {
  id: string;
  file: File;
  status: 'menunggu' | 'membaca' | 'selesai' | 'gagal';
  progress: number;
};

type QueuedBatch = {
  id: string;
  count: number;
  file: File | null;
  previewUrl: string;
  status: 'ready' | 'reading' | 'done' | 'error';
  progress: number;
};

type OwnedSkin = {
  key: string;
  heroName: string;
  skinName: string;
  rarity: string;
  tag: string;
  imageUrl: string;
  source: 'ocr' | 'manual';
  checked: boolean;
};


type Frame = { id: string; label: string; color: string; shadow: string; palette: Palette };

const FRAMES: Frame[] = [
  { id: 'gold', label: 'Emas', color: '#f6c445', shadow: '#7a5a05', palette: GOLD_PALETTE },
  { id: 'emerald', label: 'Emerald', color: '#26d45f', shadow: '#005b2e', palette: makePalette('#26d45f') },
  { id: 'crimson', label: 'Crimson', color: '#ef4444', shadow: '#7a1414', palette: makePalette('#ef4444') },
  { id: 'violet', label: 'Violet', color: '#a78bfa', shadow: '#4c2a9e', palette: makePalette('#a78bfa') },
  { id: 'cyan', label: 'Cyan', color: '#22d3ee', shadow: '#0e5a6b', palette: makePalette('#22d3ee') },
  { id: 'rose', label: 'Rose', color: '#f472b6', shadow: '#8a1f55', palette: makePalette('#f472b6') },
];

const MAX_SHOTS = 12;
const uid = () => Math.random().toString(36).slice(2, 10);

// Urutan koleksi poster: tier tertinggi lebih dahulu. Nilai tak dikenal
// ditempatkan paling akhir; urutan skin dalam tier yang sama tetap stabil.
const SKIN_TIER_ORDER = ['legend', 'collector', 'collaboration', 'epic', 'special', 'elite', 'basic'];
const skinTierRank = (rarity: string) => {
  const value = rarity.toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
  const aliases: Record<string, string> = {
    legendary: 'legend',
    collab: 'collaboration',
    limitedcollaboration: 'collaboration',
    normal: 'basic',
    standard: 'basic',
  };
  const tier = aliases[value] ?? value;
  const index = SKIN_TIER_ORDER.indexOf(tier);
  return index < 0 ? SKIN_TIER_ORDER.length : index;
};

/* ------------------------------------------------------------------ */
/* Halaman                                                             */
/* ------------------------------------------------------------------ */

export default function PreparePage() {
  const [, navigate] = useLocation();
  const [initialDraft] = useState(() => loadDraft());
  const [shots, setShots] = useState<Shot[]>([]);
  const [queuedBatches, setQueuedBatches] = useState<QueuedBatch[]>([]);
  const [owned, setOwned] = useState<OwnedSkin[]>(() => initialDraft?.skins.map((skin) => ({ ...skin, checked: true })) ?? []);
  const [catalog, setCatalog] = useState<Skin[]>(localSkins);
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [catalogError, setCatalogError] = useState('');
  const [catalogRetry, setCatalogRetry] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [combinedFile, setCombinedFile] = useState<File | null>(null);
  const [combinedFileKey, setCombinedFileKey] = useState('');
  const [combinedPreviewUrl, setCombinedPreviewUrl] = useState('');
  const [combinedLayout, setCombinedLayout] = useState<ScreenshotSheetLayout | null>(null);
  const [preparingPreview, setPreparingPreview] = useState(false);
  const [uploadPreviewOpen, setUploadPreviewOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [frameId, setFrameId] = useState(() => initialDraft && FRAMES.some((frame) => frame.id === initialDraft.frameId) ? initialDraft.frameId : FRAMES[0].id);
  const [manualHero, setManualHero] = useState('');
  const [manualSkin, setManualSkin] = useState('');
  const [title, setTitle] = useState(() => initialDraft?.title ?? '');
  const [price, setPrice] = useState(() => initialDraft?.price ?? '');
  const [contact, setContact] = useState(() => initialDraft?.contact ?? '');
  const [note, setNote] = useState(() => initialDraft?.note ?? '');
  const [notice, setNotice] = useState('');
  const [exporting, setExporting] = useState(false);
  const [profileUserId, setProfileUserId] = useState('');
  const [profileZoneId, setProfileZoneId] = useState('');
  const [mlbbProfile, setMlbbProfile] = useState<MlbbStalkResponse | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [showProfileSkinArts, setShowProfileSkinArts] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const queuedBatchesRef = useRef<QueuedBatch[]>([]);
  queuedBatchesRef.current = queuedBatches;
  useEffect(() => () => queuedBatchesRef.current.forEach((batch) => {
    if (batch.previewUrl) URL.revokeObjectURL(batch.previewUrl);
  }), []);

  // Buat satu contact sheet untuk ditinjau. OCR baru boleh berjalan setelah
  // pengguna mengonfirmasi file gabungan yang persis sama dengan preview.
  const shotIdsKey = shots.map((shot) => shot.id).join('|');
  useEffect(() => {
    let cancelled = false;
    let previewUrl = '';
    setCombinedFile(null);
    setCombinedFileKey('');
    setCombinedPreviewUrl('');
    setCombinedLayout(null);
    if (!shots.length) {
      setPreparingPreview(false);
      return;
    }
    setPreparingPreview(true);
    composeScreenshotSheet(shots.map((shot) => shot.file))
      .then((sheet) => {
        if (cancelled) return;
        previewUrl = URL.createObjectURL(sheet.file);
        setCombinedFile(sheet.file);
        setCombinedLayout({ width: sheet.width, height: sheet.height, tiles: sheet.tiles });
        setCombinedFileKey(shotIdsKey);
        setCombinedPreviewUrl(previewUrl);
      })
      .catch((error) => {
        if (!cancelled) setNotice(error instanceof Error ? error.message : 'Gagal membuat preview gabungan.');
      })
      .finally(() => {
        if (!cancelled) setPreparingPreview(false);
      });
    return () => {
      cancelled = true;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  // File berubah hanya saat screenshot ditambah atau dihapus, bukan saat progres OCR berubah.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shotIdsKey]);

  // Ambil katalog penuh dari MLBBDex; sampel lokal hanya fallback bila API gagal.
  useEffect(() => {
    const controller = new AbortController();
    setCatalogStatus('loading');
    setCatalogError('');
    loadMlbbDexSkins(controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setCatalog(items);
        setCatalogStatus('live');
        setCatalogError('');
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setCatalog(localSkins);
        setCatalogStatus('fallback');
        setCatalogError(error instanceof Error ? error.message : 'Kesalahan jaringan tidak diketahui.');
      });
    return () => controller.abort();
  }, [catalogRetry]);

  const frame = FRAMES.find((f) => f.id === frameId) ?? FRAMES[0];
  const selectedSkins = owned.filter((s) => s.checked);
  const profileSkinArts = selectedSkins
    .filter((skin) => Boolean(skin.imageUrl))
    .slice(0, 3)
    .map((skin) => skin.imageUrl);
  const sortedPosterSkins = useMemo(
    () => selectedSkins
      .map((skin, index) => ({ skin, index }))
      .sort((a, b) => skinTierRank(a.skin.rarity) - skinTierRank(b.skin.rarity) || a.index - b.index)
      .map(({ skin }) => skin),
    [owned],
  );
  const posterSkins = useMemo<PosterSkin[]>(
    () => sortedPosterSkins.slice(0, 50).map(({ key, heroName, skinName, imageUrl }) => ({ key, heroName, skinName, imageUrl })),
    [sortedPosterSkins],
  );
  const profileForPoster = mlbbProfile?.profil;
  const posterOptions = {
    skins: posterSkins,
    player: profileForPoster ? {
      nickname: profileForPoster.nickname ?? '',
      userId: profileForPoster.userId ?? 0,
      zoneId: profileForPoster.zoneId ?? 0,
      rank: profileForPoster.rankSekarang?.display ?? '—',
      level: profileForPoster.level?.display ?? '—',
      region: profileForPoster.region?.display ?? '—',
    } : undefined,
    palette: frame.palette,
    contact,
    title,
    price,
    allowTainted: true,
  };
  const queuedScreenshotCount = queuedBatches.reduce((total, batch) => total + batch.count, 0);

  const readProfile = async (): Promise<boolean> => {
    if (profileLoading) return false;
    const userId = profileUserId.trim();
    const zoneId = profileZoneId.trim();
    if (!/^\d+$/.test(userId) || !/^\d+$/.test(zoneId)) {
      setProfileError('Isi User ID dan Zone ID dengan angka sebelum memuat profil.');
      return false;
    }
    setProfileLoading(true);
    setProfileError('');
    // Jangan biarkan data akun lama tertinggal saat ID yang berbeda sedang dimuat.
    setMlbbProfile(null);
    try {
      const result = await fetchMlbbProfile(userId, zoneId);
      setMlbbProfile(result);
      return true;
    } catch (error) {
      setMlbbProfile(null);
      setProfileError(error instanceof Error ? error.message : 'Gagal membaca profil MLBB.');
      return false;
    } finally {
      setProfileLoading(false);
    }
  };

  /* ---------------- upload ---------------- */

  const addFiles = (list: FileList | File[]) => {
    if (scanning) return;
    const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
    const candidates = Array.from(list);
    const images = candidates.filter((file) => allowedTypes.has(file.type));
    if (!images.length) {
      setNotice('Format tidak didukung. Gunakan PNG, JPG, atau WEBP.');
      return;
    }
    const oversized = images.filter((file) => file.size > 15 * 1024 * 1024);
    if (oversized.length) {
      setNotice('Ukuran setiap screenshot maksimal 15 MB. Gambar yang terlalu besar tidak ditambahkan.');
    }
    const accepted = images.filter((file) => file.size <= 15 * 1024 * 1024);
    if (!accepted.length) return;
    const room = MAX_SHOTS - shots.length;
    if (room <= 0) {
      setNotice(`Maksimal ${MAX_SHOTS} screenshot.`);
      return;
    }
    const next: Shot[] = accepted.slice(0, room).map((file) => ({
      id: uid(),
      file,
      status: 'menunggu',
      progress: 0,
    }));
    setShots((prev) => [...prev, ...next]);
    setUploadPreviewOpen(true);
    if (accepted.length > room) setNotice(`Hanya ${room} gambar yang ditambahkan (batas ${MAX_SHOTS}).`);
    else if (!oversized.length && candidates.length > images.length) setNotice('File selain PNG, JPG, atau WEBP diabaikan.');
    else if (!oversized.length) setNotice('');
  };

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(e.target.files);
    e.target.value = '';
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const removeShot = (id: string) => {
    setShots((prev) => prev.filter((shot) => shot.id !== id));
    if (shots.length <= 1) setUploadPreviewOpen(false);
  };

  // Simpan setiap kumpulan sebagai SATU file gabungan pada area antrean upload.
  // File screenshot asli dilepas setelah masuk antrean; OCR dijalankan hanya per batch.
  const addCombinedBatch = () => {
    if (!shots.length || !combinedFile || combinedFileKey !== shotIdsKey || !combinedLayout || preparingPreview || scanning) return;
    const batch: QueuedBatch = {
      id: uid(),
      count: shots.length,
      file: combinedFile,
      previewUrl: URL.createObjectURL(combinedFile),
      status: 'ready',
      progress: 0,
    };
    setQueuedBatches((prev) => [...prev, batch]);
    setShots([]);
    setUploadPreviewOpen(false);
    setNotice(`${batch.count} screenshot ditambahkan sebagai satu gambar gabungan. Tekan “Buat poster” pada batch saat siap.`);
  };

  const removeQueuedBatch = (id: string) => {
    const target = queuedBatches.find((batch) => batch.id === id);
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    setQueuedBatches((prev) => prev.filter((batch) => batch.id !== id));
  };

  /* ---------------- OCR ---------------- */

  const runScan = async (batchId: string) => {
    const batch = queuedBatches.find((item) => item.id === batchId);
    const batchFile = batch?.file;
    if (!batch || !batchFile || scanning || batch.status === 'done') return;
    if (catalogStatus !== 'live') {
      setNotice(catalogStatus === 'loading'
        ? 'Katalog lengkap masih dimuat. Batch tetap tersimpan dan bisa dibaca setelah katalog siap.'
        : `Katalog lengkap belum tersedia: ${catalogError || 'koneksi API gagal'}. Batch tetap aman di antrean; muat ulang halaman setelah koneksi pulih.`);
      return;
    }

    setScanning(true);
    setQueuedBatches((prev) => prev.map((item) => item.id === batchId ? { ...item, status: 'reading', progress: 0 } : item));
    setNotice('');
    try {
      // Setiap klik membaca tepat SATU file gabungan. Batch lain menunggu di antrean.
      const text = await recognizeCombinedImage(batchFile, (progress) => {
        setQueuedBatches((prev) => prev.map((item) => item.id === batchId ? { ...item, progress } : item));
      });
      const result = matchSkins(text, catalog);
      const knownIds = new Set(owned.map((item) => item.key));
      const added = result.matches
        .filter((match) => !knownIds.has(match.id))
        .map<OwnedSkin>((match) => ({
          key: match.id,
          heroName: match.heroName,
          skinName: match.skinName,
          rarity: match.rarity,
          tag: match.tag,
          imageUrl: match.imageUrl,
          source: 'ocr',
          checked: false,
        }));
      if (added.length) setOwned((prev) => {
        const existing = new Set(prev.map((item) => item.key));
        return [...prev, ...added.filter((item) => !existing.has(item.key))];
      });
      setQueuedBatches((prev) => prev.map((item) => item.id === batchId
        ? { ...item, status: 'done', progress: 1, file: null, previewUrl: '' }
        : item));
      URL.revokeObjectURL(batch.previewUrl);
      setNotice(result.matches.length
        ? `Batch selesai. Ditemukan ${result.matches.length} kandidat skin dari ${batch.count} screenshot. Batch berikutnya belum diproses.`
        : 'Batch selesai, tetapi belum ada pasangan nama hero dan skin yang cocok. Periksa kualitas screenshot.');
    } catch (error) {
      setQueuedBatches((prev) => prev.map((item) => item.id === batchId ? { ...item, status: 'error' } : item));
      setNotice(error instanceof Error ? `Pembuatan poster gagal: ${error.message}` : 'Poster gagal dibuat. Gambar tetap tersimpan agar bisa dicoba lagi.');
    } finally {
      setScanning(false);
    }
  };

  /* ---------------- daftar skin ---------------- */

  const toggleSkin = (key: string) => {
    const target = owned.find((skin) => skin.key === key);
    if (target && !target.checked && selectedSkins.length >= 50) {
      setNotice('Poster memiliki maksimal 50 slot. Lepas pilihan lain sebelum menambahkan skin.');
      return;
    }
    setOwned((prev) => prev.map((skin) => (skin.key === key ? { ...skin, checked: !skin.checked } : skin)));
  };
  const removeSkin = (key: string) => setOwned((prev) => prev.filter((s) => s.key !== key));
  const setAll = (checked: boolean) => {
    let count = 0;
    setOwned((prev) => prev.map((skin) => {
      if (!checked) return { ...skin, checked: false };
      const choose = count < 50;
      if (choose) count += 1;
      return { ...skin, checked: choose };
    }));
    if (checked && owned.length > 50) setNotice('Maksimal 50 skin dipilih; sisanya tetap tidak terpilih.');
  };

  const addManual = (hero: string, skin: string) => {
    const heroName = hero.trim();
    const skinName = skin.trim();
    if (!skinName) return;
    const normalizeName = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
    const normalizedHero = normalizeName(heroName || 'Hero');
    const normalizedSkin = normalizeName(skinName);
    const key = `manual-${normalizedHero.replace(/ /g, '-')}-${normalizedSkin.replace(/ /g, '-')}`;
    const existing = owned.find((item) => normalizeName(item.heroName) === normalizedHero && normalizeName(item.skinName) === normalizedSkin);
    if (existing) {
      if (!existing.checked && selectedSkins.length >= 50) {
        setNotice('Poster memiliki maksimal 50 slot. Lepas pilihan lain sebelum menambahkan skin.');
        return;
      }
      setOwned((prev) => prev.map((item) => item.key === existing.key ? { ...item, checked: true } : item));
      setNotice('Skin yang sama sudah ada; pilihan diaktifkan kembali.');
      return;
    }
    if (selectedSkins.length >= 50) {
      setNotice('Poster memiliki maksimal 50 slot. Lepas pilihan lain sebelum menambahkan skin.');
      return;
    }
    setOwned((prev) => [...prev, { key, heroName: heroName || 'Hero', skinName, rarity: 'Unclassified', tag: 'Manual', imageUrl: '', source: 'manual', checked: true }]);
  };

  const submitManual = () => {
    if (!manualSkin.trim()) return;
    addManual(manualHero, manualSkin);
    setManualHero('');
    setManualSkin('');
  };

  /* ---------------- draf ---------------- */

  const checklist = [
    { label: 'Profil demo siap', done: true },
    { label: 'Daftar skin tersedia', done: owned.length > 0 },
    { label: 'Skin terbaca / dipilih', done: selectedSkins.length > 0 },
    { label: 'Bingkai poster dipilih', done: true },
    { label: 'Judul poster diisi', done: title.trim().length > 0 },
  ];
  const ready = checklist.every((c) => c.done);

  const exportPosterPng = async () => {
    if (exporting) return;
    setExporting(true);
    setNotice('');
    try {
      const canvas = document.createElement('canvas');
      // Ekspor memakai mesin render yang sama dengan preview (1080 × 1920).
      const report = await renderPoster(canvas, { ...posterOptions, allowTainted: false }, 1);
      const blob = await canvasToPng(canvas);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'nxe-skinpost-poster.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setNotice(report.failed
        ? `Poster PNG dibuat, tetapi ${report.failed} gambar skin gagal dimuat (diganti placeholder). Periksa koneksi lalu ekspor ulang.`
        : 'Poster PNG berhasil dibuat. Periksa folder unduhan perangkatmu.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Ekspor PNG gagal. Periksa koneksi dan artwork katalog.');
    } finally {
      setExporting(false);
    }
  };

  const saveAndContinue = () => {
    const ok = saveDraft({
      profile: 'DEMO',
      frameId,
      title,
      price,
      contact,
      note,
      skins: selectedSkins.map(({ key, heroName, skinName, rarity, tag, imageUrl, source }) => ({
        key,
        heroName,
        skinName,
        rarity,
        tag,
        // blob: URL hanya berlaku di sesi ini, jadi hanya gambar katalog yang disimpan
        imageUrl: imageUrl.startsWith('blob:') ? '' : imageUrl,
        source,
      })),
    });
    setNotice(ok ? 'Draf persiapan tersimpan sementara di sesi browser ini.' : 'Draf belum bisa disimpan di browser ini.');
  };


  // Poster selalu memakai pilihan pengguna. Slot yang belum terisi dibiarkan kosong.
  const isDemoPoster = selectedSkins.length === 0;

  return (
    <main className="page-grain min-h-[100dvh] bg-[#0a0a0a] text-[#fafafa]">
      <header className="relative z-10 mx-auto flex max-w-[1100px] items-center justify-between px-5 py-5 md:px-10">
        <button type="button" onClick={() => navigate('/')} className="inline-flex items-center gap-2 text-sm font-bold text-[#b3b3b3] transition hover:text-[#26d45f]" data-testid="button-back-home">
          <ArrowLeft size={16} /> Beranda
        </button>
        <span className="display-font text-[20px] font-extrabold tracking-[-1px]">NXE<span className="text-[#26d45f]"> SkinPost</span></span>
      </header>

      <div className="mx-auto max-w-[1100px] space-y-14 px-5 pb-24 pt-4 md:px-10">
        {/* ============ 1. PROFIL AKUN MLBB ============ */}
        <section className="profile-page-section" aria-labelledby="sec-profil">
          <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">01 / PROFIL AKUN</p>
          <h1 id="sec-profil" className="display-font mt-3 text-[20px] font-extrabold leading-none tracking-[-.05em]">Persiapan poster</h1>
          <div className="relative flex w-full flex-col items-stretch">
            <ProfileLookupCard
              userId={profileUserId}
              zoneId={profileZoneId}
              onUserIdChange={(value) => {
                setProfileUserId(value);
                setProfileError('');
                setMlbbProfile(null);
              }}
              onZoneIdChange={(value) => {
                setProfileZoneId(value);
                setProfileError('');
                setMlbbProfile(null);
              }}
              onRead={readProfile}
              loading={profileLoading}
              error={profileError}
            />
            <MlbbProfileHeader
              userId={profileUserId}
              zoneId={profileZoneId}
              profile={mlbbProfile}
              skinArts={showProfileSkinArts ? profileSkinArts : []}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowProfileSkinArts((visible) => !visible)}
            disabled={profileSkinArts.length === 0}
            className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#26d45f]/30 bg-[#26d45f]/[0.08] px-4 py-2 text-xs font-bold text-[#75e39a] transition hover:bg-[#26d45f]/[0.15] disabled:cursor-not-allowed disabled:opacity-45"
            aria-pressed={showProfileSkinArts}
            data-testid="toggle-profile-skin-arts"
          >
            <ImagePlus size={15} />
            {showProfileSkinArts ? 'Sembunyikan 3 Art Skin' : 'Tampilkan 3 Art Skin'}
            <span className="text-[10px] text-[#9bb9a6]">({profileSkinArts.length}/3)</span>
          </button>
          <ProfileCard profile={mlbbProfile} skinCount={selectedSkins.length} />
          <p className="mt-3 text-[11px] leading-5 text-[#8c8c8c]">{catalogStatus === 'loading' ? 'Memuat katalog skin…' : catalogStatus === 'live' ? `Katalog MLBBDex aktif: ${catalog.length.toLocaleString('id-ID')} skin.` : 'API katalog tidak terjangkau; memakai katalog contoh sementara.'} Artwork dan data katalog dimuat dari <a href="https://mlbbdex.com/id/api-doc" target="_blank" rel="noreferrer" className="text-[#26d45f] underline">API MLBB Dex</a>. Data teks bersumber dari Mobile Legends Wiki (CC BY-SA); artwork dan nama skin tetap milik Moonton/pemegang hak terkait.</p>
          <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-[#8c8c8c]">
            <CircleHelp size={13} className="mt-0.5 shrink-0" />
            Profil dibaca dari API Sansekai setelah tombol Baca Profil ditekan. API menerapkan batas permintaan; hindari menekan berulang kali.
          </p>
        </section>

        {/* ============ 2. UPLOAD SCREENSHOT ============ */}
        <section aria-labelledby="sec-upload">
          <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">02 / SCREENSHOT SKIN</p>
          <h2 id="sec-upload" className="display-font mt-3 text-2xl font-bold tracking-[-.04em] md:text-4xl">Unggah screenshot skin yang kamu punya</h2>
          <p className="mt-3 max-w-[560px] text-sm leading-6 text-[#b3b3b3]">
            Buka MLBB → Shop / Koleksi Skin, lalu screenshot halaman yang menampilkan skin <strong className="text-[#fafafa]">yang dimiliki</strong>. Unggah beberapa gambar sekaligus.
          </p>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`mt-6 rounded-[22px] border-2 border-dashed p-3 transition sm:p-4 ${dragging ? 'border-[#26d45f] bg-[#134d37]' : 'border-[#005b2e] bg-[#141414]'}`}
            data-testid="dropzone-screenshots"
          >
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={scanning || shots.length > 0}
              className="flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-[16px] px-5 py-8 text-center transition hover:bg-[#1a211b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[#26d45f] text-[#0a0a0a]"><ImagePlus size={22} /></span>
              <span className="text-sm font-bold">{shots.length > 0 ? 'Selesaikan batch yang sedang dipilih' : queuedBatches.length > 0 ? 'Tap untuk menambahkan screenshot lagi' : 'Tap untuk pilih gambar, atau seret ke sini'}</span>
              <span className="text-[11px] text-[#8c8c8c]">PNG / JPG / WEBP · maksimal {MAX_SHOTS} gambar per batch</span>
            </button>
            <input id="input-screenshots" ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={onPick} className="sr-only" data-testid="input-screenshots" />

            {queuedBatches.length > 0 && (
              <div className="mt-2 space-y-3 border-t border-[#284333] pt-3" data-testid="screenshot-batch-queue">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-extrabold">Screenshot ditambahkan</h3>
                  <span className="text-[10px] text-[#8c8c8c]">{queuedBatches.length} batch · {queuedScreenshotCount} screenshot</span>
                </div>
                {queuedBatches.map((batch, index) => (
                  <article key={batch.id} className="overflow-hidden rounded-[16px] border border-[#24583a] bg-[#101611]" data-testid={`screenshot-batch-${index + 1}`}>
                    <div className="flex items-center gap-3 p-3">
                      {batch.previewUrl ? (
                        <img src={batch.previewUrl} alt={`Preview gabungan batch ${index + 1}`} className="h-[76px] w-[76px] shrink-0 rounded-lg border border-[#304536] object-cover object-top" />
                      ) : (
                        <div className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-lg border border-[#304536] bg-[#1a241d] text-[#26d45f]"><Check size={24} /></div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold">Batch {index + 1} · {batch.count} screenshot</p>
                        <p className="mt-1 text-[10px] text-[#9ba99f]">
                          {batch.status === 'ready' ? 'Siap dibuat · 1 gambar gabungan' : batch.status === 'reading' ? `Poster sedang dibuat · ${Math.round(batch.progress * 100)}%` : batch.status === 'done' ? 'Poster selesai dibuat · file sementara dilepas' : 'Gagal membuat poster · gambar masih tersimpan'}
                        </p>
                        {batch.status === 'reading' && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#26382c]"><div className="h-full rounded-full bg-[#26d45f] transition-all" style={{ width: `${Math.max(3, batch.progress * 100)}%` }} /></div>}
                      </div>
                      <button type="button" onClick={() => removeQueuedBatch(batch.id)} disabled={scanning} aria-label={`Hapus batch ${index + 1}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#3b493e] text-[#aab8ae] hover:bg-[#2b1919] hover:text-[#ef7777] disabled:opacity-40"><Trash2 size={15} /></button>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-[#26382c] px-3 py-2.5">
                      <span className="text-[10px] text-[#77847a]">Dibaca satu batch setiap kali</span>
                      <button
                        type="button"
                        onClick={() => runScan(batch.id)}
                        disabled={scanning || batch.status === 'done' || catalogStatus !== 'live' || !batch.file}
                        className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#187b3d] bg-[#26d45f] px-3 py-2 text-[11px] font-extrabold text-[#08140b] disabled:cursor-not-allowed disabled:opacity-40"
                        data-testid={`button-scan-batch-${index + 1}`}
                      >
                        {batch.status === 'reading' ? <Loader2 size={14} className="animate-spin" /> : batch.status === 'done' ? <Check size={14} /> : <ScanText size={14} />}
                        {batch.status === 'done' ? 'Selesai' : batch.status === 'reading' ? 'Membuat…' : batch.status === 'error' ? 'Coba lagi' : catalogStatus === 'loading' ? 'Menunggu katalog' : catalogStatus === 'fallback' ? 'Katalog belum siap' : 'Buat poster'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#303b33] bg-[#111512] px-3 py-2.5">
              <p className="min-w-0 flex-1 text-[10px] leading-4 text-[#9ba99f]">
                {catalogStatus === 'loading'
                  ? 'Menghubungkan katalog skin lengkap…'
                  : catalogStatus === 'live'
                    ? `Katalog siap: ${catalog.length.toLocaleString('id-ID')} skin. Pilih “Buat poster” untuk membuat poster dari satu batch.`
                    : `Katalog belum terhubung: ${catalogError || 'Failed to fetch'}. Periksa koneksi lalu muat ulang halaman.`}
              </p>
              {catalogStatus === 'fallback' && (
                <button type="button" onClick={() => setCatalogRetry((value) => value + 1)} disabled={scanning} className="shrink-0 rounded-lg border border-[#536456] px-2.5 py-2 text-[10px] font-bold text-[#c2d6c6] disabled:opacity-40" data-testid="button-retry-catalog">Coba lagi</button>
              )}
            </div>
          </div>

          {shots.length > 0 && !uploadPreviewOpen && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#005b2e] bg-[#141414] p-4">
              <div>
                <p className="text-sm font-bold">{shots.length} screenshot sedang disusun</p>
                <p className="mt-1 text-[11px] text-[#8c8c8c]">{preparingPreview ? 'Sedang membuat gambar gabungan…' : combinedFile && combinedFileKey === shotIdsKey ? 'Preview gabungan siap ditambahkan ke antrean.' : 'Preview belum siap.'}</p>
              </div>
              <button type="button" onClick={() => setUploadPreviewOpen(true)} disabled={scanning} className="inline-flex items-center gap-2 rounded-xl border border-[#005b2e] px-4 py-2.5 text-xs font-bold text-[#26d45f] transition hover:bg-[#123322] disabled:opacity-50" data-testid="button-review-screenshots">
                <ImagePlus size={15} /> Tinjau / ubah screenshot
              </button>
            </div>
          )}

          {uploadPreviewOpen && shots.length > 0 && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-2 backdrop-blur-sm sm:p-4" data-testid="dialog-screenshot-preview">
              <div role="dialog" aria-modal="true" aria-labelledby="screenshot-preview-title" aria-describedby="screenshot-preview-description" className="flex max-h-[96dvh] w-full max-w-[900px] flex-col overflow-hidden rounded-[20px] border border-[#22583a] bg-[#101411] shadow-[0_24px_100px_rgba(0,0,0,.75)]">
                <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#26382c] px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <h3 id="screenshot-preview-title" className="text-base font-extrabold text-white sm:text-lg">Atur screenshot</h3>
                    <p className="mt-0.5 text-[11px] text-[#9ba99f]">{shots.length} dari {MAX_SHOTS} screenshot · tersusun tanpa jarak</p>
                  </div>
                  <button type="button" onClick={() => setUploadPreviewOpen(false)} disabled={scanning} aria-label="Tutup preview screenshot" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#3a4b40] text-[#d6e2d9] hover:bg-[#26382c] disabled:opacity-40">
                    <X size={18} />
                  </button>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#252825]" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
                  {combinedPreviewUrl && combinedLayout ? (
                    <div className="relative mx-auto w-full max-w-[900px]">
                      <img
                        src={combinedPreviewUrl}
                        alt="Satu gambar gabungan dari seluruh screenshot yang dipilih"
                        className="block h-auto w-full select-none"
                        draggable={false}
                        data-testid="image-combined-preview"
                      />
                      {shots.map((shot, index) => {
                        const tile = combinedLayout.tiles[index];
                        if (!tile) return null;
                        return (
                          <button
                            key={shot.id}
                            type="button"
                            onClick={() => removeShot(shot.id)}
                            disabled={scanning}
                            aria-label={`Hapus screenshot ${index + 1}`}
                            title={`Hapus screenshot ${index + 1}`}
                            style={{
                              left: `calc(${((tile.x + tile.width) / combinedLayout.width) * 100}% - 30px)`,
                              top: `calc(${(tile.y / combinedLayout.height) * 100}% + 1px)`,
                              clipPath: "polygon(100% 0, 100% 100%, 0 0)",
                            }}
                            className="absolute z-10 grid h-[30px] w-[30px] place-items-start justify-items-end border-0 bg-[#b92f35] pr-[4px] pt-[4px] text-white shadow-[0_1px_5px_rgba(0,0,0,.45)] transition-colors duration-150 hover:bg-[#8f2028] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#26d45f] disabled:opacity-40"
                          >
                            <Trash2 size={11} strokeWidth={2.7} />
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid min-h-[260px] place-items-center gap-2 px-6 text-center text-xs text-[#bdc8bf]">
                      {preparingPreview ? <><Loader2 size={24} className="animate-spin text-[#26d45f]" />Menyatukan screenshot…</> : 'Preview gabungan belum tersedia.'}
                    </div>
                  )}
                </div>

                <footer className="shrink-0 border-t border-[#26382c] bg-[#101411] p-3 sm:p-4">
                  <p id="screenshot-preview-description" className="mb-3 text-[10px] leading-4 text-[#9ba99f]">
                    Periksa susunan gambar, hapus yang salah, lalu tambahkan hasil gabungan ke antrean upload. Belum ada poster yang dibuat pada tahap ini.
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => fileInput.current?.click()}
                      disabled={scanning || shots.length >= MAX_SHOTS}
                      aria-label="Tambah screenshot"
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#26d45f]/70 bg-[#153b25] px-4 py-2.5 text-xs font-extrabold text-[#5cf28b] transition hover:bg-[#1b4d30] disabled:cursor-not-allowed disabled:opacity-40"
                      data-testid="button-add-screenshot"
                    >
                      <Plus size={19} strokeWidth={3} /> Tambah screenshot
                    </button>
                    <button
                      type="button"
                      onClick={addCombinedBatch}
                      disabled={!shots.length || !combinedFile || combinedFileKey !== shotIdsKey || !combinedLayout || preparingPreview || scanning}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#005b2e] bg-[#26d45f] px-4 py-2.5 text-xs font-extrabold text-[#08140b] shadow-[3px_3px_0_#005b2e] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#005b2e] disabled:cursor-not-allowed disabled:opacity-40 sm:px-5"
                      data-testid="button-add-to-queue"
                    >
                      {preparingPreview ? <Loader2 size={16} className="animate-spin" /> : null}
                      {preparingPreview ? 'Menyusun…' : 'OK'}
                    </button>
                  </div>
                  <p className="mt-2 text-right text-[9px] text-[#6f7d73]">Maksimal {MAX_SHOTS} gambar per batch · PNG / JPG / WEBP · Pembuatan poster berjalan satu batch setiap kali</p>
                </footer>
              </div>
            </div>
          )}

                    {notice && <p role="status" className="mt-3 text-xs font-bold text-[#f6a00c]">{notice}</p>}
        </section>

        {/* ============ 3. OPSI SKIN ============ */}
        <section aria-labelledby="sec-skin">
          <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">03 / SKIN TERBACA</p>
          <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <h2 id="sec-skin" className="display-font text-2xl font-bold tracking-[-.04em] md:text-4xl">Pilih skin untuk poster</h2>
            {owned.length > 0 && (
              <div className="flex gap-2 text-[11px] font-bold">
                <button type="button" onClick={() => setAll(true)} className="rounded-full border border-[#404040] px-3 py-2 hover:border-[#26d45f]">Pilih semua</button>
                <button type="button" onClick={() => setAll(false)} className="rounded-full border border-[#404040] px-3 py-2 hover:border-[#26d45f]">Kosongkan</button>
              </div>
            )}
          </div>

          {owned.length === 0 ? (
            <div className="mt-6 rounded-[20px] border border-dashed border-[#005b2e] p-8 text-center text-sm text-[#b3b3b3]">
              Belum ada skin. Unggah screenshot lalu tekan “Baca skin dari gambar”, atau tambahkan manual di bawah.
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {[...new Set(owned.map((skin) => skin.tag || 'Unclassified'))].sort((a, b) => a.localeCompare(b)).map((group) => (
                <section key={group} aria-label={`Kelompok ${group}`}>
                  <h3 className="mb-2 flex items-center gap-2 border-b border-[#333] pb-2 text-sm font-extrabold tracking-wide text-[#26d45f]">
                    {getSkinTagImage(group) && <img src={getSkinTagImage(group)} alt="" className="h-7 w-7 object-contain" loading="lazy" />}
                    {group.toUpperCase()}
                  </h3>
                  <ul className="divide-y divide-[#292929] rounded-xl border border-[#303030] bg-[#121212]">
                    {owned.filter((skin) => (skin.tag || 'Unclassified') === group).map((skin) => (
                      <li key={skin.key} className="flex items-center gap-3 px-3 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSkin(skin.key)}
                          aria-pressed={skin.checked}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          data-testid={`option-skin-${skin.key}`}
                        >
                          <span className={`grid h-5 w-5 shrink-0 place-items-center rounded border ${skin.checked ? 'border-[#26d45f] bg-[#26d45f] text-[#0a0a0a]' : 'border-[#666] bg-transparent'}`}>{skin.checked && <Check size={13} strokeWidth={3} />}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-[11px] text-[#999]">{skin.heroName}</span>
                            <span className="block truncate text-sm font-semibold text-white">{skin.skinName}</span>
                          </span>
                        </button>
                        <button type="button" onClick={() => removeSkin(skin.key)} aria-label={`Hapus ${skin.skinName}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#999] hover:bg-[#3a1717] hover:text-[#ef4444]"><Trash2 size={14} /></button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}


          <div className="mt-6 grid gap-2 rounded-[18px] border border-[#404040] bg-[#141414] p-4 sm:grid-cols-[1fr_1.4fr_auto]">
            <input value={manualHero} onChange={(e) => setManualHero(e.target.value)} placeholder="Hero (opsional)" className="rounded-[10px] border border-[#404040] bg-[#0a0a0a] px-3 py-2.5 text-sm outline-none focus:border-[#005b2e]" data-testid="input-manual-hero" />
            <input value={manualSkin} onChange={(e) => setManualSkin(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submitManual()} placeholder="Nama skin" className="rounded-[10px] border border-[#404040] bg-[#0a0a0a] px-3 py-2.5 text-sm outline-none focus:border-[#005b2e]" data-testid="input-manual-skin" />
            <button type="button" onClick={submitManual} disabled={!manualSkin.trim()} className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border-2 border-[#005b2e] bg-[#26d45f] px-4 py-2.5 text-xs font-bold text-[#0a0a0a] disabled:opacity-50" data-testid="button-add-manual"><Plus size={14} /> Tambah</button>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-[#f6a00c]">Hasil pembacaan hanya berupa kandidat nama hero dan skin, bukan bukti kepemilikan. Screenshot Shop dapat menampilkan skin yang belum dimiliki. Pilih hanya skin yang benar-benar kamu miliki setelah memeriksa hasilnya.</p>
        </section>

        {/* ============ 4. PREVIEW POSTER ============ */}
        <section aria-labelledby="sec-preview">
          <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">04 / PREVIEW POSTER</p>
          <h2 id="sec-preview" className="display-font mt-3 text-2xl font-bold tracking-[-.04em] md:text-4xl">Pilih bingkai poster</h2>
          <p className="mt-3 text-sm text-[#b3b3b3]">
            {isDemoPoster ? 'Slot skin masih kosong sampai kamu memilih hasil pembacaan.' : `${selectedSkins.length} dari 50 slot terisi; sisanya dibiarkan kosong.`} Tap salah satu model untuk memilih warna bingkai.
          </p>
          <button type="button" onClick={exportPosterPng} disabled={exporting} className="mt-5 inline-flex items-center gap-2 rounded-[14px] border-2 border-[#005b2e] bg-[#26d45f] px-5 py-3 text-sm font-bold text-[#0a0a0a] shadow-[4px_4px_0_#005b2e] disabled:cursor-wait disabled:opacity-60" data-testid="button-export-png">
            {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {exporting ? 'Membuat PNG…' : 'Ekspor poster PNG (1080 × 1920)'}
          </button>
          {notice && <p role="status" className="mt-3 text-xs text-[#f6a00c]">{notice}</p>}
          <div className="mt-7 grid grid-cols-2 gap-5 md:grid-cols-3">
            {FRAMES.map((f) => (
              <button key={f.id} type="button" onClick={() => setFrameId(f.id)} aria-pressed={f.id === frameId} className="group text-left" data-testid={`button-frame-${f.id}`}>
                <PosterMock frame={f} options={{ ...posterOptions, palette: f.palette }} selected={f.id === frameId} />
                <span className="mt-3 flex items-center gap-2 text-xs font-bold">
                  <span className="h-3 w-3 rounded-full" style={{ background: f.color }} /> {f.label}
                  {f.id === frameId && <span className="ml-auto flex items-center gap-1 text-[#26d45f]"><Check size={12} /> Dipilih</span>}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* ============ 5. DETAIL & LAINNYA ============ */}
        <section aria-labelledby="sec-detail" className="grid gap-8 md:grid-cols-[1.2fr_.8fr]">
          <div>
            <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">05 / DETAIL POSTER</p>
            <h2 id="sec-detail" className="display-font mt-3 text-2xl font-bold tracking-[-.04em] md:text-4xl">Isi detail poster</h2>
            <div className="mt-6 space-y-4">
              <Field label="Judul poster" hint="Contoh: Koleksi Skin Favorit">
                <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 48))} className="w-full rounded-[12px] border border-[#404040] bg-[#141414] px-4 py-3 text-sm outline-none focus:border-[#005b2e]" data-testid="input-title" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Harga (Rp)">
                  <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="500000" className="w-full rounded-[12px] border border-[#404040] bg-[#141414] px-4 py-3 text-sm outline-none focus:border-[#005b2e]" data-testid="input-price" />
                </Field>
                <Field label="Kontak publik (opsional)" hint="Jangan cantumkan nomor pribadi atau informasi sensitif.">
                  <input value={contact} onChange={(e) => setContact(e.target.value.slice(0, 40))} className="w-full rounded-[12px] border border-[#404040] bg-[#141414] px-4 py-3 text-sm outline-none focus:border-[#005b2e]" data-testid="input-contact" />
                </Field>
              </div>
              <Field label="Catatan tambahan">
                <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 160))} rows={3} className="w-full resize-none rounded-[12px] border border-[#404040] bg-[#141414] px-4 py-3 text-sm outline-none focus:border-[#005b2e]" data-testid="input-note" />
              </Field>
            </div>
          </div>

          <aside className="h-fit rounded-[22px] border-2 border-[#005b2e] bg-[#141414] p-6 shadow-[5px_5px_0_#005b2e]">
            <p className="text-sm font-bold">Kesiapan poster</p>
            <ul className="mt-4 space-y-3">
              {checklist.map((c) => (
                <li key={c.label} className="flex items-center gap-3 text-sm">
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${c.done ? 'bg-[#26d45f] text-[#0a0a0a]' : 'border border-[#404040]'}`}>{c.done && <Check size={12} strokeWidth={3} />}</span>
                  <span className={c.done ? '' : 'text-[#8c8c8c]'}>{c.label}</span>
                </li>
              ))}
            </ul>
            <button type="button" onClick={saveAndContinue} disabled={!ready} className="mt-6 flex w-full items-center justify-center gap-2 rounded-[14px] border-2 border-[#005b2e] bg-[#26d45f] px-5 py-3.5 text-sm font-bold text-[#0a0a0a] shadow-[4px_4px_0_#005b2e] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#005b2e] disabled:cursor-not-allowed disabled:opacity-50" data-testid="button-save-draft">
              <Download size={16} /> Simpan draf
            </button>
            {!ready && <p className="mt-3 text-[11px] text-[#8c8c8c]">Lengkapi checklist untuk melanjutkan.</p>}
          </aside>
        </section>

        {/* ============ 6. TIPS ============ */}
        <section className="grid gap-4 sm:grid-cols-3">
          {[
            ['Screenshot jelas', 'Pakai mode terang & jangan di-zoom out. Teks nama skin harus terbaca.'],
            ['Jangan bagikan password', 'NXE SkinPost tidak pernah meminta password atau kode verifikasi akun.'],
            ['Cek ulang hasil', 'Pembaca teks bisa salah baca. Hapus atau tambah skin secara manual.'],
          ].map(([h, p]) => (
            <div key={h} className="border-l border-[#fafafa]/20 pl-4">
              <h3 className="text-sm font-bold">{h}</h3>
              <p className="mt-1.5 text-xs leading-5 text-[#b3b3b3]">{p}</p>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Komponen kecil                                                      */
/* ------------------------------------------------------------------ */

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-bold">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-[#8c8c8c]">{hint}</span>}
    </label>
  );
}

function ProfileCard({ profile, skinCount }: { profile: MlbbStalkResponse | null; skinCount: number }) {
  const [expanded, setExpanded] = useState(false);
  const p = profile?.profil;
  const c = profile?.koleksiHeroDanSkin;
  const st = profile?.statistikKarier;
  const number = (value: number | null | undefined) => value == null ? '—' : value.toLocaleString('id-ID');
  const display = (value: string | number | null | undefined) => value == null || value === '' ? '—' : value;

  const stat = (label: string, value: string | number, featured = false) => (
    <div className={'min-w-0 rounded-xl border p-3 sm:p-3.5 ' + (featured ? 'border-[#b98e43]/35 bg-[#251e12]' : 'border-white/[0.08] bg-[#111719]')}>
      <dt className="text-[9px] font-semibold uppercase leading-4 tracking-[.12em] text-[#91a29b] sm:text-[10px]">{label}</dt>
      <dd className={'mt-1.5 break-words text-[14px] font-extrabold leading-snug sm:text-base ' + (featured ? 'text-[#f2d49a]' : 'text-[#f4f7f5]')}>{value}</dd>
    </div>
  );

  const section = (index: string, title: string, children: ReactNode, note?: string) => (
    <section className="min-w-0">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-[#26d45f]/25 bg-[#26d45f]/10 text-[9px] font-bold text-[#55dc83]" style={{ fontFamily: "inherit" }}>{index}</span>
        <div className="min-w-0">
          <h4 className="text-[11px] font-extrabold tracking-[.13em] text-[#e6eee9] sm:text-xs">{title}</h4>
          {note && <p className="mt-0.5 text-[10px] text-[#728078]">{note}</p>}
        </div>
        <div className="ml-auto h-px min-w-4 flex-1 bg-gradient-to-r from-white/10 to-transparent" />
      </div>
      {children}
    </section>
  );

  const hasAnyData = Boolean(p || c || st);
  const hasPartialData = Boolean(hasAnyData && (!p || !c || !st));

  return (
    <section
      className="mt-4 overflow-hidden rounded-[22px] border border-[#2d4539] bg-[#0d1212] shadow-[0_18px_55px_rgba(0,0,0,.3)]"
      aria-label="Rincian profil akun MLBB"
      style={{ fontFamily: "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif" }}
    >
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 border-b border-[#365b48] bg-gradient-to-r from-[#103f30] via-[#10271f] to-[#111b1a] px-4 py-3 text-left transition hover:brightness-110 sm:px-6"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        aria-controls="profile-statistics-content"
        data-testid="toggle-profile-statistics"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#55dc83] shadow-[0_0_10px_rgba(85,220,131,.7)]" />
          <span className="truncate text-[10px] font-extrabold tracking-[.16em] text-[#e5f4e9] sm:text-xs">DATA & STATISTIK AKUN</span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <span className="text-[9px] font-semibold tracking-[.12em] text-[#83b99a]">NXE SKINPOST</span>
          {expanded ? <ChevronUp size={16} className="text-[#83b99a]" /> : <ChevronDown size={16} className="text-[#83b99a]" />}
        </span>
      </button>

      {expanded && <div id="profile-statistics-content">
      {!hasAnyData ? (
        <div className="flex items-start gap-3 p-4 sm:p-5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#26d45f]/20 bg-[#26d45f]/10 text-[#55dc83]"><ScanText size={17} /></div>
          <div>
            <p className="text-xs font-bold text-[#e6eee9]">Statistik akun belum tersedia</p>
            <p className="mt-1 text-[11px] leading-5 text-[#84938b]">Masukkan Game ID dan Zone ID pada card input profil di atas banner, lalu muat profil untuk mengambil rank, statistik pertandingan, koleksi, dan data sosial.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6 p-4 sm:space-y-7 sm:p-6">
          {hasPartialData && (
            <p className="rounded-lg border border-[#b98e43]/20 bg-[#b98e43]/[0.06] px-3 py-2 text-[10px] leading-5 text-[#bda77b]">
              Sebagian kelompok data tidak dikirim oleh sumber profil. Data yang tidak tersedia ditandai dengan “—”; bagian lain tetap ditampilkan.
            </p>
          )}

          {p && section('01', 'RANK & AKUN', <dl className="grid grid-cols-2 gap-2 sm:gap-3">
            {stat('Rank sekarang', display(p.rankSekarang?.display), true)}
            {stat('Rank tertinggi', display(p.rankTertinggi?.display), true)}
            {stat('Credit score', number(p.creditScore))}
            {stat('Login terakhir · WIB', display(p.loginTerakhir?.wib))}
          </dl>)}

          {st && section('02', 'STATISTIK KARIER', <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {stat('Total pertandingan', number(st.totalMatch))}
            {stat('Menang', number(st.win))}
            {stat('Kalah', number(st.lose))}
            {stat('Win rate', st.winRate == null ? '—' : st.winRate + '%', true)}
            {stat('MVP', number(st.mvp))}
            {stat('Lose MVP', number(st.loseMvp))}
            {stat('KDA rata-rata', display(st.rataRata?.kda))}
            {stat('Teamfight', st.rataRata?.teamfight == null ? '—' : st.rataRata.teamfight + '%')}
          </dl>)}

          {c && section('03', 'KOLEKSI HERO & SKIN', <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {stat('Total hero', number(c.totalHero))}
            {stat('Total skin', number(c.totalSkin), true)}
            {stat('Skin dasar', number(c.rincianKoleksi?.skinDasar))}
            {stat('Painted skin', number(c.rincianKoleksi?.paintedSkin))}
            {stat('Level kolektor', c.collector ? display(c.collector.level) + ' · ' + display(c.collector.tier) : '—')}
            {stat('Poin kolektor', number(c.collector?.points))}
            {stat('Estimasi diamond', number(c.estimasiNilai?.diamond))}
            {stat('Estimasi nilai akun', c.estimasiNilai?.rupiah == null ? '—' : 'Rp' + number(c.estimasiNilai.rupiah), true)}
          </dl>)}

          {st && section('04', 'PERFORMA & MULTIKILL', <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {stat('Savage', number(st.multiKill?.savage))}
            {stat('Maniac', number(st.multiKill?.maniac))}
            {stat('Triple kill', number(st.multiKill?.triple))}
            {stat('Double kill', number(st.multiKill?.double))}
            {stat('Legendary', number(st.multiKill?.legendary))}
            {stat('Rata-rata gold', number(st.rataRata?.gold))}
            {stat('Hero damage', number(st.rataRata?.heroDmg))}
            {stat('Damage diterima', number(st.rataRata?.taken))}
            {stat('Turret damage', number(st.rataRata?.turret))}
          </dl>)}

          {c && section('05', 'RINCIAN KOLEKSI', <>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              {stat('Skin dalam pertandingan', number(c.rincianKoleksi?.koleksiDalamPertandingan))}
              {stat('Skin luar pertandingan', number(c.rincianKoleksi?.koleksiLuarPertandingan))}
              {stat('Skin koleksi', number(c.rincianKoleksi?.koleksiSkin))}
              {stat('Poin skin', number(c.collector?.skinPoints))}
              {stat('Poin kosmetik', number(c.collector?.cosmeticPoints))}
              {stat('Level skin', number(c.collector?.skinLevel))}
              {stat('Hero set lengkap', number(c.collector?.heroSetLengkap))}
              {stat('Seri skin lengkap', number(c.collector?.skinSeriesLengkap))}
            </dl>
            <h5 className="mb-2 mt-4 text-[9px] font-bold uppercase tracking-[.14em] text-[#829188]">Distribusi tier skin</h5>
            <dl className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {Object.entries(c.tierSkin ?? {}).map(([tier, count]) => (
                <div key={tier} className="min-w-0 rounded-xl border border-white/[0.08] bg-[#111719] p-3">
                  <dt className="break-words text-[9px] font-semibold uppercase leading-4 tracking-[.1em] text-[#91a29b]">{tier}</dt>
                  <dd className="mt-1.5 text-sm font-extrabold text-[#f4f7f5]">{number(count)}</dd>
                </div>
              ))}
            </dl>
          </>)}

          {p?.sosial && section('06', 'AKTIVITAS SOSIAL', <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
            {stat('Followers', number(p.sosial.followers))}
            {stat('Following', number(p.sosial.following))}
            {stat('Likes', number(p.sosial.likes), true)}
            {stat('Popularitas live', number(p.sosial.popularitasLive))}
            {stat('Watchers', number(p.sosial.watchers))}
          </dl>)}
        </div>
      )}
      </div>}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] bg-black/20 px-4 py-3 sm:px-6">
        <span className="text-[10px] text-[#87948d]">Koleksi poster berdasarkan pilihan screenshot / input pengguna.</span>
        <span className="rounded-full border border-[#26d45f]/20 bg-[#26d45f]/10 px-2.5 py-1 text-[10px] font-bold text-[#6bdd91]">{skinCount} skin dipilih</span>
      </div>
    </section>
  );
}

function PosterMock({ frame, options, selected }: { frame: Frame; options: Parameters<typeof renderPoster>[1]; selected: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const key = JSON.stringify([options.skins, options.player, options.contact, options.title, options.price, options.palette]);
  useEffect(() => {
    let cancelled = false;
    setState('loading');
    const t = window.setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      renderPoster(canvas, options, 0.45)
        .then(() => { if (!cancelled) setState('ok'); })
        .catch(() => { if (!cancelled) setState('error'); });
    }, 120);
    return () => { cancelled = true; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <div
      className="relative aspect-[9/16] w-full overflow-hidden bg-[#080808] transition group-hover:-translate-y-1"
      style={{ boxShadow: selected ? `0 0 0 3px #0a0a0a, 0 0 0 5px ${frame.color}, 6px 7px 0 ${frame.shadow}` : `5px 6px 0 ${frame.shadow}` }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label={`Preview poster bingkai ${frame.label}`} />
      {state !== 'ok' && (
        <div className="absolute inset-0 grid place-items-center text-[10px] font-bold text-[#8c8c8c]">
          {state === 'loading' ? <Loader2 size={18} className="animate-spin" /> : 'Preview gagal'}
        </div>
      )}
    </div>
  );
}