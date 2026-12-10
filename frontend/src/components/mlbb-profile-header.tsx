import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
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

/*
 * Kartu profil 16:9 (kanvas 1920x1080).
 * Posisi diambil dari XML Alight Motion:
 *  - location = pusat objek; width/height = 2 x size (size di Alight Motion adalah setengah ukuran)
 *  - scale diterapkan terhadap pusat objek
 *  - embedScene (grup): posisi = L + scale * (c - C), C = (960,540), kecuali grup Profil (C = 1061,401)
 *  - teks: location = pusat kotak teks; teks di dalam cincin dipusatkan dan diperkecil bila terlalu panjang
 */

const T = '/profile-template';
const FONT = "'AscenderSansW01-Regular', 'Ascender Sans W01', Arial, sans-serif";
const FONT_CSS = `@font-face{font-family:'AscenderSansW01-Regular';src:url('/fonts/Ascender_Sans_W01_Regular.ttf') format('truetype');font-display:swap;}`;

// XML: BORDER LOBY EMAS "TAMPILKAN JIKA AKUN TOTAL KOLEKSI LEBIH DARI 44000"
// Border emas dan border biasa saling menggantikan.
const SHOW_GOLD_BORDER = false;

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
  const [editingIds, setEditingIds] = useState(false);
  const p = profile?.profil;
  const career = profile?.statistikKarier;
  const nickname = p?.nickname ?? 'Faxml Store';
  const gameId = p?.userId ?? (userId || 192303771);
  const displayZoneId = p?.zoneId ?? (zoneId || 2005);
  const level = String(p?.level.display ?? '').match(/\d+/)?.[0] ?? '110';
  const starsNow = String(p?.rankSekarang.stars ?? 520);
  const starsTop = String(p?.rankTertinggi.stars ?? 520);
  const matches = (career?.totalMatch ?? 423).toLocaleString('id-ID');
  const winRate = `${Number(career?.winRate ?? 62.88).toFixed(2)}%`;

  const wrapRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Saat sedang mengedit, sentuhan/klik di luar baris kontrol menutup mode edit.
  useEffect(() => {
    if (!editingIds) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !controlsRef.current?.contains(target)) {
        setEditingIds(false);
      }
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer, true);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer, true);
  }, [editingIds]);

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
      <style>{FONT_CSS}</style>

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

          {/* BANNER LOBY MLBB — embedScene 10150923 */}
          <div style={group(1025.882813, 540, 1.099206)}>
            {!SHOW_GOLD_BORDER && (
              <div style={{ ...shape(868.169739, 641.669556, 607, 1080), clipPath: 'inset(137.7px 150.5px 186.3px 150.5px)' }}>
                <img src={`${T}/border-biasa.webp`} alt="" style={img} />
              </div>
            )}
            {SHOW_GOLD_BORDER && (
              <div style={{ ...shape(871.647583, 681.137329, 607, 1080, 1.011111), clipPath: 'inset(98.3px 153.9px 225.7px 147px)' }}>
                <img src={`${T}/border-emas.png`} alt="" style={img} />
              </div>
            )}
          </div>

          {/* Profil — embedScene 20004571 (C = 1061, 401) */}
          <div style={{ ...group(890.401367, 521.033081, 1.775359, 1.775359, 1061, 401), zIndex: 10 }}>
            <div
              style={{
                position: 'absolute',
                left: 843,
                top: 257.430267,
                transform: 'translate(-50%,-50%) scale(0.527344)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 28,
                width: 920,
                whiteSpace: 'nowrap',
                color: '#b6dff5',
                fontFamily: FONT,
                lineHeight: 1,
              }}
            >
              <span style={{ fontSize: 60, fontFamily: FONT, fontWeight: 400 }}>{level}</span>
              {profile && (
                <span style={{ fontSize: 46, fontFamily: FONT, fontWeight: 400 }}>
                  (Kolektor Ahli III)
                </span>
              )}
            </div>
            <div
              style={text(843, 156.117538, 1200, 0.474513, {
                color: '#f8fdff',
                fontFamily: FONT,
                fontWeight: 800,
                textAlign: 'center',
              })}
            >
              {nickname}
            </div>
          </div>

          {/* Kontrol ID/Server: koordinat kanvas dan tipografi diselaraskan dengan desain asli. */}
          <div
            ref={controlsRef}
            data-profile-id-controls
            style={{
              position: 'absolute',
              left: 122,
              top: 177,
              transform: 'translateY(-50%)',
              zIndex: 50,
              width: 1320,
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              pointerEvents: 'auto',
              fontFamily: FONT,
              color: '#b6dff5',
              fontSize: 60,
              lineHeight: 1,
            }}
          >
            {editingIds ? (
              <>
                <label style={{ display: 'flex', flex: '0 0 480px', minWidth: 0, alignItems: 'center', gap: 8, fontSize: 48 }}>
                  ID
                  <input
                    aria-label="User ID MLBB"
                    type="text"
                    autoFocus
                    inputMode="numeric"
                    autoComplete="off"
                    value={userId}
                    onChange={(event) => onUserIdChange(event.target.value.replace(/\D/g, ''))}
                    placeholder="Masukkan ID"
                    style={{ width: 380, minWidth: 0, height: 76, boxSizing: 'border-box', border: '2px solid rgba(182,223,245,.85)', borderRadius: 10, background: 'rgba(5,18,35,.96)', color: '#f8fdff', caretColor: '#ffffff', padding: '0 12px', fontFamily: FONT, fontSize: 44, lineHeight: 1, outline: '2px solid transparent', pointerEvents: 'auto', touchAction: 'manipulation' }}
                  />
                </label>
                <label style={{ display: 'flex', flex: '0 0 390px', minWidth: 0, alignItems: 'center', gap: 8, fontSize: 48 }}>
                  Server
                  <input
                    aria-label="Server ID MLBB"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={zoneId}
                    onChange={(event) => onZoneIdChange(event.target.value.replace(/\D/g, ''))}
                    placeholder="Masukkan Server"
                    style={{ width: 260, minWidth: 0, height: 76, boxSizing: 'border-box', border: '2px solid rgba(182,223,245,.85)', borderRadius: 10, background: 'rgba(5,18,35,.96)', color: '#f8fdff', caretColor: '#ffffff', padding: '0 12px', fontFamily: FONT, fontSize: 44, lineHeight: 1, outline: '2px solid transparent', pointerEvents: 'auto', touchAction: 'manipulation' }}
                  />
                </label>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setEditingIds(true)}
                aria-label="Klik untuk mengubah User ID dan Server ID"
                style={{ display: 'block', flex: '0 1 auto', minWidth: 0, maxWidth: 780, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', border: 0, padding: 0, background: 'transparent', color: '#b6dff5', font: 'inherit', cursor: 'pointer', textAlign: 'left', pointerEvents: 'auto', touchAction: 'manipulation' }}
              >
                ID: {gameId} ({displayZoneId})
              </button>
            )}
            <button
              type="button"
              onClick={() => { void onRead(); setEditingIds(false); }}
              disabled={loading}
              aria-label="Muat profil dari API MLBB"
              style={{ flex: '0 0 auto', border: '2px solid rgba(182,223,245,.9)', borderRadius: 10, padding: '10px 16px', color: '#071b2b', background: loading ? '#8da7b5' : 'linear-gradient(180deg,#9ee7ff,#48b9ed)', fontFamily: FONT, fontSize: 38, fontWeight: 800, lineHeight: 1, cursor: loading ? 'wait' : 'pointer', pointerEvents: 'auto', touchAction: 'manipulation', opacity: loading ? 0.8 : 1 }}
            >
              {loading ? 'Memuat…' : 'Muat Profile'}
            </button>
          </div>
          {error && (
            <div style={{ position: 'absolute', left: 122, top: 230, zIndex: 50, color: '#ffb4b4', fontFamily: FONT, fontSize: 28, maxWidth: 1100, whiteSpace: 'normal' }}>
              {error}
            </div>
          )}

          {/* ikon level (tidak ada di XML, posisi dari screenshot) */}
          <div style={shape(94, 265, 330, 330)}>
            <img src={`${T}/level-icon.png`} alt="" style={img} />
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
