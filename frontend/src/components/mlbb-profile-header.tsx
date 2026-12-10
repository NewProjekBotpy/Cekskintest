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

export default function MlbbProfileHeader({ userId, zoneId, onUserIdChange, onZoneIdChange, onRead, loading, error, profile }: Props) {
  const p = profile?.profil;
  const canRead = !loading && userId.trim().length > 0 && zoneId.trim().length > 0;
  const inputClass = "min-w-0 rounded-[5px] border border-[#7fd0ff]/45 bg-[#06223d]/75 px-2 py-1.5 text-[clamp(10px,1.5vw,17px)] text-white outline-none placeholder:text-[#a8c9e4]/65 focus:border-[#a8e5ff] focus:ring-1 focus:ring-[#7fd0ff]/40";

  return (
    <section
      className="relative mt-6 w-full overflow-hidden rounded-[14px] border border-[#3b82c4]/55 bg-[#1d4f85] shadow-[0_0_34px_rgba(56,130,230,.22)]"
      style={{ aspectRatio: '16 / 9', backgroundImage: "url('/poster/profile-default.png')", backgroundSize: 'cover', backgroundPosition: 'center' }}
      data-testid="mlbb-profile-header"
      aria-label="Profil akun Mobile Legends"
    >
      <style>{HEADER_CSS}</style>
      <div className="absolute inset-0 bg-gradient-to-r from-[#061a30]/75 via-[#092b4b]/42 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#06182b]/45 via-transparent to-white/[0.04]" />

      <div className="absolute left-[2%] top-[5%] grid aspect-square w-[13.5%] place-items-center overflow-hidden rounded-[18%] border-[2px] border-[#d9a441] bg-[#0b2a4a] shadow-[0_3px_12px_rgba(0,0,0,.45)]">
        <img src="/poster/avatar-default.svg" alt="Emblem avatar default" className="h-full w-full object-cover" />
      </div>

      <div className="absolute left-[17.5%] top-[6%] flex w-[70%] flex-col gap-[1.2%]" style={{ fontFamily: FONT }}>
        <h2 className="truncate text-[clamp(14px,2.5vw,30px)] font-extrabold leading-tight text-white drop-shadow-md">
          {p?.nickname ?? 'Nama Pemain'}
        </h2>
        <div className="mt-[1%] grid grid-cols-[minmax(0,1fr)_minmax(0,.62fr)] gap-[1.5%]">
          <label className="sr-only" htmlFor="mlbb-game-id">Game ID</label>
          <input id="mlbb-game-id" inputMode="numeric" autoComplete="off" value={userId}
            onChange={(e) => onUserIdChange(e.target.value.replace(/\D/g, '').slice(0, 20))}
            onKeyDown={(e) => { if (e.key === 'Enter' && canRead) onRead(); }}
            placeholder="Game ID" className={inputClass} data-testid="input-game-id" />
          <label className="sr-only" htmlFor="mlbb-zone-id">Zone ID</label>
          <input id="mlbb-zone-id" inputMode="numeric" autoComplete="off" value={zoneId}
            onChange={(e) => onZoneIdChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
            onKeyDown={(e) => { if (e.key === 'Enter' && canRead) onRead(); }}
            placeholder="Zone ID" className={inputClass} data-testid="input-zone-id" />
        </div>
        <div className="mt-[1%] flex flex-wrap items-center gap-[2%]">
          <span className="text-[clamp(9px,1.25vw,15px)] text-[#d6eaff]">
            {p ? p.region.display : 'ID Akun · Server'}
          </span>
          <button type="button" onClick={onRead} disabled={!canRead}
            className="inline-flex items-center gap-1 rounded-[5px] border border-[#7fd0ff]/65 bg-[#0b3a63]/85 px-[1.1em] py-[.35em] text-[clamp(9px,1.3vw,16px)] font-bold text-[#eff9ff] shadow-sm backdrop-blur-sm transition hover:bg-[#145184] disabled:cursor-not-allowed disabled:opacity-45"
            style={{ fontFamily: FONT }} data-testid="button-read-profile">
            {loading ? <Loader2 className="h-[1em] w-[1em] animate-spin" /> : <ScanText className="h-[1em] w-[1em]" />}
            {loading ? 'Membaca…' : 'Baca Profil'}
          </button>
        </div>
        {error && <p role="alert" className="mt-1 max-w-full break-words text-[clamp(8px,1.05vw,13px)] text-[#ffd0d0]">{error}</p>}
      </div>

      {p ? (
        <div className="absolute left-[2%] top-[55%] flex w-[46%] flex-col gap-[7%] text-[clamp(8px,1.15vw,14px)] text-[#e6f5ff]" style={{ fontFamily: FONT }}>
          <div className="grid grid-cols-2 gap-2">
            <span className="rounded border border-white/20 bg-[#082b4a]/75 px-2 py-1.5 text-center leading-tight">{p.rankSekarang.display}</span>
            <span className="rounded border border-white/20 bg-[#082b4a]/75 px-2 py-1.5 text-center leading-tight">{p.rankTertinggi.display}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            <span className="rounded border border-white/20 bg-[#082b4a]/75 px-1.5 py-1">Lv. {p.level.display}</span>
            <span className="rounded border border-white/20 bg-[#082b4a]/75 px-1.5 py-1">{p.creditScore} Credit</span>
          </div>
        </div>
      ) : (
        <div className="absolute left-[2%] top-[56%] w-[13.5%] text-center text-[clamp(8px,1.05vw,13px)] text-[#d8edff]/80" style={{ fontFamily: FONT }}>RANK</div>
      )}

      <div className="absolute bottom-[3%] left-[2%] text-[clamp(7px,.9vw,11px)] font-semibold tracking-[.12em] text-white/55" style={{ fontFamily: FONT }}>
        MOBILE LEGENDS · BANG BANG
      </div>
    </section>
  );
}
