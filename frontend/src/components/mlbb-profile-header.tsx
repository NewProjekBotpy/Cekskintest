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
const CSS = `
@font-face {
  font-family: 'AscenderSansW01-Regular';
  src: url('/fonts/Ascender_Sans_W01_Regular.ttf') format('truetype');
  font-display: swap;
}
.nxe-profile {
  isolation: isolate;
  aspect-ratio: 16 / 9;
  background:
    linear-gradient(90deg, rgba(3,19,37,.76) 0%, rgba(5,29,54,.48) 47%, rgba(4,24,47,.08) 100%),
    linear-gradient(0deg, rgba(3,17,33,.66), transparent 42%),
    url('/poster/profile-default.png') center / cover no-repeat;
  font-family: 'AscenderSansW01-Regular', Arial, sans-serif;
}
.nxe-glass {
  background: linear-gradient(135deg, rgba(5,37,66,.88), rgba(7,25,47,.66));
  border: 1px solid rgba(166,218,255,.34);
  box-shadow: inset 0 1px rgba(255,255,255,.09), 0 3px 14px rgba(0,0,0,.18);
  backdrop-filter: blur(2px);
}
.nxe-rank-emblem {
  clip-path: polygon(50% 0, 91% 22%, 100% 67%, 50% 100%, 0 67%, 9% 22%);
  background: linear-gradient(145deg,#fff0b8 0%,#d5a54d 34%,#5c8fc7 65%,#172f60 100%);
  filter: drop-shadow(0 2px 5px rgba(0,0,0,.5));
}
.nxe-stat-ring {
  border: 2px solid rgba(189,139,193,.78);
  box-shadow: 0 0 0 5px rgba(10,23,48,.32), inset 0 0 18px rgba(189,139,193,.12), 0 0 15px rgba(189,139,193,.22);
  background: radial-gradient(circle,rgba(8,24,45,.88) 55%,rgba(39,34,62,.58) 100%);
}
.nxe-stat-ring.gold {
  border-color: rgba(224,202,150,.82);
  box-shadow: 0 0 0 5px rgba(10,23,48,.32), inset 0 0 18px rgba(224,202,150,.12), 0 0 15px rgba(224,202,150,.18);
}
`;

export default function MlbbProfileHeader({ profile }: Props) {
  const p = profile?.profil;
  const career = profile?.statistikKarier;
  const currentRank = p?.rankSekarang.display ?? 'Mythical Honor';
  const highestRank = p?.rankTertinggi.display ?? 'Mythical Immortal';
  const nickname = p?.nickname ?? 'Faxml Store';
  const gameId = p?.userId ?? 192303771;
  const zoneId = p?.zoneId ?? 2005;
  const level = p?.level.display ?? '110';
  const matches = career?.totalMatch ?? 423;
  const winRate = career?.winRate ?? 62.88;
  const stars = p?.rankSekarang.stars;

  return (
    <section className="nxe-profile relative mt-6 w-full overflow-hidden rounded-[14px] border border-[#5c91c3]/75 shadow-[0_0_34px_rgba(56,130,230,.22)]" data-testid="mlbb-profile-header" aria-label="Pratinjau profil Mobile Legends">
      <style>{CSS}</style>

      {/* Identitas mengikuti komposisi template NXE: satu area, tanpa avatar/foto profil. */}
      <div className="absolute left-[4.2%] top-[6.5%] z-10 max-w-[53%]">
        <h2 className="truncate text-[clamp(15px,2.5vw,30px)] font-extrabold leading-none tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.8)]">{nickname}</h2>
        <p className="mt-[1.6%] text-[clamp(9px,1.15vw,14px)] font-semibold tracking-wide text-[#c4e7ff] drop-shadow">
          ID: {gameId} ({zoneId})
        </p>
        <div className="mt-[1.3%] flex items-center gap-2 text-[clamp(8px,1vw,12px)] text-[#b9ddf5]">
          <span className="rounded-sm border border-white/20 bg-[#082a49]/70 px-2 py-1">Lv. {level}</span>
          <span className="rounded-sm border border-white/20 bg-[#082a49]/70 px-2 py-1">{p?.region.display ?? 'Mobile Legends'}</span>
        </div>
      </div>

      {/* Dua rank utama ditempatkan sebagai elemen profil, bukan kartu dashboard terpisah. */}
      <div className="absolute left-[4%] top-[39%] z-10 flex w-[47%] items-center gap-[3%]">
        <div className="nxe-rank-emblem grid aspect-square w-[16%] shrink-0 place-items-center">
          <div className="grid h-[82%] w-[82%] place-items-center bg-[#173c70]" style={{clipPath:'polygon(50% 0,91% 23%,100% 67%,50% 100%,0 67%,9% 23%)'}}>
            <span className="text-[clamp(12px,2vw,24px)] text-[#ffe6a8]">✦</span>
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-[2%]">
          <div className="nxe-glass rounded-md px-[4%] py-[2.5%]">
            <span className="block text-[clamp(7px,.82vw,10px)] font-bold uppercase tracking-[.16em] text-[#a9cbe4]">Rank sekarang</span>
            <span className="block break-words text-[clamp(10px,1.35vw,16px)] font-extrabold leading-tight text-[#f8dfaa]">{currentRank}{stars !== null && stars !== undefined ? ` (★${stars})` : ''}</span>
          </div>
          <div className="nxe-glass rounded-md px-[4%] py-[2.5%]">
            <span className="block text-[clamp(7px,.82vw,10px)] font-bold uppercase tracking-[.16em] text-[#a9cbe4]">Rank tertinggi</span>
            <span className="block break-words text-[clamp(10px,1.35vw,16px)] font-extrabold leading-tight text-[#f8dfaa]">{highestRank}</span>
          </div>
        </div>
      </div>

      {/* Statistik demo mengikuti sumber HTML: dua lingkaran di area bawah banner. */}
      <div className="absolute bottom-[7%] left-[6%] z-10 flex w-[47%] items-center justify-between gap-[5%]">
        <div className="nxe-stat-ring flex aspect-square w-[42%] flex-col items-center justify-center rounded-full text-center">
          <strong className="text-[clamp(17px,3vw,36px)] font-extrabold leading-none text-[#fff0ff]">{matches.toLocaleString('id-ID')}</strong>
          <span className="mt-[5%] text-[clamp(7px,.9vw,11px)] font-semibold tracking-wide text-[#d2b1d4]">PERTANDINGAN</span>
        </div>
        <div className="nxe-stat-ring gold flex aspect-square w-[42%] flex-col items-center justify-center rounded-full text-center">
          <strong className="text-[clamp(17px,3vw,36px)] font-extrabold leading-none text-[#fff0c9]">{Number(winRate).toFixed(2)}%</strong>
          <span className="mt-[5%] text-[clamp(7px,.9vw,11px)] font-semibold tracking-wide text-[#ded2ae]">WIN RATE</span>
        </div>
      </div>

      <div className="absolute bottom-[3%] right-[3%] z-10 text-[clamp(7px,.85vw,10px)] font-bold tracking-[.14em] text-white/55">MOBILE LEGENDS · BANG BANG</div>
    </section>
  );
}
