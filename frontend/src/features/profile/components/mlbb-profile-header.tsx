import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { MlbbStalkResponse } from '@/features/profile/api/mlbb-stalk';

type Props = {
  userId: string;
  zoneId: string;
  onUserIdChange: (value: string) => void;
  onZoneIdChange: (value: string) => void;
  onRead: () => Promise<boolean>;
  loading: boolean;
  error: string;
  profile: MlbbStalkResponse | null;
};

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

function RankGroup({ lx, stars }: { lx: number; stars: string }) {
  return (
    <div style={group(lx, 540, 1)}>
      <div style={shape(120.973022, 628.196533, 200, 200, 0.72289, { borderRadius: '50%' })}>
        <img src={`${T}/star.png`} alt="" style={img} />
      </div>
      <div style={text(350.776123, 632.001221, 512, 0.772828, { color: '#f8dba2', WebkitTextStroke: '1.5px #f8dfac' })}>{stars}</div>
      <div style={shape(171.689453, 496.550171, 1080, 1080, 0.235185)}>
        <img src={`${T}/rank-logo.png`} alt="" style={img} />
      </div>
    </div>
  );
}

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
  const matches = career
    ? (career.totalMatch == null ? '—' : career.totalMatch.toLocaleString('id-ID'))
    : showDemo ? '423' : '—';
  const winRate = career
    ? (career.winRate == null ? '—' : `${Number(career.winRate).toFixed(2)}%`)
    : showDemo ? '62.88%' : '—';

  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [editingIds, setEditingIds] = useState(false);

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
    };
    fit();
    void document.fonts?.ready.then(fit);
  }, [scale, matches, winRate, nickname, gameId, displayZoneId, level, starsNow, starsTop]);

  return (
    <section
      className="relative mt-6 w-full overflow-hidden rounded-[14px] border border-[#5c91c3]/75 shadow-[0_0_34px_rgba(56,130,230,.22)]"
      data-testid="mlbb-profile-header"
      aria-label="Pratinjau profil Mobile Legends"
    >
      <style>{`
          [data-profile-input]:focus {
            outline: 3px solid rgba(255,255,255,.98) !important;
            outline-offset: 2px;
            border-color: #ffffff !important;
            box-shadow: 0 0 0 5px rgba(92,190,255,.28);
            caret-color: #ffffff !important;
          }
          [data-profile-input]::placeholder {
            color: rgba(218,238,255,.72);
            opacity: 1;
          }
        `}</style>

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
          {/* background — shape 10150904 */}
          <div style={shape(1050.357178, 594.408325, 1920, 1080, 1.136458)}>
            <img src={`${T}/background.webp`} alt="" style={img} />
          </div>

          {/* skin preview art (tengah, atas, bawah) — embedScene 10150910 / 10150908 / 10150909 */}
          <div style={group(1562.398438, 423.595581, -0.900452, 0.900452)}>
            <div style={shape(960, 540, 1920, 1080, 1, skinArtMask)}>
              <img src={`${T}/skin-art.webp`} alt="" style={img} />
            </div>
          </div>
          <div style={group(1192.429688, 274.350342, 0.563348)}>
            <div style={shape(960, 540, 1920, 1080, 1, skinArtMask)}>
              <img src={`${T}/skin-art.webp`} alt="" style={img} />
            </div>
          </div>
          <div style={group(1501.229736, 800.814941, 0.900452)}>
            <div style={shape(960, 540, 1920, 1080, 1, skinArtMask)}>
              <img src={`${T}/skin-art.webp`} alt="" style={img} />
            </div>
          </div>

          {/* Default lobby banner: keep the empty lobby frame, without a profile avatar. */}
          <div style={group(1025.882813, 540, 1.099206)}>
            <div
              style={{
                ...shape(868.169739, 641.669556, 607, 1080),
                clipPath: 'inset(137.7px 150.5px 186.3px 150.5px)',
              }}
            >
              <img src={`${T}/border-biasa.webp`} alt="" style={img} />
            </div>
          </div>

          {/* Single profile-control group: change only this container's left/top to reposition all identity items together. */}
          <div
            data-profile-controls-group
            style={{
              position: 'absolute',
              left: 90,
              top: 60,
              width: 1320,
              height: 345,
              zIndex: 40,
              display: 'grid',
              gridTemplateRows: '70px 100px 37px 80px',
              alignItems: 'center',
              color: '#eaf6ff',
              fontFamily: FONT,
              pointerEvents: 'none',
            }}
          >
            {/* Username row */}
            <div
              data-profile-username
              style={{
                marginLeft: 96,
                width: 850,
                height: 70,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                overflow: 'hidden',
                fontFamily: FONT,
                fontSize: 58,
                fontWeight: 800,
                lineHeight: 1,
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
              }}
            >
              {nickname}
            </div>

            {/* ID / Server row: compact by default, fixed four-column editor when activated. */}
                        {/* ID + collector are one natural-width stack; collector shares the exact right edge. */}
            {!editingIds ? (
              <div
                data-profile-id-stack
                style={{
                  marginLeft: 24,
                  width: 'max-content',
                  maxWidth: 900,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  gap: 6,
                  overflow: 'visible',
                  pointerEvents: 'auto',
                }}
              >
                <button
                  type="button"
                  onClick={() => setEditingIds(true)}
                  aria-label="Edit Game ID dan Server ID"
                  style={{
                    display: 'block',
                    width: 'max-content',
                    maxWidth: '100%',
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    border: 0,
                    padding: 0,
                    background: 'transparent',
                    color: '#b6dff5',
                    fontFamily: FONT,
                    fontSize: 50,
                    fontWeight: 400,
                    lineHeight: 1,
                    textAlign: 'left',
                    whiteSpace: 'nowrap',
                    cursor: 'text',
                    pointerEvents: 'auto',
                    touchAction: 'manipulation',
                  }}
                >
                  ID: {gameId} ({displayZoneId})
                </button>
                {profile && (
                  <span
                    data-collector-title
                    style={{
                      display: 'block',
                      width: '100%',
                      color: '#b6dff5',
                      fontFamily: FONT,
                      fontSize: 38,
                      fontWeight: 400,
                      lineHeight: 1,
                      textAlign: 'right',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    (Kolektor Ahli III)
                  </span>
                )}
              </div>
            ) : (
              <div
                data-profile-id-stack
                style={{
                  marginLeft: 24,
                  width: 1272,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 6,
                  pointerEvents: 'auto',
                }}
              >
                <div
                  data-profile-id-editor
                  style={{
                    width: '100%',
                    height: 64,
                    display: 'grid',
                    gridTemplateColumns: '470px 390px 220px 150px',
                    columnGap: 14,
                    alignItems: 'center',
                    boxSizing: 'border-box',
                  }}
                >
                  <label style={{ minWidth: 0, display: 'grid', gridTemplateColumns: '52px minmax(0,1fr)', alignItems: 'center', gap: 8, fontSize: 40, fontFamily: FONT }}>
                    ID
                    <input
                      autoFocus
                      data-profile-input
                      aria-label="User ID MLBB"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      value={userId}
                      onChange={(event) => onUserIdChange(event.target.value.replace(/\D/g, ''))}
                      placeholder="User ID"
                      style={{
                        display: 'block', width: '100%', minWidth: 0, height: 78,
                        boxSizing: 'border-box', border: '2px solid rgba(182,223,245,.9)',
                        borderRadius: 9, background: 'rgba(5,18,35,.92)', color: '#f8fdff',
                        caretColor: '#ffffff', padding: '0 12px', fontFamily: FONT,
                        fontSize: 39, lineHeight: 1, outline: '2px solid transparent',
                        cursor: 'text', pointerEvents: 'auto', touchAction: 'manipulation',
                      }}
                    />
                  </label>

                  <label style={{ minWidth: 0, display: 'grid', gridTemplateColumns: '96px minmax(0,1fr)', alignItems: 'center', gap: 8, fontSize: 40, fontFamily: FONT }}>
                    Server
                    <input
                      data-profile-input
                      aria-label="Server ID MLBB"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      value={zoneId}
                      onChange={(event) => onZoneIdChange(event.target.value.replace(/\D/g, ''))}
                      placeholder="Zone ID"
                      style={{
                        display: 'block', width: '100%', minWidth: 0, height: 78,
                        boxSizing: 'border-box', border: '2px solid rgba(182,223,245,.9)',
                        borderRadius: 9, background: 'rgba(5,18,35,.92)', color: '#f8fdff',
                        caretColor: '#ffffff', padding: '0 10px', fontFamily: FONT,
                        fontSize: 39, lineHeight: 1, outline: '2px solid transparent',
                        cursor: 'text', pointerEvents: 'auto', touchAction: 'manipulation',
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => { void onRead(); }}
                    disabled={loading || !userId.trim() || !zoneId.trim()}
                    aria-label="Muat profil dari API MLBB"
                    style={{
                      display: 'block', width: '100%', minWidth: 0, height: 78,
                      boxSizing: 'border-box', border: '2px solid rgba(182,223,245,.95)',
                      borderRadius: 9, padding: '0 8px', color: '#071b2b',
                      background: 'linear-gradient(180deg,#9ee7ff,#48b9ed)',
                      fontFamily: FONT, fontSize: 34, fontWeight: 800,
                      lineHeight: 1, whiteSpace: 'nowrap',
                      cursor: loading || !userId.trim() || !zoneId.trim() ? 'not-allowed' : 'pointer',
                      pointerEvents: 'auto', touchAction: 'manipulation',
                      opacity: loading || !userId.trim() || !zoneId.trim() ? 0.68 : 1,
                    }}
                  >
                    {loading ? 'Memuat…' : 'Muat Profil'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingIds(false)}
                    aria-label="Tutup editor ID dan Server"
                    style={{
                      display: 'block', width: '100%', minWidth: 0, height: 78,
                      boxSizing: 'border-box', border: '1px solid rgba(182,223,245,.55)',
                      borderRadius: 9, padding: '0 8px', color: '#d9efff',
                      background: 'rgba(5,18,35,.82)', fontFamily: FONT,
                      fontSize: 34, fontWeight: 700, lineHeight: 1,
                      whiteSpace: 'nowrap', cursor: 'pointer',
                      pointerEvents: 'auto', touchAction: 'manipulation',
                    }}
                  >
                    Tutup
                  </button>
                </div>
                {profile && (
                  <div
                    data-collector-title
                    style={{
                      width: 874,
                      marginLeft: 0,
                      color: '#b6dff5',
                      fontFamily: FONT,
                      fontSize: 38,
                      fontWeight: 400,
                      lineHeight: 1,
                      textAlign: 'right',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    (Kolektor Ahli III)
                  </div>
                )}
              </div>
            )}

            {/* Reserved error row: does not shift username, ID, collector or level. */}
            <div
              role={error ? 'alert' : undefined}
              aria-live="polite"
              style={{
                marginLeft: 24,
                width: 1000,
                minHeight: 30,
                display: error ? 'flex' : 'block',
                alignItems: 'center',
                color: '#ffd0d0',
                fontFamily: FONT,
                fontSize: 24,
                lineHeight: 1.1,
                whiteSpace: 'normal',
                pointerEvents: 'none',
              }}
            >
              {error || ''}
            </div>

            {/* Level icon and number are one row in the same parent group. */}
            <div
              data-level-group
              style={{
                marginLeft: 24,
                width: 760,
                height: 80,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                gap: 10,
                overflow: 'visible',
                pointerEvents: 'none',
                fontFamily: FONT,
              }}
            >
              <img
                data-level-icon
                src={`${T}/level-icon-crop.svg`}
                alt=""
                style={{
                  display: 'block',
                  flex: '0 0 84px',
                  width: 84,
                  height: 63,
                  objectFit: 'contain',
                }}
              />
              <span
                data-level-number
                style={{
                  display: 'block',
                  flex: '0 0 auto',
                  color: '#b6dff5',
                  fontFamily: FONT,
                  fontSize: 40,
                  fontWeight: 400,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {level}
              </span>
            </div>
          </div>

          {/* RANK SKARANG & RANK TERTINGGI — embedScene 20004594 / 20004605 */}
          <RankGroup lx={960} stars={starsNow} />
          <RankGroup lx={1427.192017} stars={starsTop} />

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
