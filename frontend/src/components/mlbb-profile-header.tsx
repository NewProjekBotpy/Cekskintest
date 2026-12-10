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

const HEADER_CSS = `
@font-face {
  font-family: 'AscenderSansW01-Regular';
  src: url('/fonts/Ascender_Sans_W01_Regular.ttf') format('truetype');
  font-display: swap;
}`;

/**
 * Header profil gaya in-game MLBB: avatar di kiri, nama dan ID (Game ID + Zone ID)
 * di kanan avatar. Latar memakai profile-default.png (16:9); posisi memakai persen.
 */
export default function MlbbProfileHeader({ userId, zoneId, onUserIdChange, onZoneIdChange, onRead, loading, error, profile }: Props) {
  const p = profile?.profil;
  const canRead = !loading && userId.length > 0 && zoneId.length > 0;

  return (
    <div
      className="relative mt-6 w-full overflow-hidden rounded-[14px] border border-[#3b82c4]/50 bg-[#1d4f85] shadow-[0_0_40px_rgba(56,130,230,.35)]"
      style={{ aspectRatio: '16 / 9', backgroundImage: "url('/poster/profile-default.png')", backgroundSize: 'cover', backgroundPosition: 'center' }}
      data-testid="mlbb-profile-header"
    >
      <style>{HEADER_CSS}</style>

      <div className="absolute left-[1.8%] top-[4.6%] grid aspect-square w-[13.5%] place-items-center overflow-hidden rounded-[18%] border-2 border-[#d9a441] bg-[#0b2a4a] text-[#7fd0ff]" aria-hidden="true">
        <img src="/poster/avatar-default.svg" alt="Emblem default" className="h-full w-full object-cover" />
      </div>

      <div className="absolute left-[17.5%] top-[5.5%] flex w-[36%] flex-col gap-[2.2%]">
        <h3 className="truncate text-[clamp(14px,2.4vw,34px)] font-bold leading-none text-white" style={{ fontFamily: FONT }}>
          {p?.nickname ?? 'Nama Pemain'}
        </h3>

        <div className="flex flex-wrap items-center gap-[0.5em] text-[clamp(10px,1.5vw,20px)] text-[#cfe8ff]" style={{ fontFamily: FONT }}>
          <span className="opacity-80">ID:</span>
          <label className="sr-only" htmlFor="mlbb-game-id">Game ID</label>
          <input id="mlbb-game-id" inputMode="numeric" value={userId} onChange={(e) => onUserIdChange(e.target.value.replace(/\D/g, '').slice(0, 20))} placeholder="Game ID" className="w-[11ch] rounded-[4px] border border-[#7fd0ff]/40 bg-[#06223d]/70 px-[0.4em] py-[0.15em] text-white outline-none placeholder:text-[#7fd0ff]/50 focus:border-[#7fd0ff]" style={{ fontFamily: FONT }} data-testid="input-game-id" />
          <span>(</span>
          <label className="sr-only" htmlFor="mlbb-zone-id">Zone ID</label>
          <input id="mlbb-zone-id" inputMode="numeric" value={zoneId} onChange={(e) => onZoneIdChange(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="Zone" className="w-[6ch] rounded-[4px] border border-[#7fd0ff]/40 bg-[#06223d]/70 px-[0.4em] py-[0.15em] text-white outline-none placeholder:text-[#7fd0ff]/50 focus:border-[#7fd0ff]" style={{ fontFamily: FONT }} data-testid="input-zone-id" />
          <span>)</span>
        </div>

        {p && <p className="text-[clamp(9px,1.2vw,16px)] text-[#9fc4e6]" style={{ fontFamily: FONT }}>{p.region.display}</p>}

        <button type="button" onClick={onRead} disabled={!canRead} className="mt-[1%] inline-flex w-fit items-center gap-2 rounded-[6px] border border-[#7fd0ff]/60 bg-[#0b3a63]/80 px-[1.2em] py-[0.45em] text-[clamp(10px,1.4vw,18px)] font-bold text-[#e6f5ff] backdrop-blur-sm transition hover:bg-[#124b7d] disabled:cursor-not-allowed disabled:opacity-40" style={{ fontFamily: FONT }} data-testid="button-read-profile">
          {loading ? <Loader2 className="h-[1.1em] w-[1.1em] animate-spin" /> : <ScanText className="h-[1.1em] w-[1.1em]" />}
          {loading ? 'Membuat…' : 'Baca Profil'}
        </button>

        {error && <p role="alert" className="text-[clamp(9px,1.2vw,14px)] text-[#ffb4b4]" style={{ fontFamily: FONT }}>{error}</p>}
      </div>

      {p && (
        <>
          <div className="absolute left-[2%] top-[37%] w-[9.5%] text-center text-[clamp(8px,1.1vw,14px)] text-[#e6f5ff]" style={{ fontFamily: FONT }}>{p.rankSekarang.display}</div>
          <div className="absolute left-[23%] top-[37%] w-[9.5%] text-center text-[clamp(8px,1.1vw,14px)] text-[#e6f5ff]" style={{ fontFamily: FONT }}>{p.rankTertinggi.display}</div>
        </>
      )}
    </div>
  );
}
