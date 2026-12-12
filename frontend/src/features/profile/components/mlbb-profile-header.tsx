import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { MlbbStalkResponse } from '@/features/profile/api/mlbb-stalk';

type Props = {
  userId: string;
  zoneId: string;
  profile: MlbbStalkResponse | null;
  skinArts?: string[];
};

type RankInfo = NonNullable<NonNullable<MlbbStalkResponse['profil']>['rankSekarang']>;

const RANK_LOGOS = [
  { keys: ['mythical immortal', 'mythic immortal'], file: 'Mythical Immortal.png', label: 'Mythical Immortal' },
  { keys: ['mythical glory', 'mythic glory'], file: 'Mythical Glory.png', label: 'Mythical Glory' },
  { keys: ['mythical honor', 'mythic honor'], file: 'Mythical Honor.png', label: 'Mythical Honor' },
  { keys: ['grandmaster', 'grand master'], file: 'Grandmaster.png', label: 'Grandmaster' },
  { keys: ['warrior'], file: 'Warrior.png', label: 'Warrior' },
  { keys: ['elite'], file: 'Elite.png', label: 'Elite' },
  { keys: ['master'], file: 'Master.png', label: 'Master' },
  { keys: ['epic'], file: 'Epic.png', label: 'Epic' },
  { keys: ['legend'], file: 'Legend.png', label: 'Legend' },
  { keys: ['mythic'], file: 'Mythic.png', label: 'Mythic' },
] as const;

function resolveRankLogo(rank?: RankInfo): { src: string; label: string } {
  if (!rank) return { src: `${T}/rank-logo.png`, label: 'Rank belum tersedia' };

  const rankText = [rank.name, rank.display, rank.division ?? '']
    .filter(Boolean)
    .join(' ')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  const match = RANK_LOGOS.find(({ keys }) => keys.some((key) => rankText.includes(key)));
  if (!match) return { src: `${T}/rank-logo.png`, label: rank.display || rank.name || 'Rank tidak dikenali' };

  return {
    src: `/assets/LOGO%20RANK/${encodeURIComponent(match.file)}`,
    label: match.label,
  };
}

type CollectorInfo = NonNullable<NonNullable<MlbbStalkResponse['koleksiHeroDanSkin']>['collector']>;

const COLLECTOR_LOGOS = [
  { keys: ['sultan', 'world', 'galaxy'], file: 'Kolektor Sultan.png', label: 'Kolektor Sultan', minPoints: 280000 },
  { keys: ['juragan', 'mega'], file: 'Kolektor Juragan.png', label: 'Kolektor Juragan', minPoints: 160000 },
  { keys: ['terhormat', 'exalted'], file: 'Kolektor Terhormat.png', label: 'Kolektor Terhormat', minPoints: 84000 },
  { keys: ['ternama', 'renowned'], file: 'Kolektor Ternama.png', label: 'Kolektor Ternama', minPoints: 44000 },
  { keys: ['ahli', 'expert'], file: 'Kolektor Ahli.png', label: 'Kolektor Ahli', minPoints: 22000 },
  { keys: ['senior', 'seasoned'], file: 'Kolektor Senior.png', label: 'Kolektor Senior', minPoints: 10000 },
  { keys: ['junior'], file: 'Kolektor Junior.png', label: 'Kolektor Junior', minPoints: 4000 },
  { keys: ['amatir', 'amateur'], file: 'Kolektor Amatir.png', label: 'Kolektor Amatir', minPoints: 1000 },
] as const;

function resolveCollectorInfo(collector?: CollectorInfo): { src: string; title: string } | null {
  if (!collector) return null;

  const tierText = String(collector.tier ?? '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  let match = COLLECTOR_LOGOS.find(({ keys }) => keys.some((key) => tierText.includes(key)));

  // Poin koleksi menjadi cadangan bila nama tier dari API memakai istilah yang belum dikenal.
  if (!match && Number.isFinite(collector.points)) {
    match = COLLECTOR_LOGOS.find(({ minPoints }) => collector.points >= minPoints);
  }

  if (!match) return null;

  // Ambil tingkatan Romawi atau angka di akhir nama tier (mis. Juragan V, IV, atau 5).
  const suffixMatch = tierText.match(/(?:^|\s)([ivxlcdm]+|[0-9]+)\s*$/i);
  const suffixValue = suffixMatch?.[1];
  const suffix = suffixValue
    ? (/^\d+$/.test(suffixValue)
      ? ({ '1': 'I', '2': 'II', '3': 'III' }[suffixValue] ?? suffixValue)
      : suffixValue.toUpperCase())
    : '';

  return {
    src: `/assets/LOGO%20KOLEKSI/${encodeURIComponent(match.file)}`,
    title: suffix ? `${match.label.replace(/^Kolektor\s+/, '')} ${suffix}` : match.label.replace(/^Kolektor\s+/, ''),
  };
}

/*
 * Kartu profil 16:9 (kanvas 1920x1080).
 * Posisi diambil dari XML Alight Motion:
 *  - location = pusat objek; width/height = 2 x size (size di Alight Motion adalah setengah ukuran)
 *  - scale diterapkan terhadap pusat objek
 *  - embedScene (grup): posisi = L + scale * (c - C), C = (960,540), kecuali grup Profil (C = 1061,401)
 *  - teks: location = pusat kotak teks; teks di dalam cincin dipusatkan dan diperkecil bila terlalu panjang
 */

const T = '/assets/profile-template';
const FONT = "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif";

// Default lobby banner is rendered once below the skin artwork.

const shape = (x: number, y: number, w: number, h: number, s = 1, extra: CSSProperties = {}): CSSProperties => ({
  position: 'absolute',
  left: x,
  top: y,
  width: w,
  height: h,
  transform: `translate(-50%,-50%) scale(${s})`,
  overflow: 'hidden',
  ...extra,
});

const text = (x: number, y: number, wrap: number, s: number, extra: CSSProperties = {}): CSSProperties => ({
  position: 'absolute',
  left: x,
  top: y,
  width: wrap,
  transform: `translate(-50%,-50%) scale(${s})`,
  whiteSpace: 'nowrap',
  lineHeight: 1,
  fontSize: 60,
  fontFamily: FONT,
  ...extra,
});

const group = (lx: number, ly: number, sx: number, sy = sx, cx = 960, cy = 540): CSSProperties => ({
  position: 'absolute',
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  transformOrigin: '0 0',
  transform: `translate(${lx}px,${ly}px) scale(${sx},${sy}) translate(${-cx}px,${-cy}px)`,
});

const img: CSSProperties = { display: 'block', width: '100%', height: '100%', objectFit: 'cover' };

const ring = (color: string): CSSProperties => ({
  position: 'absolute',
  borderRadius: '50%',
  background: `radial-gradient(circle closest-side, transparent 94.1%, ${color} 94.2%)`,
  filter: `drop-shadow(0 0 6px ${color})`,
});

// Tepi lembut skin art (blending mask + gaussian blur di Alight Motion)
const skinArtMask: CSSProperties = {
  WebkitMaskImage: 'radial-gradient(circle closest-side, #000 45%, transparent 100%)',
  maskImage: 'radial-gradient(circle closest-side, #000 45%, transparent 100%)',
  WebkitMaskSize: '1500px 1500px',
  maskSize: '1500px 1500px',
  WebkitMaskPosition: 'center',
  maskPosition: 'center',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
};

function toRomanDivision(value: string | null | undefined): string {
  const raw = String(value ?? '').trim().toUpperCase();
  if (/^[IVXLCDM]+$/.test(raw)) return raw;

  const numeric = Number(raw);
  const numerals: Record<number, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
  return numerals[numeric] ?? '';
}

function isMythicOrAbove(rank?: RankInfo): boolean {
  if (!rank) return true;
  const rankText = [rank.name, rank.display]
    .filter(Boolean)
    .join(' ')
    .normalize('NFKD')
    .toLowerCase();
  return /mythic|mythical/.test(rankText);
}

function RankGroup({ lx, stars, division, showStars, logoSrc, rankLabel }: {
  lx: number;
  stars: string;
  division: string;
  showStars: boolean;
  logoSrc: string;
  rankLabel: string;
}) {
  return (
    <div style={group(lx, 540, 1)}>
      {/* Satu kontainer rank memuat logo, ikon bintang, dan nilai rank. */}
      <div style={{ position: 'absolute', left: -8.310547, top: 369.55, width: 360, height: 400 }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 127,
            width: 254,
            height: 254,
            transform: 'translate(-50%, -50%)',
            overflow: 'hidden',
            zIndex: 1,
          }}
        >
          <img src={logoSrc} alt={rankLabel} style={img} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 262.451221,
            width: 360,
            height: 145,
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0,
            zIndex: 2,
          }}
        >
          {showStars && (
            <div
              style={{
                flex: '0 0 36px',
                width: 36,
                height: 36,
                marginRight: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={`${T}/star.png`}
                alt=""
                style={{ display: 'block', width: 36, height: 36, objectFit: 'contain', flex: '0 0 36px' }}
              />
            </div>
          )}
          <div
            style={{
              flex: '0 0 auto',
              width: 'max-content',
              color: '#f8dba2',
              WebkitTextStroke: '1.5px #f8dfac',
              fontFamily: FONT,
              fontSize: 60,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              transform: 'scale(0.772828)',
              transformOrigin: 'left center',
            }}
          >
            {showStars ? stars : (division || '—')}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MlbbProfileHeader({ userId, zoneId, profile, skinArts = [] }: Props) {
  const p = profile?.profil;
  const career = profile?.statistikKarier;
  const showDemo = !profile && !userId.trim() && !zoneId.trim();
  const nickname = p?.nickname ?? (showDemo ? 'Faxml Store' : '—');
  const gameId = p?.userId ?? (userId || (showDemo ? 192303771 : '—'));
  const displayZoneId = p?.zoneId ?? (zoneId || (showDemo ? 2005 : '—'));
  const level = p
    ? String(p.level?.display ?? '').match(/\d+/)?.[0] ?? '—'
    : showDemo ? '110' : '—';
  const starsNow = p ? (p.rankSekarang?.stars == null ? '—' : String(p.rankSekarang.stars)) : showDemo ? '520' : '—';
  const starsTop = p ? (p.rankTertinggi?.stars == null ? '—' : String(p.rankTertinggi.stars)) : showDemo ? '520' : '—';
  const currentRankLogo = resolveRankLogo(p?.rankSekarang);
  const highestRankLogo = resolveRankLogo(p?.rankTertinggi);
  const collectorInfo = resolveCollectorInfo(profile?.koleksiHeroDanSkin?.collector);
  const collectorTitleParts = collectorInfo?.title.match(/^(.*?)(?:\s+([IVXLCDM]+))?$/);
  const collectorPoints = Number(profile?.koleksiHeroDanSkin?.collector?.points ?? 0);
  const lobbyBannerSrc = collectorPoints >= 44000 ? `${T}/border-emas.png` : `${T}/border-biasa.webp`;
  const matches = career
    ? (career.totalMatch == null ? '—' : career.totalMatch.toLocaleString('id-ID'))
    : showDemo ? '423' : '—';
  const winRate = career
    ? (career.winRate == null ? '—' : `${Number(career.winRate).toFixed(2)}%`)
    : showDemo ? '62.88%' : '—';

  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Skala kanvas 1920x1080 mengikuti lebar kartu
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / 1920);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Teks di dalam cincin: rata tengah, mengecil otomatis jika lebih lebar dari 78% diameter cincin
  useLayoutEffect(() => {
    const root = wrapRef.current;
    if (!root) return;
    const fit = () => {
      root.querySelectorAll<HTMLElement>('[data-fit]').forEach((el) => {
        const base = Number(el.dataset.scale);
        el.style.transform = `translate(-50%,-50%) scale(${base})`;
        const circle = root.querySelector<HTMLElement>(`[data-ring="${el.dataset.fit}"]`);
        if (!circle) return;
        const range = document.createRange();
        range.selectNodeContents(el);
        const textWidth = range.getBoundingClientRect().width;
        const circleWidth = circle.getBoundingClientRect().width;
        const k = textWidth > circleWidth * 0.78 ? (circleWidth * 0.78) / textWidth : 1;
        el.style.transform = `translate(-50%,-50%) scale(${base * k})`;
      });

      // Nama dan ID/server mempertahankan ukuran dasar, lalu diperkecil hanya bila melewati lebar wadah.
      root.querySelectorAll<HTMLElement>('[data-profile-fit]').forEach((el) => {
        el.style.transform = 'none';
        const range = document.createRange();
        range.selectNodeContents(el);
        const naturalWidth = range.getBoundingClientRect().width;
        const availableWidth = el.dataset.profileFit === 'nickname'
          ? (el.parentElement?.clientWidth || 900)
          : 900;
        const factor = naturalWidth > availableWidth ? availableWidth / naturalWidth : 1;
        el.style.transform = `scale(${factor})`;
      });
    };
    fit();
    void document.fonts?.ready.then(fit);
  }, [scale, matches, winRate, nickname, gameId, displayZoneId, level, starsNow, starsTop]);

  return (
    <section
      className="relative z-20 mt-0 w-full overflow-hidden rounded-[14px] border border-[#5c91c3]/75 shadow-[0_0_34px_rgba(56,130,230,.22)]"
      data-testid="mlbb-profile-header"
      aria-label="Pratinjau profil Mobile Legends"
    >
      <div ref={wrapRef} className="relative w-full overflow-hidden" style={{ aspectRatio: '16 / 9' }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 1920,
            height: 1080,
            background: '#d8d8d8',
            transform: `scale(${scale})`,
            transformOrigin: '0 0',
          }}
        >
          {/* Background: pertahankan ukuran, posisi, dan skala asli dari XML. Hanya sumber gambar yang berganti berdasarkan poin koleksi. */}
          <div style={shape(1050.357178, 594.408325, 1920, 1080, 1.136458)}>
            <img
              src={collectorPoints >= 44000 ? `${T}/Background-emas.png` : `${T}/background.webp`}
              alt=""
              style={img}
            />
          </div>

          {/* skin preview art (tengah, atas, bawah) — embedScene 10150910 / 10150908 / 10150909 */}
          <div style={group(1562.398438, 423.595581, -0.900452, 0.900452)}>
            <div style={shape(960, 540, 1920, 1080, 1, skinArtMask)}>
              <img src={`${T}/skin-art.webp`} alt="" style={img} />
              {skinArts[0] && <img src={skinArts[0]} alt="" style={{ ...img, position: 'absolute', inset: 0, objectFit: 'contain' }} />}
            </div>
          </div>
          <div style={group(1192.429688, 274.350342, 0.563348)}>
            <div style={shape(960, 540, 1920, 1080, 1, skinArtMask)}>
              <img src={`${T}/skin-art.webp`} alt="" style={img} />
              {skinArts[1] && <img src={skinArts[1]} alt="" style={{ ...img, position: 'absolute', inset: 0, objectFit: 'contain' }} />}
            </div>
          </div>
          <div style={group(1501.229736, 800.814941, 0.900452)}>
            <div style={shape(960, 540, 1920, 1080, 1, skinArtMask)}>
              <img src={`${T}/skin-art.webp`} alt="" style={img} />
              {skinArts[2] && (
                <img
                  src={skinArts[2]}
                  alt=""
                  style={{
                    ...img,
                    position: 'absolute',
                    inset: 0,
                    objectFit: 'contain',
                    WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.025) 8%, rgba(0,0,0,0.10) 16%, rgba(0,0,0,0.28) 25%, rgba(0,0,0,0.58) 34%, rgba(0,0,0,0.86) 43%, #000 52%)',
                    maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.025) 8%, rgba(0,0,0,0.10) 16%, rgba(0,0,0,0.28) 25%, rgba(0,0,0,0.58) 34%, rgba(0,0,0,0.86) 43%, #000 52%)',
                  }}
                />
              )}
            </div>
          </div>

          {/* Default lobby banner: keep the empty lobby frame, without a profile avatar. */}
          <div style={group(1025.882813, 540, 1.099206)}>
            <div
              style={{
                ...shape(868.169739, 641.669556, 1460.721284, 821.655722),
              }}
            >
              <img src={lobbyBannerSrc} alt="" style={img} />
            </div>
          </div>

          {/* Single profile-control group: change only this container's left/top to reposition all identity items together. */}
          <div
            style={{
              position: 'absolute',
              left: 90,
              top: 60,
              width: 1320,
              height: 345,
              zIndex: 40,
              display: 'grid',
              gridTemplateRows: '70px 137px 80px',
              alignItems: 'center',
              color: '#eaf6ff',
              fontFamily: FONT,
              pointerEvents: 'none',
            }}
          >
            {/* Identity, level, and collector share the same right alignment. */}
            <div
              style={{
                gridRow: '2 / span 2',
                position: 'relative',
                marginLeft: 24,
                width: 'max-content',
                maxWidth: 900,
                height: 217,
                overflow: 'visible',
                pointerEvents: 'none',
                fontFamily: FONT,
              }}
            >
              {/* Nickname mengikuti lebar aktual ID/server dan dipusatkan terhadapnya. */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: -60,
                  width: '100%',
                  height: 70,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  overflow: 'hidden',
                  fontFamily: FONT,
                  fontSize: 70,
                  fontWeight: 800,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  transformOrigin: 'center center',
                }}
                data-profile-fit="nickname"
              >
                {nickname}
              </div>

              {/* Keep the ID/server text at its previous vertical position. */}
              <div
                style={{
                  width: 'max-content',
                  height: 94,
                  marginTop: 21.5,
                  display: 'flex',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    display: 'block',
                    color: '#b6dff5',
                    fontFamily: FONT,
                    fontSize: 50,
                    fontWeight: 400,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                    transformOrigin: 'left center',
                    maxWidth: 900,
                  }}
                  data-profile-fit="id-server"
                >
                  ID: {gameId} ({displayZoneId})
                </div>
              </div>

              {/* Level stays on the left; collector is aligned to the ID/server text's right edge. */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: 0,
                  width: '100%',
                  height: 80,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  overflow: 'visible',
                  pointerEvents: 'none',
                  fontFamily: FONT,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    width: 'max-content',
                    flex: '0 0 auto',
                  }}
                >
                  <img
                    src={`${T}/level-icon-crop.svg`}
                    alt=""
                    style={{
                      display: 'block',
                      flex: '0 0 65px',
                      width: 65,
                      height: 49,
                      objectFit: 'contain',
                    }}
                  />
                  <span
                    style={{
                      display: 'block',
                      flex: '0 0 auto',
                      color: '#b6dff5',
                      fontFamily: FONT,
                      fontSize: 35,
                      fontWeight: 400,
                      lineHeight: 1,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {level}
                  </span>
                </div>
                {collectorInfo && (
                  <div
                    style={{
                      display: 'flex',
                      flex: '0 0 auto',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      position: 'relative',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span
                      style={{
                        display: 'block',
                        position: 'relative',
                        zIndex: 1,
                        flex: '0 0 auto',
                        color: '#b6dff5',
                        fontFamily: FONT,
                        fontSize: 35,
                        fontWeight: 400,
                        lineHeight: 1,
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {collectorTitleParts?.[1]}
                      {collectorTitleParts?.[2] && (
                        <span style={{ color: '#f8dba2', WebkitTextStroke: '1.5px #f8dfac' }}>
                          {' '}{collectorTitleParts[2]}
                        </span>
                      )}
                    </span>
                    <img
                      src={`${T}/collector-glow.webp`}
                      alt=""
                      style={{
                        display: 'block',
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        zIndex: 0,
                        width: '100%',
                        height: 150,
                        objectFit: 'fill',
                        mixBlendMode: 'screen',
                        pointerEvents: 'none',
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Logo kolektor: posisi dan ukuran mengikuti XML 1920x1080. */}
          {collectorInfo && (
            <img
              src={collectorInfo.src}
              alt=""
              style={{
                position: 'absolute',
                left: 589.053101,
                top: 6.350525,
                width: 327.00024,
                height: 327.00024,
                objectFit: 'contain',
                zIndex: 1,
                pointerEvents: 'none',
              }}
            />
          )}

          {/* Pita kiri — shape 20004777, mengikuti koordinat XML 1920x1080. */}
          <div style={{ ...shape(291.114166, 236.207642, 1920, 1080, 0.3875), zIndex: 50, overflow: 'visible', pointerEvents: 'none' }}>
            <img src={`${T}/Pita.png`} alt="" style={img} />
          </div>

          {/* RANK SKARANG & RANK TERTINGGI — embedScene 20004594 / 20004605 */}
          <RankGroup
            lx={1006.699799}
            stars={starsNow}
            division={toRomanDivision(p?.rankSekarang?.division) || toRomanDivision(p?.rankSekarang?.display.match(/(?:^|\s)([IVXLCDM]+|[1-5])\s*$/i)?.[1])}
            showStars={isMythicOrAbove(p?.rankSekarang)}
            logoSrc={currentRankLogo.src}
            rankLabel={currentRankLogo.label}
          />
          <RankGroup
            lx={1422.581125}
            stars={starsTop}
            division={toRomanDivision(p?.rankTertinggi?.division) || toRomanDivision(p?.rankTertinggi?.display.match(/(?:^|\s)([IVXLCDM]+|[1-5])\s*$/i)?.[1])}
            showStars={isMythicOrAbove(p?.rankTertinggi)}
            logoSrc={highestRankLogo.src}
            rankLabel={highestRankLogo.label}
          />

          {/* STATISTIK — embedScene 20004624 */}
          <div style={group(523.481445, 800.8, 0.573147)}>
            {/* PERTANDINGAN LINGKARAN GRUP — 20004616 */}
            <div style={group(960, 540, 1)}>
              <div data-ring="pert" style={{ ...shape(427.689453, 624.815186, 200, 200, 2.365), ...ring('#b265b1') }} />
              <div
                data-fit="pert"
                data-scale="0.863281"
                style={text(427.689453, 721.008362, 512, 0.863281, { textAlign: 'center', color: '#b98eb8' })}
              >
                Pertandingan
              </div>
              <div
                data-fit="pert"
                data-scale="2.283203"
                style={text(427.689453, 591.846252, 512, 2.283203, { textAlign: 'center', color: '#ffe5ff' })}
              >
                {matches}
              </div>
            </div>

            {/* LINGKARAN WINRATE — 20004622 */}
            <div style={group(1129.247559, 540, 1)}>
              <div style={group(1516.362671, 540, 1)}>
                <div data-ring="win" style={{ ...shape(427.689453, 624.815186, 200, 200, 2.365), ...ring('#b5ab86') }} />
              </div>
              <div
                data-fit="win"
                data-scale="1.210938"
                style={text(984.052164, 708.017151, 512, 1.210938, { textAlign: 'center', color: '#cacfc3' })}
              >
                Win Rate
              </div>
              <div
                data-fit="win"
                data-scale="1.689453"
                style={text(984.052164, 594.408325, 512, 1.689453, { textAlign: 'center', color: '#ced8ca' })}
              >
                {winRate}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
