import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import type { Skin } from '@workspace/api-client-react';
import { loadMlbbDexSkins } from '@/features/catalog/api/mlbbdex';
import { getSkinTagImage } from '@/features/catalog/data/skin-tags';
import { ArrowDown, ArrowRight, CircleHelp, LockKeyhole, Search, ShieldCheck, Sparkles } from 'lucide-react';

const localSkins: Skin[] = [
  { id: 'dyrroth-orochi-chris', heroName: 'Dyrroth', skinName: 'Orochi Chris', rarity: 'Collab', tag: 'Collab', imageUrl: '/assets/catalog/featured/dyrroth-orochi-chris.png' },
  { id: 'lesley-angelic-agent', heroName: 'Lesley', skinName: 'Angelic Agent', rarity: 'Legend', tag: 'Legend', imageUrl: '/assets/catalog/featured/lesley-angelic-agent.png' },
  { id: 'alucard-obsidian-blade', heroName: 'Alucard', skinName: 'Obsidian Blade', rarity: 'Legend', tag: 'Legend', imageUrl: '/assets/catalog/featured/alucard-obsidian-blade.png' },
  { id: 'gusion-cosmic-gleam', heroName: 'Gusion', skinName: 'Cosmic Gleam', rarity: 'Legend', tag: 'Legend', imageUrl: '/assets/catalog/featured/gusion-cosmic-gleam.png' },
  { id: 'lunox-divine-goddess', heroName: 'Lunox', skinName: 'Divine Goddess', rarity: 'Legend', tag: 'Legend', imageUrl: '/assets/catalog/featured/lunox-divine-goddess.png' },
  { id: 'hayabusa-exorcists', heroName: 'Hayabusa', skinName: 'The Exorcists', rarity: 'Collab', tag: 'Collab', imageUrl: '/assets/catalog/featured/hayabusa-exorcist.png' },
];

const filters = [
  { label: 'Semua', value: '' },
  { label: 'Legend', value: 'Legend' },
  { label: 'Collab', value: 'Collab' },
];

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [catalogData, setCatalogData] = useState<Skin[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [visibleCount, setVisibleCount] = useState(24);
  const [, setLocation] = useLocation();
  useEffect(() => {
    const controller = new AbortController();
    loadMlbbDexSkins(controller.signal)
      .then((items) => { setCatalogData(items); setCatalogStatus('live'); })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCatalogData(localSkins);
          setCatalogStatus('fallback');
        }
      });
    return () => controller.abort();
  }, []);
  const catalog = useMemo(() => catalogData.filter((skin) =>
    (!search || `${skin.heroName} ${skin.skinName}`.toLowerCase().includes(search.toLowerCase())) &&
    (!tag || skin.tag.toLowerCase() === tag.toLowerCase()),
  ), [catalogData, search, tag]);
  const handlePreparePoster = () => setLocation('/poster/prepare');


  return (
    <main className="page-grain min-h-[100dvh] overflow-hidden bg-[#0a0a0a] text-[#fafafa]">
      <header className="relative z-10 mx-auto flex max-w-[1320px] items-center justify-between px-5 py-5 md:px-10">
        <a href="#top" aria-label="NXE SkinPost beranda" className="flex items-center gap-2.5" data-testid="link-brand">
          <span className="grid h-10 w-10 rotate-[-7deg] place-items-center rounded-[13px] border-2 border-[#005b2e] bg-[#26d45f] text-[#0a0a0a] shadow-[3px_3px_0_#005b2e]">
            <Sparkles size={20} strokeWidth={2.6} />
          </span>
          <span className="display-font text-[24px] font-extrabold tracking-[-1.2px]">NXE<span className="text-[#26d45f]"> SkinPost</span></span>
        </a>
        <nav className="hidden items-center gap-8 text-[13px] font-semibold md:flex">
          <a className="transition hover:text-[#26d45f]" href="#koleksi">Koleksi skin</a>
          <a className="transition hover:text-[#26d45f]" href="#poster">Poster</a>
          <a className="transition hover:text-[#26d45f]" href="#batasan">Cara kerja</a>
        </nav>
        <a href="#mulai" className="inline-flex items-center gap-2 rounded-full border-2 border-[#005b2e] bg-[#141414] px-4 py-2.5 text-xs font-bold text-[#fafafa] transition hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#26d45f] md:px-5 md:text-sm" data-testid="link-start">
          Mulai dari sini <ArrowRight size={15} />
        </a>
      </header>

      <section id="top" className="relative mx-auto grid max-w-[1320px] items-center gap-10 px-5 pb-16 pt-8 md:grid-cols-[1.03fr_.97fr] md:px-10 md:pb-24 md:pt-12">
        <div className="relative z-[1] rise-in">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#404040] bg-[#141414] px-3 py-2 text-[11px] font-bold tracking-[.06em]">
            <span className="h-2 w-2 rounded-full bg-[#26d45f]" />
            TEMAN KOLEKSI SKIN MLBB
          </div>
          <h1 className="display-font max-w-[680px] text-[clamp(3.8rem,8vw,7.3rem)] font-extrabold leading-[.89] tracking-[-.075em]">
            Koleksi skinmu<br />jadi poster.<br /><span className="relative z-0 inline-block">Siap edit.<span className="absolute -bottom-1 left-0 -z-10 h-[30%] w-full -rotate-1 bg-[#26d45f]" /></span>
          </h1>
          <p className="mt-7 max-w-[480px] text-[15px] leading-7 text-[#b3b3b3] md:text-[17px]">Unggah screenshot koleksi skin, periksa kandidat hasil OCR, lalu pilih skin untuk poster. Tidak perlu Game ID atau password akun.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#mulai" className="inline-flex items-center gap-3 rounded-[15px] border-2 border-[#005b2e] bg-[#26d45f] px-5 py-4 text-sm font-bold text-[#0a0a0a] shadow-[4px_4px_0_#005b2e] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#005b2e]" data-testid="button-hero-start">Siapkan poster <ArrowDown size={17} /></a>
            <span className="inline-flex items-center gap-2 px-2 text-xs font-semibold text-[#b3b3b3]"><LockKeyhole size={15} /> Nggak perlu password akun MLBB kamu.</span>
          </div>
          <div className="mt-10 flex items-center gap-3 border-t border-[#404040] pt-5 text-xs text-[#b3b3b3]">
            <span className={`h-2 w-2 rounded-full ${catalogStatus === 'live' ? 'bg-[#26d45f]' : catalogStatus === 'fallback' ? 'bg-[#ef4444]' : 'animate-pulse bg-[#f6a00c]'}`} />
            {catalogStatus === 'live' ? 'Katalog MLBBDex berhasil dimuat' : catalogStatus === 'fallback' ? 'Katalog contoh aktif · API tidak terjangkau' : 'Memuat katalog skin'}
          </div>
        </div>
        <div className="relative mx-auto h-[430px] w-full max-w-[610px] md:h-[570px]">
          <div className="absolute left-[11%] top-[8%] h-[84%] w-[69%] rotate-[-7deg] overflow-hidden rounded-[31px] border-[3px] border-[#005b2e] bg-[#134d37] shadow-[9px_10px_0_#005b2e]">
            <img className="skin-art h-full w-full object-cover object-top" src="/assets/catalog/featured/lesley-angelic-agent.png" alt="Karya seni skin Lesley Angelic Agent" />
          </div>
          <div className="absolute right-[3%] top-[20%] h-[57%] w-[36%] rotate-[9deg] overflow-hidden rounded-[25px] border-[3px] border-[#005b2e] bg-[#134d37] shadow-[6px_7px_0_#005b2e]">
            <img className="skin-art h-full w-full object-cover object-top" src="/assets/catalog/featured/gusion-cosmic-gleam.png" alt="Karya seni skin Gusion Cosmic Gleam" />
          </div>
          <div className="absolute bottom-[4%] left-[2%] h-[44%] w-[33%] rotate-[8deg] overflow-hidden rounded-[24px] border-[3px] border-[#005b2e] bg-[#007a3d] shadow-[5px_6px_0_#005b2e]">
            <img className="skin-art h-full w-full object-cover object-top" src="/assets/catalog/featured/hayabusa-exorcist.png" alt="Karya seni skin Hayabusa Exorcist" />
          </div>
          <div className="absolute right-[3%] top-[3%] grid h-[92px] w-[92px] rotate-[8deg] place-items-center rounded-full border-2 border-[#005b2e] bg-[#26d45f] text-center text-[#0a0a0a] shadow-[4px_4px_0_#005b2e]">
            <span className="display-font text-[13px] font-extrabold leading-[1.05]">KOLEKSI<br />KAMU<br />CERITAMU</span>
          </div>
          <div className="absolute bottom-[10%] right-[3%] flex -rotate-3 items-center gap-2 rounded-full border-2 border-[#005b2e] bg-[#141414] px-4 py-3 text-xs font-bold shadow-[3px_3px_0_#005b2e]"><ShieldCheck size={16} /> Password tetap aman</div>
          <img className="absolute bottom-[-3%] right-[30%] h-[34%] rotate-[-9deg] rounded-[20px] border-[3px] border-[#005b2e] object-cover shadow-[5px_5px_0_#005b2e]" src="/assets/catalog/featured/alucard-obsidian-blade.png" alt="Karya seni skin Alucard Obsidian Blade" />
          <img className="absolute left-[1%] top-[2%] h-[29%] rotate-[8deg] rounded-[18px] border-[3px] border-[#005b2e] object-cover shadow-[4px_4px_0_#005b2e]" src="/assets/catalog/featured/dyrroth-orochi-chris.png" alt="Karya seni skin Dyrroth Orochi Chris" />
          <img className="absolute right-[1%] bottom-[1%] h-[24%] rotate-[7deg] rounded-[18px] border-[3px] border-[#005b2e] object-cover shadow-[4px_4px_0_#005b2e]" src="/assets/catalog/featured/lunox-divine-goddess.png" alt="Karya seni skin Lunox Divine Goddess" />
        </div>
      </section>

      <div className="overflow-hidden border-y-2 border-[#005b2e] bg-[#141414] py-3 text-[#fafafa]">
        <div className="ticker-track flex w-max items-center gap-7 whitespace-nowrap text-xs font-bold tracking-[.13em]">
          {Array.from({ length: 2 }, (_, i) => <span key={i} className="flex items-center gap-7">Punya skin apa aja? Cek di sini. <span className="h-2 w-2 rounded-full bg-[#26d45f]" /> Mau cek skin atau bikin poster? <span className="h-2 w-2 rounded-full bg-[#134d37]" /> Nggak perlu password akun MLBB kamu. <span className="h-2 w-2 rounded-full bg-[#26d45f]" /> OCR hanya menghasilkan kandidat <span className="h-2 w-2 rounded-full bg-[#134d37]" /></span>)}
        </div>
      </div>

      <section id="mulai" className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-12 md:grid-cols-[.8fr_1.2fr] md:items-end">
          <div>
            <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">01 / MULAI POSTER</p>
            <h2 className="display-font mt-4 text-4xl font-bold leading-[1] tracking-[-.05em] md:text-6xl">Mulai siapkan postermu.</h2>
            <p className="mt-5 max-w-[420px] text-sm leading-6 text-[#b3b3b3]">Tidak perlu menghubungkan akun. Langsung buka editor, unggah screenshot, lalu pilih skin yang benar-benar kamu miliki.</p>
            <p className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#b3b3b3]"><LockKeyhole size={15} className="text-[#26d45f]" /> Tidak perlu password akun MLBB.</p>
          </div>
          <div className="nxe-glass rounded-[26px] border-2 border-[#005b2e] bg-[#141414] p-6 shadow-[5px_5px_0_#005b2e] md:p-8">
            <div className="flex items-center gap-2 text-sm font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#26d45f] text-[#0a0a0a]">01</span> Persiapan poster</div>
            <p className="mt-3 text-xs leading-5 text-[#8c8c8c]">Data profil hanya demo. OCR membaca nama hero dan skin dari screenshot; hasilnya harus kamu konfirmasi sendiri.</p>
            <button type="button" onClick={handlePreparePoster} className="mt-6 flex w-full items-center justify-center gap-2 rounded-[14px] border-2 border-[#005b2e] bg-[#26d45f] px-5 py-4 text-sm font-extrabold text-[#0a0a0a] shadow-[4px_4px_0_#005b2e] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#005b2e]" data-testid="button-prepare-poster">Lanjut siapkan poster <ArrowRight size={16} /></button>
          </div>
        </div>
      </section>

      <section id="koleksi" className="border-y border-[#404040] bg-[#101010]">
        <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
            <div>
              <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">02 / KATALOG PILIHAN</p>
              <h2 className="display-font mt-4 max-w-[610px] text-4xl font-bold leading-[.98] tracking-[-.05em] md:text-6xl">Jelajahi skin<br className="hidden md:block" /> Mobile Legends</h2>
            </div>
            <p className="max-w-[315px] text-sm leading-6 text-[#b3b3b3]">Cari nama hero atau skin, lalu gunakan filter kategori. Data katalog diambil dari MLBBDex.</p>
          </div>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <label className="flex flex-1 items-center gap-3 nxe-glass rounded-[14px] border border-[#404040] bg-[#141414] px-4 py-3.5 focus-within:border-[#005b2e]">
              <Search size={17} className="text-[#b3b3b3]" />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setVisibleCount(24); }} placeholder="Cari hero atau skin..." className="w-full bg-transparent text-sm outline-none placeholder:text-[#666666]" data-testid="input-search-skins" />
            </label>
            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button key={filter.label} type="button" onClick={() => { setTag(tag === filter.value ? '' : filter.value); setVisibleCount(24); }} className={`rounded-full border px-4 py-3 text-xs font-bold transition ${tag === filter.value ? 'border-[#005b2e] bg-[#141414] text-[#fafafa]' : 'border-[#404040] bg-[#0a0a0a] hover:border-[#005b2e]'}`} data-testid={`button-filter-${filter.label.toLowerCase()}`}>{filter.label}</button>
              ))}
            </div>
          </div>
          {catalogStatus === 'loading' ? (
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[.71] animate-pulse rounded-[20px] bg-[#1f1f1f]" />)}</div>
          ) : catalog.length ? (
            <>
              <p className="mt-4 text-[11px] text-[#8c8c8c]">{catalogStatus === 'live' ? `Katalog MLBBDex aktif · ${catalogData.length.toLocaleString('id-ID')} skin tersedia.` : 'MLBBDex tidak dapat dijangkau; hanya katalog contoh yang ditampilkan.'}</p>
              <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              {catalog.slice(0, visibleCount).map((skin) => (
                <article key={skin.id} className="skin-card group relative aspect-[.71] overflow-hidden rounded-[20px] border-2 border-[#005b2e] bg-[#141414] shadow-[4px_4px_0_#005b2e]" data-testid={`card-skin-${skin.id}`}>
                  <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#173a2a] to-[#101010] px-3 text-center text-xs font-bold text-white/70">{skin.heroName}</div>
                  {skin.imageUrl && <img src={skin.imageUrl} alt={`${skin.heroName} — ${skin.skinName}`} className="skin-art relative h-full w-full object-cover object-top" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/95 via-[#050505]/0 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full border border-white/35 bg-[#141414]/70 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white">{skin.rarity}</span>
                  <div className="absolute inset-x-3 bottom-3 text-white">
                    <p className="text-[10px] font-medium text-white/70">{skin.heroName}</p>
                    <h3 className="mt-1 text-sm font-bold leading-tight">{skin.skinName}</h3>
                    <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#26d45f] px-2 py-1 text-[9px] font-bold text-[#0a0a0a]">
                      {getSkinTagImage(skin.tag) && <img src={getSkinTagImage(skin.tag)} alt="" className="h-4 w-4 object-contain" loading="lazy" />}
                      {skin.tag}
                    </span>
                  </div>
                </article>
              ))}
              </div>
              {catalog.length > visibleCount && <button type="button" onClick={() => setVisibleCount((count) => count + 24)} className="mt-7 w-full rounded-xl border border-[#404040] bg-[#141414] px-4 py-3 text-sm font-bold hover:border-[#26d45f]" data-testid="button-load-more-skins">Muat lebih banyak ({catalog.length - visibleCount} tersisa)</button>}
            </>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-[#005b2e] p-10 text-center text-sm text-[#b3b3b3]">Belum ada skin yang cocok. Coba kata kunci lain.</div>
          )}
          <div className="mt-5 flex items-center gap-2 text-[11px] text-[#8c8c8c]"><CircleHelp size={13} /> {catalogStatus === 'live' ? 'Katalog lengkap dimuat dari MLBBDex.' : 'Katalog contoh lokal ditampilkan sebagai fallback.'}</div>
        </div>
      </section>

      <section id="poster" className="border-y border-[#303030] bg-[#101010]">
        <div className="mx-auto grid max-w-[1320px] gap-8 px-5 py-16 md:grid-cols-[1.1fr_.9fr] md:items-center md:px-10 md:py-20">
          <div>
            <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">02 / PERSIAPAN EDITOR</p>
            <h2 className="display-font mt-4 text-4xl font-bold leading-[.98] tracking-[-.05em] md:text-5xl">Susun dulu, lalu lanjut edit.</h2>
            <p className="mt-4 max-w-[490px] text-sm leading-6 text-[#b3b3b3]">Atur judul, pilih gaya warna, tentukan skin unggulan, lalu lihat pratinjau poster akunmu.</p>
          </div>
          <a href="#mulai" className="group flex items-center justify-between gap-4 rounded-[22px] border-2 border-[#005b2e] bg-[#141414] p-5 shadow-[4px_4px_0_#005b2e] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#005b2e] md:p-7">
            <span><span className="mono-font block text-[10px] tracking-[.13em] text-[#26d45f]">TANPA LOGIN</span><span className="mt-2 block text-lg font-extrabold">Mulai persiapan poster</span><span className="mt-1 block text-xs text-[#8c8c8c]">Unggah screenshot koleksi skin</span></span>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#26d45f] text-[#0a0a0a] transition group-hover:translate-x-1"><ArrowRight /></span>
          </a>
        </div>
      </section>

      <section className="bg-[#141414] text-[#fafafa]">
        <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-16 md:grid-cols-[.8fr_1.2fr] md:px-10 md:py-20">
          <div>
            <p className="mono-font text-[11px] tracking-[.14em] text-[#26d45f]">BIAR NGGAK RIBET</p>
            <h2 className="display-font mt-4 text-4xl font-bold leading-[1] tracking-[-.05em] md:text-5xl">Mau cek skin<br />atau bikin poster?</h2>
          </div>
          <div className="grid gap-7 sm:grid-cols-2">
            <div className="border-l border-[#fafafa]/20 pl-5">
              <span className="mono-font text-xs text-[#26d45f]">01</span>
              <h3 className="mt-3 text-lg font-bold">Cari skin jadi lebih gampang.</h3>
              <p className="mt-2 text-sm leading-6 text-[#b3b3b3]">Jelajahi katalog pilihan, cari nama hero, lalu saring skin berdasarkan tag.</p>
            </div>
            <div className="border-l border-[#fafafa]/20 pl-5">
              <span className="mono-font text-xs text-[#26d45f]">02</span>
              <h3 className="mt-3 text-lg font-bold">Pamerkan koleksi skinmu.</h3>
              <p className="mt-2 text-sm leading-6 text-[#b3b3b3]">Pilih skin yang kamu miliki, susun ke dalam 50 slot, lalu ekspor poster.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="batasan" className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-8 md:grid-cols-[.8fr_1.2fr]">
          <div>
            <p className="mono-font text-[11px] font-medium tracking-[.14em] text-[#26d45f]">CARA KERJA & BATASAN</p>
            <h2 className="display-font mt-4 text-4xl font-bold tracking-[-.05em] md:text-5xl">Transparan soal data.</h2>
          </div>
          <div className="space-y-4 text-sm leading-6 text-[#b3b3b3]">
            <p><strong className="text-[#fafafa]">Katalog:</strong> nama hero, skin, kategori, rarity, dan artwork dimuat dari MLBBDex. Jika API tidak tersedia, aplikasi menampilkan enam contoh lokal dan memberi label fallback.</p>
            <p><strong className="text-[#fafafa]">OCR:</strong> hanya mencocokkan nama hero dan nama skin. Hasilnya kandidat, bukan bukti kepemilikan; periksa dan pilih sendiri.</p>
            <p><strong className="text-[#fafafa]">Bukan pemeriksaan akun resmi:</strong> aplikasi tidak mengambil data kepemilikan dari server MLBB, tidak meminta Game ID, password, atau kode verifikasi.</p>
            <p><strong className="text-[#fafafa]">Pembayaran:</strong> tidak ada sistem kredit atau pembayaran aktif di versi ini.</p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#404040]">
        <div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-3 px-5 py-7 text-xs text-[#8c8c8c] sm:flex-row sm:items-center md:px-10">
          <a href="#top" className="display-font text-lg font-extrabold tracking-[-.7px] text-[#fafafa]">NXE<span className="text-[#26d45f]"> SkinPost</span></a>
          <p>Teman koleksi skin MLBB. Jangan pernah bagikan password akunmu.</p>
          <span className="mono-font">NXE SKINPOST / ID</span>
        </div>
      </footer>
    </main>
  );
}
