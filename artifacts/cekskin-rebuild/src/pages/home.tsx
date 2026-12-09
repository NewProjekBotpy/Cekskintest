import { useMemo, useRef, useState } from 'react';
import {
  getGetLookupStatusQueryKey,
  getHealthCheckQueryKey,
  getListCreditPackagesQueryKey,
  getListSkinsQueryKey,
  useGetLookupStatus,
  useHealthCheck,
  useListCreditPackages,
  useListSkins,
} from '@workspace/api-client-react';
import type { CreditPackage, Skin } from '@workspace/api-client-react';
import { ArrowDown, ArrowRight, ChevronDown, CircleHelp, Download, LockKeyhole, Search, ShieldCheck, Sparkles, WalletCards } from 'lucide-react';

const localSkins: Skin[] = [
  { id: 'dyrroth-orochi-chris', heroName: 'Dyrroth', skinName: 'Orochi Chris', rarity: 'Collab', tag: 'Collab', imageUrl: '/images/dyrroth-orochi-chris.png' },
  { id: 'lesley-angelic-agent', heroName: 'Lesley', skinName: 'Angelic Agent', rarity: 'Legend', tag: 'Legend', imageUrl: '/images/lesley-angelic-agent.png' },
  { id: 'alucard-obsidian-blade', heroName: 'Alucard', skinName: 'Obsidian Blade', rarity: 'Legend', tag: 'Legend', imageUrl: '/images/alucard-obsidian-blade.png' },
  { id: 'gusion-cosmic-gleam', heroName: 'Gusion', skinName: 'Cosmic Gleam', rarity: 'Legend', tag: 'Legend', imageUrl: '/images/gusion-cosmic-gleam.png' },
  { id: 'lunox-divine-goddess', heroName: 'Lunox', skinName: 'Divine Goddess', rarity: 'Legend', tag: 'Legend', imageUrl: '/images/lunox-divine-goddess.png' },
  { id: 'hayabusa-exorcists', heroName: 'Hayabusa', skinName: 'The Exorcists', rarity: 'Collab', tag: 'Collab', imageUrl: '/images/hayabusa-exorcist.png' },
];

const localPackages: CreditPackage[] = [
  { id: 'credits-1', name: '1 Kredit', credits: 1, priceIdr: 5000, pricePerCreditIdr: 5000, featured: false },
  { id: 'credits-3', name: '3 Kredit', credits: 3, priceIdr: 10000, pricePerCreditIdr: 3333, featured: false },
  { id: 'credits-10', name: '10 Kredit', credits: 10, priceIdr: 30000, pricePerCreditIdr: 3000, featured: false },
  { id: 'credits-100', name: '100 Kredit', credits: 100, priceIdr: 200000, pricePerCreditIdr: 2000, featured: true },
];

const filters = [
  { label: 'Semua', value: '' },
  { label: 'Legend', value: 'Legend' },
  { label: 'Collab', value: 'Collab' },
  { label: 'Collector', value: 'Collector' },
  { label: 'Epic', value: 'Epic' },
  { label: 'Special', value: 'Special' },
  { label: 'Elite', value: 'Elite' },
];
const money = (amount: number) => `Rp${amount.toLocaleString('id-ID')}`;

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [posterId, setPosterId] = useState('');
  const [template, setTemplate] = useState<'sunrise' | 'night' | 'pop'>('sunrise');
  const [notice, setNotice] = useState('');
  const posterCanvas = useRef<HTMLCanvasElement>(null);
  const lookup = useGetLookupStatus({ query: { queryKey: getGetLookupStatusQueryKey(), retry: 1 } });
  const health = useHealthCheck({ query: { queryKey: getHealthCheckQueryKey(), retry: 1 } });
  const skinParams = useMemo(() => ({ ...(search ? { search } : {}), ...(tag ? { tag } : {}) }), [search, tag]);
  const skinsQuery = useListSkins(skinParams, { query: { queryKey: getListSkinsQueryKey(skinParams), retry: 1 } });
  const packagesQuery = useListCreditPackages({ query: { queryKey: getListCreditPackagesQueryKey(), retry: 1 } });
  const catalog = useMemo(() => {
    const source = skinsQuery.data ?? (skinsQuery.isError ? localSkins : []);
    return source.filter((skin) =>
      (!search || `${skin.heroName} ${skin.skinName}`.toLowerCase().includes(search.toLowerCase())) &&
      (!tag || skin.tag.toLowerCase() === tag.toLowerCase()),
    );
  }, [skinsQuery.data, skinsQuery.isError, search, tag]);
  const packages = packagesQuery.data?.length ? packagesQuery.data : localPackages;
  const selectedPoster = catalog.find((skin) => skin.id === posterId) ?? catalog[0];
  const statusMessage = lookup.data?.message ?? (lookup.isError ? 'Status layanan belum bisa dimuat. Coba lagi nanti.' : 'Memeriksa kesiapan layanan…');
  const isLookupAvailable = lookup.data?.available === true;

  const downloadPoster = async () => {
    if (!selectedPoster || !posterCanvas.current) return;
    const canvas = posterCanvas.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const palette = template === 'sunrise'
      ? { base: '#f3d34a', ink: '#171a2b', secondary: '#eaa9ce' }
      : template === 'night'
        ? { base: '#171a2b', ink: '#f4f0e5', secondary: '#f3d34a' }
        : { base: '#f0a2c8', ink: '#171a2b', secondary: '#f3d34a' };
    canvas.width = 1080;
    canvas.height = 1350;
    ctx.fillStyle = palette.base;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = palette.secondary;
    ctx.beginPath();
    ctx.arc(930, 160, 230, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(80, 92, 920, 970, 42);
    ctx.clip();
    const image = new Image();
    image.crossOrigin = 'anonymous';
    if (selectedPoster.imageUrl) {
      image.src = selectedPoster.imageUrl;
      await new Promise<void>((resolve) => {
        image.onload = () => resolve();
        image.onerror = () => resolve();
      });
    }
    if (image.complete && image.naturalWidth) {
      const scale = Math.max(920 / image.width, 970 / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      ctx.drawImage(image, 80 + (920 - width) / 2, 92 + (970 - height) / 2, width, height);
    } else {
      ctx.fillStyle = '#343850';
      ctx.fillRect(80, 92, 920, 970);
    }
    ctx.restore();
    ctx.fillStyle = palette.ink;
    ctx.font = '700 34px "DM Mono", monospace';
    ctx.fillText('CEKSKIN  /  KOLEKSI MLBB', 82, 1138);
    ctx.font = '700 64px "Outfit", sans-serif';
    ctx.fillText(selectedPoster.heroName.toUpperCase(), 80, 1220);
    ctx.font = '500 38px "Space Grotesk", sans-serif';
    ctx.fillText(selectedPoster.skinName, 82, 1280);
    canvas.toBlob((blob) => {
      if (!blob) {
        setNotice('Poster belum bisa diunduh. Coba lagi.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'cekskin-poster.png';
      link.click();
      URL.revokeObjectURL(url);
      setNotice('Poster berhasil diunduh.');
      window.setTimeout(() => setNotice(''), 3500);
    }, 'image/png');
  };

  return (
    <main className="page-grain min-h-[100dvh] overflow-hidden bg-[#f4f0e5] text-[#171a2b]">
      <header className="relative z-10 mx-auto flex max-w-[1320px] items-center justify-between px-5 py-5 md:px-10">
        <a href="#top" aria-label="CekSkin beranda" className="flex items-center gap-2.5" data-testid="link-brand">
          <span className="grid h-10 w-10 rotate-[-7deg] place-items-center rounded-[13px] border-2 border-[#171a2b] bg-[#f3d34a] shadow-[3px_3px_0_#171a2b]">
            <Sparkles size={20} strokeWidth={2.6} />
          </span>
          <span className="display-font text-[24px] font-extrabold tracking-[-1.2px]">cek<span className="text-[#eb75b1]">skin</span></span>
        </a>
        <nav className="hidden items-center gap-8 text-[13px] font-semibold md:flex">
          <a className="transition hover:text-[#b64e8a]" href="#koleksi">Koleksi skin</a>
          <a className="transition hover:text-[#b64e8a]" href="#poster">Poster akun</a>
          <a className="transition hover:text-[#b64e8a]" href="#kredit">Kredit</a>
        </nav>
        <a href="#mulai" className="inline-flex items-center gap-2 rounded-full border-2 border-[#171a2b] bg-[#171a2b] px-4 py-2.5 text-xs font-bold text-[#f4f0e5] transition hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#f3d34a] md:px-5 md:text-sm" data-testid="link-start">
          Mulai dari sini <ArrowRight size={15} />
        </a>
      </header>

      <section id="top" className="relative mx-auto grid max-w-[1320px] items-center gap-10 px-5 pb-16 pt-8 md:grid-cols-[1.03fr_.97fr] md:px-10 md:pb-24 md:pt-12">
        <div className="relative z-[1] rise-in">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d8d0bd] bg-[#faf7ed] px-3 py-2 text-[11px] font-bold tracking-[.06em]">
            <span className="h-2 w-2 rounded-full bg-[#88a873]" />
            TEMAN KOLEKSI SKIN MLBB
          </div>
          <h1 className="display-font max-w-[680px] text-[clamp(3.8rem,8vw,7.3rem)] font-extrabold leading-[.89] tracking-[-.075em]">
            Punya skin<br />apa aja?<br /><span className="relative z-0 inline-block">Cek di sini.<span className="absolute -bottom-1 left-0 -z-10 h-[30%] w-full -rotate-1 bg-[#f3d34a]" /></span>
          </h1>
          <p className="mt-7 max-w-[480px] text-[15px] leading-7 text-[#535465] md:text-[17px]">Masukkan Game ID buat lihat skin yang kamu punya. Kalau mau jual akun, kamu juga bisa bikin posternya di sini.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#mulai" className="inline-flex items-center gap-3 rounded-[15px] border-2 border-[#171a2b] bg-[#f3d34a] px-5 py-4 text-sm font-bold shadow-[4px_4px_0_#171a2b] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#171a2b]" data-testid="button-hero-start">Cek koleksiku <ArrowDown size={17} /></a>
            <span className="inline-flex items-center gap-2 px-2 text-xs font-semibold text-[#535465]"><LockKeyhole size={15} /> Nggak perlu password akun MLBB kamu.</span>
          </div>
          <div className="mt-10 flex items-center gap-3 border-t border-[#d8d0bd] pt-5 text-xs text-[#686878]">
            <span className={`h-2 w-2 rounded-full ${health.isSuccess ? 'bg-[#88a873]' : health.isError ? 'bg-[#df7c80]' : 'animate-pulse bg-[#e1b33e]'}`} />
            {health.isSuccess ? 'CekSkin siap menemani koleksimu' : health.isError ? 'Layanan sedang sulit dijangkau' : 'Mengecek koneksi layanan'}
          </div>
        </div>
        <div className="relative mx-auto h-[430px] w-full max-w-[610px] md:h-[570px]">
          <div className="absolute left-[11%] top-[8%] h-[84%] w-[69%] rotate-[-7deg] overflow-hidden rounded-[31px] border-[3px] border-[#171a2b] bg-[#eab0d0] shadow-[9px_10px_0_#171a2b]">
            <img className="skin-art h-full w-full object-cover object-top" src="/images/lesley-angelic-agent.png" alt="Karya seni skin Lesley Angelic Agent" />
          </div>
          <div className="absolute right-[3%] top-[20%] h-[57%] w-[36%] rotate-[9deg] overflow-hidden rounded-[25px] border-[3px] border-[#171a2b] bg-[#a8c8de] shadow-[6px_7px_0_#171a2b]">
            <img className="skin-art h-full w-full object-cover object-top" src="/images/gusion-cosmic-gleam.png" alt="Karya seni skin Gusion Cosmic Gleam" />
          </div>
          <div className="absolute bottom-[4%] left-[2%] h-[44%] w-[33%] rotate-[8deg] overflow-hidden rounded-[24px] border-[3px] border-[#171a2b] bg-[#e3a05d] shadow-[5px_6px_0_#171a2b]">
            <img className="skin-art h-full w-full object-cover object-top" src="/images/hayabusa-exorcist.png" alt="Karya seni skin Hayabusa Exorcist" />
          </div>
          <div className="absolute right-[3%] top-[3%] grid h-[92px] w-[92px] rotate-[8deg] place-items-center rounded-full border-2 border-[#171a2b] bg-[#f3d34a] text-center shadow-[4px_4px_0_#171a2b]">
            <span className="display-font text-[13px] font-extrabold leading-[1.05]">KOLEKSI<br />KAMU<br />CERITAMU</span>
          </div>
          <div className="absolute bottom-[10%] right-[3%] flex -rotate-3 items-center gap-2 rounded-full border-2 border-[#171a2b] bg-[#faf7ed] px-4 py-3 text-xs font-bold shadow-[3px_3px_0_#171a2b]"><ShieldCheck size={16} /> Password tetap aman</div>
          <img className="absolute bottom-[-3%] right-[30%] h-[34%] rotate-[-9deg] rounded-[20px] border-[3px] border-[#171a2b] object-cover shadow-[5px_5px_0_#171a2b]" src="/images/alucard-obsidian-blade.png" alt="Karya seni skin Alucard Obsidian Blade" />
          <img className="absolute left-[1%] top-[2%] h-[29%] rotate-[8deg] rounded-[18px] border-[3px] border-[#171a2b] object-cover shadow-[4px_4px_0_#171a2b]" src="/images/dyrroth-orochi-chris.png" alt="Karya seni skin Dyrroth Orochi Chris" />
          <img className="absolute right-[1%] bottom-[1%] h-[24%] rotate-[7deg] rounded-[18px] border-[3px] border-[#171a2b] object-cover shadow-[4px_4px_0_#171a2b]" src="/images/lunox-divine-goddess.png" alt="Karya seni skin Lunox Divine Goddess" />
        </div>
      </section>

      <div className="overflow-hidden border-y-2 border-[#171a2b] bg-[#171a2b] py-3 text-[#f4f0e5]">
        <div className="ticker-track flex w-max items-center gap-7 whitespace-nowrap text-xs font-bold tracking-[.13em]">
          {Array.from({ length: 2 }, (_, i) => <span key={i} className="flex items-center gap-7">Punya skin apa aja? Cek di sini. <span className="h-2 w-2 rounded-full bg-[#f3d34a]" /> Mau cek skin atau bikin poster? <span className="h-2 w-2 rounded-full bg-[#eaa9ce]" /> Nggak perlu password akun MLBB kamu. <span className="h-2 w-2 rounded-full bg-[#f3d34a]" /> 1 kredit = 1 cek <span className="h-2 w-2 rounded-full bg-[#eaa9ce]" /></span>)}
        </div>
      </div>

      <section id="mulai" className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-12 md:grid-cols-[.8fr_1.2fr] md:items-end">
          <div>
            <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#a14f7b]">01 / MULAI DARI SINI</p>
            <h2 className="display-font mt-4 text-4xl font-bold leading-[1] tracking-[-.05em] md:text-6xl">Mau cek berapa akun?</h2>
          </div>
          <div className="rounded-[26px] border-2 border-[#171a2b] bg-[#faf7ed] p-6 shadow-[5px_5px_0_#171a2b] md:p-8">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#f3d34a]"><LockKeyhole size={16} /></span> Privasi dulu, baru cek</div>
                <p className="mt-3 max-w-[440px] text-sm leading-6 text-[#686878]">Nggak perlu password akun MLBB kamu. Cukup Game ID saat layanan pengecekan tersedia.</p>
              </div>
              <span className="mono-font rounded-full border border-[#d8d0bd] px-3 py-1.5 text-[10px] uppercase tracking-wider">{lookup.isLoading ? 'Memeriksa' : isLookupAvailable ? 'Tersedia' : 'Belum tersedia'}</span>
            </div>
            <div className={`mt-6 flex gap-3 rounded-[16px] border px-4 py-4 ${isLookupAvailable ? 'border-[#a5bd92] bg-[#eaf0e4]' : 'border-[#e6c2a1] bg-[#f7eadb]'}`}>
              <CircleHelp className="mt-0.5 shrink-0" size={18} />
              <div>
                <p className="text-sm font-bold">{statusMessage}</p>
                {!isLookupAvailable && <p className="mt-1 text-xs leading-5 text-[#686878]">Penyedia pengecekan Game ID belum terhubung. Kami tidak akan meminta atau menyimpan password.</p>}
              </div>
            </div>
            <button type="button" disabled={!isLookupAvailable} className="mt-5 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-[14px] border-2 border-[#b7b3a9] bg-[#e5e0d4] px-5 py-4 text-sm font-bold text-[#777685]" data-testid="button-check-account" title="Pengecekan belum tersedia">
              {isLookupAvailable ? 'Lanjut cek akun' : 'Pengecekan belum tersedia'} <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      <section id="koleksi" className="border-y border-[#d8d0bd] bg-[#ede8da]">
        <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
            <div>
              <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#a14f7b]">02 / KATALOG MLBB</p>
              <h2 className="display-font mt-4 max-w-[610px] text-4xl font-bold leading-[.98] tracking-[-.05em] md:text-6xl">Jelajahi semua<br className="hidden md:block" /> skin MLBB</h2>
            </div>
            <p className="max-w-[315px] text-sm leading-6 text-[#686878]">Jelajahi seluruh katalog hero dan skin MLBB. Cari nama hero atau skin, lalu saring berdasarkan kategori.</p>
          </div>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <label className="flex flex-1 items-center gap-3 rounded-[14px] border border-[#d8d0bd] bg-[#faf7ed] px-4 py-3.5 focus-within:border-[#171a2b]">
              <Search size={17} className="text-[#686878]" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari hero atau skin..." className="w-full bg-transparent text-sm outline-none placeholder:text-[#9693a0]" data-testid="input-search-skins" />
            </label>
            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button key={filter.label} type="button" onClick={() => setTag(tag === filter.value ? '' : filter.value)} className={`rounded-full border px-4 py-3 text-xs font-bold transition ${tag === filter.value ? 'border-[#171a2b] bg-[#171a2b] text-[#f4f0e5]' : 'border-[#d8d0bd] bg-[#f4f0e5] hover:border-[#171a2b]'}`} data-testid={`button-filter-${filter.label.toLowerCase()}`}>{filter.label}</button>
              ))}
            </div>
          </div>
          {skinsQuery.isLoading ? (
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[.71] animate-pulse rounded-[20px] bg-[#ddd7c7]" />)}</div>
          ) : skinsQuery.isError ? (
            <div className="mt-8 rounded-2xl border border-[#d8d0bd] bg-[#faf7ed] p-8 text-center">
              <p className="font-bold">Katalog belum bisa dimuat.</p>
              <button onClick={() => skinsQuery.refetch()} className="mt-4 rounded-full bg-[#171a2b] px-5 py-2.5 text-xs font-bold text-[#f4f0e5]" data-testid="button-retry-skins">Coba lagi</button>
            </div>
          ) : catalog.length ? (
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              {catalog.map((skin, index) => (
                <article key={skin.id} className="skin-card group relative aspect-[.71] overflow-hidden rounded-[20px] border-2 border-[#171a2b] bg-[#282b42] shadow-[4px_4px_0_#171a2b]" data-testid={`card-skin-${skin.id}`}>
                  {skin.imageUrl ? (
                    <img src={skin.imageUrl} alt={`${skin.heroName} — ${skin.skinName}`} className="skin-art h-full w-full object-cover object-top" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-[#343850] px-4 text-center text-xs font-semibold text-white/70">Gambar belum tersedia</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121421]/95 via-[#121421]/0 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full border border-white/35 bg-[#171a2b]/70 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white">{skin.rarity}</span>
                  <div className="absolute inset-x-3 bottom-3 text-white">
                    <p className="text-[10px] font-medium text-white/70">{skin.heroName}</p>
                    <h3 className="mt-1 text-sm font-bold leading-tight">{skin.skinName}</h3>
                    <span className="mt-2 inline-block rounded-full bg-[#f3d34a] px-2 py-1 text-[9px] font-bold text-[#171a2b]">{skin.tag}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-[#c8c0ae] p-10 text-center text-sm text-[#686878]">Belum ada skin yang cocok. Coba kata kunci lain.</div>
          )}
          <div className="mt-5 flex items-center gap-2 text-[11px] text-[#777685]"><CircleHelp size={13} /> {skinsQuery.data?.length ? 'Katalog skin dimuat dari CekSkin.' : 'Contoh koleksi ditampilkan dari artwork yang tersedia.'}</div>
        </div>
      </section>

      <section id="poster" className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-10 md:grid-cols-[.78fr_1.22fr] md:items-center">
          <div>
            <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#a14f7b]">03 / POSTER JUAL AKUN</p>
            <h2 className="display-font mt-4 text-4xl font-bold leading-[.98] tracking-[-.05em] md:text-6xl">Mau jual akun?<br />Bikin posternya.</h2>
            <p className="mt-5 max-w-[400px] text-sm leading-6 text-[#686878]">Pilih skin unggulan dan gaya poster. Lihat hasilnya sebelum mengunduh untuk dibagikan.</p>
            <p className="mt-9 text-xs font-bold">Pilih template yang kamu suka</p>
            <div className="mt-3 flex gap-2">
              {([['sunrise', 'Kuning ceria'], ['night', 'Malam'], ['pop', 'Pop pink']] as const).map(([value, label]) => (
                <button key={value} onClick={() => setTemplate(value)} className={`rounded-full border px-3 py-2.5 text-[11px] font-bold transition ${template === value ? 'border-[#171a2b] bg-[#171a2b] text-[#f4f0e5]' : 'border-[#d8d0bd] bg-[#faf7ed]'}`} data-testid={`button-template-${value}`}>{label}</button>
              ))}
            </div>
            <label className="mt-6 block text-xs font-bold" htmlFor="poster-skin">Skin di poster</label>
            <div className="relative mt-2">
              <select id="poster-skin" value={selectedPoster?.id ?? ''} onChange={(e) => setPosterId(e.target.value)} className="w-full appearance-none rounded-[13px] border border-[#d8d0bd] bg-[#faf7ed] px-4 py-3.5 pr-10 text-sm outline-none focus:border-[#171a2b]" data-testid="select-poster-skin">
                {catalog.map((skin) => <option key={skin.id} value={skin.id}>{skin.heroName} — {skin.skinName}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" size={17} />
            </div>
            <button onClick={downloadPoster} disabled={!selectedPoster} className="mt-5 inline-flex items-center justify-center gap-2 rounded-[14px] border-2 border-[#171a2b] bg-[#f3d34a] px-5 py-4 text-sm font-bold shadow-[4px_4px_0_#171a2b] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#171a2b] disabled:cursor-not-allowed disabled:opacity-50" data-testid="button-download-poster"><Download size={16} /> Download posternya</button>
            {notice && <p role="status" className="mt-3 text-xs font-bold text-[#47734d]">{notice}</p>}
          </div>
          <PosterPreview skin={selectedPoster} template={template} />
          <canvas ref={posterCanvas} className="hidden" aria-hidden="true" />
        </div>
      </section>

      <section className="bg-[#171a2b] text-[#f4f0e5]">
        <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-16 md:grid-cols-[.8fr_1.2fr] md:px-10 md:py-20">
          <div>
            <p className="mono-font text-[11px] tracking-[.14em] text-[#f3d34a]">BIAR NGGAK RIBET</p>
            <h2 className="display-font mt-4 text-4xl font-bold leading-[1] tracking-[-.05em] md:text-5xl">Mau cek skin<br />atau bikin poster?</h2>
          </div>
          <div className="grid gap-7 sm:grid-cols-2">
            <div className="border-l border-[#f4f0e5]/25 pl-5">
              <span className="mono-font text-xs text-[#f3d34a]">01</span>
              <h3 className="mt-3 text-lg font-bold">Cari skin jadi lebih gampang.</h3>
              <p className="mt-2 text-sm leading-6 text-[#b6b5c0]">Jelajahi katalog pilihan, cari nama hero, lalu saring skin berdasarkan tag.</p>
            </div>
            <div className="border-l border-[#f4f0e5]/25 pl-5">
              <span className="mono-font text-xs text-[#eaa9ce]">02</span>
              <h3 className="mt-3 text-lg font-bold">Mau jual akun? Bikin posternya.</h3>
              <p className="mt-2 text-sm leading-6 text-[#b6b5c0]">Atur tampilan poster dari skin pilihan dan unduh untuk dibagikan.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="kredit" className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#a14f7b]">KREDIT CEKSKIN</p>
            <h2 className="display-font mt-4 text-4xl font-bold tracking-[-.05em] md:text-5xl">Pilih paket kredit</h2>
          </div>
          <p className="max-w-[360px] text-sm leading-6 text-[#686878]">1 kredit = 1 kali cek. Kredit nggak punya masa kedaluwarsa.</p>
        </div>
        {packagesQuery.isLoading ? (
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-44 animate-pulse rounded-[20px] bg-[#e5dfd0]" />)}</div>
        ) : packagesQuery.isError ? (
          <div className="mt-8 rounded-2xl border border-[#d8d0bd] bg-[#faf7ed] p-7 text-center text-sm">
            Paket kredit belum bisa dimuat.
            <button onClick={() => packagesQuery.refetch()} className="ml-3 font-bold underline" data-testid="button-retry-packages">Coba lagi</button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {packages.map((pkg) => (
              <article key={pkg.id} className={`relative rounded-[20px] border-2 p-5 ${pkg.featured ? 'border-[#171a2b] bg-[#f3d34a] shadow-[5px_5px_0_#171a2b]' : 'border-[#d8d0bd] bg-[#faf7ed]'}`} data-testid={`card-package-${pkg.id}`}>
                {pkg.featured && <span className="absolute -top-3 right-3 rounded-full border border-[#171a2b] bg-[#eaa9ce] px-3 py-1 text-[9px] font-extrabold uppercase tracking-wider">Paling hemat</span>}
                <p className="mono-font text-[10px] uppercase tracking-widest text-[#777685]">{pkg.credits} {pkg.credits === 1 ? 'kali cek' : 'kali cek'}</p>
                <h3 className="display-font mt-3 text-xl font-bold">{pkg.name}</h3>
                <p className="mt-2 text-[22px] font-extrabold tracking-[-.04em]">{money(pkg.priceIdr)}</p>
                <p className="mt-1 text-[11px] text-[#686878]">{money(pkg.pricePerCreditIdr)} / kredit</p>
                <button type="button" disabled className="mt-5 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[#b8b4a8] bg-[#e7e2d6] px-3 py-3 text-[11px] font-bold text-[#777685]" title="Pembelian belum terhubung" data-testid={`button-buy-${pkg.id}`}><WalletCards size={14} /> Pembelian belum tersedia</button>
              </article>
            ))}
          </div>
        )}
        <div className="mt-5 flex items-center gap-2 text-[11px] text-[#777685]"><LockKeyhole size={13} /> Pembelian belum terhubung. Harga yang tertera hanya informasi paket.</div>
      </section>

      <footer className="border-t border-[#d8d0bd]">
        <div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-3 px-5 py-7 text-xs text-[#777685] sm:flex-row sm:items-center md:px-10">
          <a href="#top" className="display-font text-lg font-extrabold tracking-[-.7px] text-[#171a2b]">cek<span className="text-[#eb75b1]">skin</span></a>
          <p>Teman koleksi skin MLBB. Jangan pernah bagikan password akunmu.</p>
          <span className="mono-font">CEKSKIN / ID</span>
        </div>
      </footer>
    </main>
  );
}

function PosterPreview({ skin, template }: { skin?: Skin; template: 'sunrise' | 'night' | 'pop' }) {
  const theme = template === 'night'
    ? { bg: 'bg-[#171a2b]', accent: 'bg-[#f3d34a]', text: 'text-[#f4f0e5]' }
    : template === 'pop'
      ? { bg: 'bg-[#eaa9ce]', accent: 'bg-[#f3d34a]', text: 'text-[#171a2b]' }
      : { bg: 'bg-[#f3d34a]', accent: 'bg-[#eaa9ce]', text: 'text-[#171a2b]' };
  return (
    <div className="relative mx-auto w-full max-w-[500px]">
      <div className={`relative mx-auto aspect-[.8] w-[82%] rotate-[2deg] overflow-hidden rounded-[30px] border-[3px] border-[#171a2b] ${theme.bg} shadow-[8px_9px_0_#171a2b]`}>
        <div className={`absolute -right-12 -top-12 h-48 w-48 rounded-full ${theme.accent}`} />
        {skin?.imageUrl ? (
          <img src={skin.imageUrl} alt={`Pratinjau poster ${skin.heroName} ${skin.skinName}`} className="absolute inset-x-[7%] top-[7%] h-[74%] w-[86%] rounded-[22px] border-2 border-[#171a2b] object-cover object-top" />
        ) : skin ? (
          <div className="absolute inset-x-[7%] top-[7%] grid h-[74%] w-[86%] place-items-center rounded-[22px] border-2 border-[#171a2b] bg-[#343850] px-4 text-center text-sm font-semibold text-white/70">Gambar skin belum tersedia</div>
        ) : null}
        <div className="absolute inset-x-[8%] bottom-[7%] z-[1]">
          <p className={`mono-font text-[9px] tracking-[.14em] ${theme.text}`}>CEKSKIN  /  KOLEKSI MLBB</p>
          <h3 className={`display-font mt-1 text-[clamp(1.4rem,4vw,2.6rem)] font-extrabold leading-none ${theme.text}`}>{skin?.heroName ?? 'PILIH SKIN'}</h3>
          <p className={`mt-1 text-sm font-semibold ${theme.text}`}>{skin?.skinName ?? 'Pilih skin untuk pratinjau'}</p>
        </div>
        <span className={`absolute left-[4%] top-[38%] z-[1] -rotate-6 rounded-full border-2 border-[#171a2b] px-3 py-1.5 text-[10px] font-extrabold ${theme.accent} text-[#171a2b]`}>KOLEKSI AKU</span>
      </div>
      <div className="absolute bottom-[6%] left-[2%] -rotate-6 rounded-full border-2 border-[#171a2b] bg-[#faf7ed] px-4 py-3 text-[11px] font-bold shadow-[3px_3px_0_#171a2b]">Poster kamu, gaya kamu</div>
    </div>
  );
}
