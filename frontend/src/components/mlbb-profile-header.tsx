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

export default function MlbbProfileHeader({
  userId, zoneId, onUserIdChange, onZoneIdChange, onRead, loading, error, profile,
}: Props) {
  const p = profile?.profil;
  const canRead = !loading && userId.length > 0 && zoneId.length > 0;

  return (
    <div
      className="relative mt-6 w-full overflow-hidden rounded-2xl border border-[#53b8ff]/50 bg-[#073b75] shadow-[0_12px_38px_rgba(15,91,170,.24)]"
      style={{ aspectRatio: '16 / 9', backgroundImage: "url('/poster/profile-default.png')", backgroundSize: 'cover', backgroundPosition: 'center' }}
      data-testid="mlbb-profile-header"
    >
      <style>{HEADER_CSS}</style>

      <div className="absolute left-[17.5%] top-[5.5%] flex w-[37%] flex-col gap-[1.8%] sm:w-[39%]">
        <h3 className="truncate text-[clamp(13px,2.4vw,34px)] font-bold leading-tight text-white drop-shadow-md" style={{ fontFamily: FONT }}>
          {p?.nickname ?? 'Nama Pemain'}
        </h3>
        <div className="flex flex-wrap items-center gap-[.35em] text-[clamp(9px,1.35vw,19px)] text-[#e4f5ff]" style={{ fontFamily: FONT }}>
          <span className="opacity-90">ID:</span>
          <label className="sr-only" htmlFor="mlbb-game-id">Game ID</label>
          <input id="mlbb-game-id" inputMode="numeric" value={userId} onChange={(e) => onUserIdChange(e.target.value.replace(/\D/g, '').slice(0, 20))} placeholder="Game ID" className="w-[10ch] min-w-0 rounded border border-[#9bdcff]/60 bg-[#062b55]/80 px-[.35em] py-[.12em] text-white outline-none placeholder:text-[#c4e8ff]/60 focus:border-white" style={{ fontFamily: FONT }} data-testid="input-game-id" />
          <span>(</span>
          <label className="sr-only" htmlFor="mlbb-zone-id">Zone ID</label>
          <input id="mlbb-zone-id" inputMode="numeric" value={zoneId} onChange={(e) => onZoneIdChange(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="Zone" className="w-[5ch] min-w-0 rounded border border-[#9bdcff]/60 bg-[#062b55]/80 px-[.35em] py-[.12em] text-white outline-none placeholder:text-[#c4e8ff]/60 focus:border-white" style={{ fontFamily: FONT }} data-testid="input-zone-id" />
          <span>)</span>
        </div>
        {p && <p className="truncate text-[clamp(8px,1.1vw,15px)] text-[#d5edff] drop-shadow" style={{ fontFamily: FONT }}>{p.region.display} · {p.level.display}</p>}
        <button type="button" onClick={onRead} disabled={!canRead} className="mt-[1%] inline-flex w-fit items-center gap-1.5 rounded-md border border-[#a7e1ff]/70 bg-[#073b70]/90 px-[.9em] py-[.38em] text-[clamp(9px,1.2vw,16px)] font-bold text-white shadow-md backdrop-blur-sm transition hover:bg-[#0c5795] disabled:cursor-not-allowed disabled:opacity-45" style={{ fontFamily: FONT }} data-testid="button-read-profile">
          {loading ? <Loader2 className="h-[1.05em] w-[1.05em] animate-spin" /> : <ScanText className="h-[1.05em] w-[1.05em]" />}
          {loading ? 'Memuat…' : 'Baca Profil'}
        </button>
        {error && <p role="alert" className="max-w-full text-[clamp(8px,1vw,13px)] text-[#ffe0e0] drop-shadow" style={{ fontFamily: FONT }}>{error}</p>}
      </div>

      {p && (
        <>
          <div className="absolute left-[2%] top-[37%] w-[9.5%] text-center text-[clamp(8px,1.05vw,14px)] font-semibold text-white drop-shadow" style={{ fontFamily: FONT }}>{p.rankSekarang.display}</div>
          <div className="absolute left-[23%] top-[37%] w-[9.5%] text-center text-[clamp(8px,1.05vw,14px)] font-semibold text-white drop-shadow" style={{ fontFamily: FONT }}>{p.rankTertinggi.display}</div>
        </>
      )}
    </div>
  );
}
