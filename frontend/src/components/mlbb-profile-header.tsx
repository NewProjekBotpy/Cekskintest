import { Loader2, ScanText } from 'lucide-react';
import type { MlbbStalkResponse } from '@/lib/mlbb-stalk';

type Props = {
  userId: string;
  zoneId: string;
  onUserIdChange: (value: string) => void;
  onZoneIdChange: (value: string) => void;
  onRead: () => void;
  loading: boolean;
  error: string;
  profile: MlbbStalkResponse | null;
};

const FONT = "'AscenderSansW01-Regular', sans-serif";
const HEADER_CSS = "@font-face { font-family: 'AscenderSansW01-Regular'; src: url('/fonts/Ascender_Sans_W01_Regular.ttf') format('truetype'); font-display: swap; }";

export default function MlbbProfileHeader({
  userId,
  zoneId,
  onUserIdChange,
  onZoneIdChange,
  onRead,
  loading,
  error,
  profile,
}: Props) {
  const p = profile?.profil;
  const canRead = !loading && userId.trim().length > 0 && zoneId.trim().length > 0;

  const fieldClass =
    'mt-1.5 h-11 w-full min-w-0 rounded-xl border border-white/10 bg-[#080f14] px-3 font-mono text-sm text-white outline-none transition placeholder:text-[#647681] focus:border-[#55c9f1] focus:ring-2 focus:ring-[#55c9f1]/15';

  return (
    <section
      className="mt-6 overflow-hidden rounded-[22px] border border-[#4775a2]/60 bg-[#0c1824] shadow-[0_18px_55px_rgba(0,0,0,.38)]"
      data-testid="mlbb-profile-header"
      aria-label="Profil akun Mobile Legends"
    >
      <style>{HEADER_CSS}</style>

      <div
        className="relative isolate min-h-[218px] overflow-hidden sm:min-h-[250px]"
        style={{
          backgroundImage: "url('/poster/profile-default.png')",
          backgroundSize: 'cover',
          backgroundPosition: 'center right',
        }}
      >
        <div className="absolute inset-0 -z-0 bg-gradient-to-r from-[#07182b]/95 via-[#0b2945]/80 to-[#0b2945]/15" />
        <div className="absolute inset-0 -z-0 bg-gradient-to-t from-[#071522]/55 via-transparent to-white/[0.03]" />

        <div className="relative z-10 flex min-h-[218px] items-center gap-3.5 p-4 sm:min-h-[250px] sm:gap-5 sm:p-6">
          <div className="relative h-[76px] w-[76px] shrink-0 rounded-[20px] bg-gradient-to-br from-[#f4d28c] via-[#a77a38] to-[#f3d28e] p-[3px] shadow-[0_8px_30px_rgba(0,0,0,.45)] sm:h-[104px] sm:w-[104px] sm:rounded-[25px]">
            <div className="h-full w-full overflow-hidden rounded-[17px] border border-[#f7dfac]/70 bg-[#071c31] sm:rounded-[22px]">
              <img src="/poster/avatar-default.svg" alt="Emblem avatar default" className="h-full w-full object-cover" />
            </div>
            <span className="absolute -bottom-2 -right-2 rounded-full border border-[#70d8ff]/60 bg-[#082c48] px-2 py-1 text-[8px] font-black tracking-wider text-[#b6ecff] shadow-lg">MLBB</span>
          </div>

          <div className="min-w-0 max-w-[min(100%,460px)] flex-1" style={{ fontFamily: FONT }}>
            <p className="mb-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-[#a6d9f5] sm:text-[10px]">Player profile</p>
            <h2 className="break-words text-[clamp(1.25rem,5vw,2.25rem)] font-extrabold leading-[1.05] tracking-[-.035em] text-white drop-shadow-[0_2px_8px_rgba(0,0,0,.45)]">
              {p?.nickname ?? 'Nama Pemain'}
            </h2>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px] text-[#e4f2fb] sm:text-xs">
              <span className="rounded-lg border border-white/20 bg-[#071c31]/55 px-2.5 py-1.5 font-semibold backdrop-blur-sm">
                {p ? 'ID ' + p.userId + ' (' + p.zoneId + ')' : 'Game ID · Zone ID'}
              </span>
              {p && <span className="rounded-lg border border-white/20 bg-[#071c31]/55 px-2.5 py-1.5 font-semibold backdrop-blur-sm">{p.region.display}</span>}
            </div>
            {p && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                <span className="rounded-md border border-[#9cceff]/35 bg-[#0b3152]/65 px-2 py-1 text-[9px] font-bold text-[#d5eeff] sm:text-[10px]">Rank · {p.rankSekarang.display}</span>
                <span className="rounded-md border border-[#e7c77e]/40 bg-[#342a19]/75 px-2 py-1 text-[9px] font-bold text-[#ffe7ad] sm:text-[10px]">Peak · {p.rankTertinggi.display}</span>
              </div>
            )}
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-3 right-4 hidden text-right font-mono text-[9px] font-bold tracking-[.22em] text-white/45 sm:block">
          <span className="block">BATTLE PROFILE</span>
          <span className="mt-1 block text-[8px] tracking-[.12em]">NXE SKINPOST</span>
        </div>
      </div>

      <div className="border-t border-white/[0.08] bg-gradient-to-b from-[#101f2a] to-[#0b141b] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#dceaf2]">Hubungkan akun</p>
            <p className="mt-0.5 text-[10px] text-[#8398a5]">Masukkan Game ID dan Zone ID sesuai profil MLBB.</p>
          </div>
          {p && <span className="rounded-full border border-[#26d45f]/25 bg-[#26d45f]/10 px-2.5 py-1 text-[9px] font-bold text-[#79e49e]">Profil berhasil dibaca</span>}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,.7fr)_auto] sm:items-end sm:gap-3">
          <label className="block min-w-0">
            <span className="text-[10px] font-bold text-[#a9bbc6]">Game ID</span>
            <input
              id="mlbb-game-id"
              inputMode="numeric"
              autoComplete="off"
              value={userId}
              onChange={(e) => onUserIdChange(e.target.value.replace(/\D/g, '').slice(0, 20))}
              onKeyDown={(e) => { if (e.key === 'Enter' && canRead) onRead(); }}
              placeholder="Contoh: 1506907318"
              className={fieldClass}
              data-testid="input-game-id"
            />
          </label>
          <label className="block min-w-0">
            <span className="text-[10px] font-bold text-[#a9bbc6]">Zone ID</span>
            <input
              id="mlbb-zone-id"
              inputMode="numeric"
              autoComplete="off"
              value={zoneId}
              onChange={(e) => onZoneIdChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
              onKeyDown={(e) => { if (e.key === 'Enter' && canRead) onRead(); }}
              placeholder="Contoh: 16289"
              className={fieldClass}
              data-testid="input-zone-id"
            />
          </label>
          <button
            type="button"
            onClick={onRead}
            disabled={!canRead}
            className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#76cbef]/40 bg-gradient-to-r from-[#147ba8] to-[#125d85] px-5 text-xs font-extrabold text-white shadow-[0_7px_18px_rgba(0,0,0,.2)] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8edfff] disabled:cursor-not-allowed disabled:opacity-45 sm:col-span-1"
            style={{ fontFamily: FONT }}
            data-testid="button-read-profile"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />}
            {loading ? 'Membaca…' : 'Baca Profil'}
          </button>
        </div>

        {error && <p role="alert" className="mt-3 rounded-lg border border-[#e66c6c]/25 bg-[#5b2020]/20 px-3 py-2 text-[11px] leading-5 text-[#ffaaaa]">{error}</p>}
        <p className="mt-3 text-[9px] leading-4 text-[#6f838e]">Data profil diambil setelah tombol ditekan. Baca profil ulang hanya bila diperlukan karena API memiliki batas permintaan.</p>
      </div>
    </section>
  );
}
