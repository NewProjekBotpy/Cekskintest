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
  const inputClass = "min-w-0 w-full rounded-md border border-[#7fd0ff]/40 bg-[#071b2d] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[#a8c9e4]/60 focus:border-[#a8e5ff] focus:ring-1 focus:ring-[#7fd0ff]/40";

  return (
    <div className="mt-6 w-full space-y-3" data-testid="mlbb-profile-header">
      <style>{HEADER_CSS}</style>

      <section
        className="relative isolate w-full overflow-hidden rounded-[14px] border border-[#3b82c4]/60 bg-[#123b67] shadow-[0_0_34px_rgba(56,130,230,.2)]"
        style={{ aspectRatio: '16 / 9', backgroundImage: "url('/poster/profile-default.png')", backgroundSize: 'cover', backgroundPosition: 'center' }}
        aria-label="Pratinjau profil akun Mobile Legends"
      >
        <div className="absolute inset-0 -z-0 bg-gradient-to-r from-[#061a30]/85 via-[#092b4b]/45 to-transparent" />
        <div className="absolute inset-0 -z-0 bg-gradient-to-t from-[#06182b]/65 via-transparent to-white/[0.03]" />

        <div className="absolute left-[3%] top-[7%] z-10 grid aspect-square w-[13%] place-items-center overflow-hidden rounded-[18%] border-2 border-[#d9a441] bg-[#0b2a4a] shadow-[0_3px_12px_rgba(0,0,0,.5)]">
          <img src="/poster/avatar-default.svg" alt="Emblem avatar default" className="h-full w-full object-cover" />
        </div>

        <div className="absolute left-[18%] right-[4%] top-[8%] z-10 min-w-0" style={{ fontFamily: FONT }}>
          <h2 className="truncate text-[clamp(13px,2.5vw,27px)] font-extrabold leading-tight text-white drop-shadow-md">
            {p?.nickname ?? 'Nama Pemain'}
          </h2>
          {p ? (
            <p className="mt-1 truncate text-[clamp(9px,1.25vw,14px)] text-[#d6eaff]">
              {p.userId} ({p.zoneId}) · {p.region.display}
            </p>
          ) : (
            <p className="mt-1 text-[clamp(9px,1.2vw,13px)] text-[#d6eaff]/80">Profil Mobile Legends</p>
          )}
        </div>

        {p ? (
          <div className="absolute bottom-[13%] left-[3%] z-10 grid w-[52%] grid-cols-2 gap-1.5" style={{ fontFamily: FONT }}>
            <div className="min-w-0 rounded-md border border-[#b9dfff]/35 bg-[#06223d]/90 px-2 py-1.5 text-[#f3e1b6] shadow-sm">
              <span className="block text-[clamp(7px,.9vw,10px)] font-semibold uppercase tracking-wider text-[#b9dfff]/75">Rank sekarang</span>
              <span className="mt-0.5 block break-words text-[clamp(9px,1.35vw,15px)] font-bold leading-tight">{p.rankSekarang.display}</span>
            </div>
            <div className="min-w-0 rounded-md border border-[#b9dfff]/35 bg-[#06223d]/90 px-2 py-1.5 text-[#f3e1b6] shadow-sm">
              <span className="block text-[clamp(7px,.9vw,10px)] font-semibold uppercase tracking-wider text-[#b9dfff]/75">Rank tertinggi</span>
              <span className="mt-0.5 block break-words text-[clamp(9px,1.35vw,15px)] font-bold leading-tight">{p.rankTertinggi.display}</span>
            </div>
            <div className="col-span-2 flex flex-wrap gap-1.5">
              <span className="rounded border border-white/20 bg-[#082b4a]/90 px-2 py-1 text-[clamp(8px,1vw,11px)] text-white">Lv. {p.level.display}</span>
              <span className="rounded border border-white/20 bg-[#082b4a]/90 px-2 py-1 text-[clamp(8px,1vw,11px)] text-white">{p.creditScore} Credit</span>
            </div>
          </div>
        ) : (
          <div className="absolute bottom-[15%] left-[3%] z-10 rounded-md border border-white/20 bg-[#082b4a]/85 px-2 py-1 text-[clamp(8px,1vw,11px)] tracking-wider text-white/80" style={{ fontFamily: FONT }}>
            MOBILE LEGENDS · BANG BANG
          </div>
        )}

        <div className="absolute bottom-[3%] right-[3%] z-10 text-[clamp(7px,.85vw,10px)] font-semibold tracking-[.12em] text-white/55" style={{ fontFamily: FONT }}>
          MLBB PROFILE
        </div>
      </section>

      <section className="rounded-xl border border-[#315b4c] bg-[#0d1915] p-3 sm:p-4" aria-label="Form pencarian profil">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-[.14em] text-[#8ee0ad] sm:text-sm">Cari profil akun</h3>
          <span className="text-[10px] text-[#8da99a]">Game ID + Zone ID</span>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(82px,.48fr)] gap-2">
          <label className="min-w-0">
            <span className="mb-1 block text-[11px] text-[#b9c9bf]">Game ID</span>
            <input id="mlbb-game-id" inputMode="numeric" autoComplete="off" value={userId}
              onChange={(e) => onUserIdChange(e.target.value.replace(/\D/g, '').slice(0, 20))}
              onKeyDown={(e) => { if (e.key === 'Enter' && canRead) onRead(); }}
              placeholder="Masukkan Game ID" className={inputClass} data-testid="input-game-id" />
          </label>
          <label className="min-w-0">
            <span className="mb-1 block text-[11px] text-[#b9c9bf]">Zone ID</span>
            <input id="mlbb-zone-id" inputMode="numeric" autoComplete="off" value={zoneId}
              onChange={(e) => onZoneIdChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
              onKeyDown={(e) => { if (e.key === 'Enter' && canRead) onRead(); }}
              placeholder="Zone" className={inputClass} data-testid="input-zone-id" />
          </label>
        </div>
        <button type="button" onClick={onRead} disabled={!canRead}
          className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#7fd0ff]/55 bg-[#0b3a63] px-4 py-2 text-sm font-bold text-[#eff9ff] shadow-sm transition hover:bg-[#145184] disabled:cursor-not-allowed disabled:opacity-45"
          style={{ fontFamily: FONT }} data-testid="button-read-profile">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />}
          {loading ? 'Membaca profil…' : 'Baca Profil'}
        </button>
        {error && <p role="alert" className="mt-2 break-words text-xs text-[#ffd0d0]">{error}</p>}
      </section>
    </div>
  );
}
