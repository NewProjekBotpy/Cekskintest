/**
 * Mesin render poster tunggal. Preview dan ekspor PNG memakai fungsi yang sama,
 * sehingga apa yang terlihat di layar identik dengan file yang diunduh.
 *
 * Geometri kartu (50 slot + banner) berasal dari poster-template-layout.json.
 * Crop gambar TIDAK lagi memakai angka dx/dy/width/height dari template
 * (angka itu hanya cocok untuk gambar contoh template), melainkan "cover" dengan
 * titik fokus otomatis sehingga karakter/wajah tetap berada di dalam kotak.
 */
import layoutJson from './poster-template-layout.json';

export const POSTER_W = 1080;
export const POSTER_H = 1920;

// Avatar bawaan dipakai konsisten pada semua poster, termasuk saat profil tidak diisi.
const DEFAULT_AVATAR_SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 240\"><defs><linearGradient id=\"bg\" x2=\"1\" y2=\"1\"><stop stop-color=\"#063b70\"/><stop offset=\"1\" stop-color=\"#001b42\"/></linearGradient><linearGradient id=\"cyan\" x2=\"0\" y2=\"1\"><stop stop-color=\"#39e5ff\"/><stop offset=\"1\" stop-color=\"#087fc9\"/></linearGradient></defs><rect x=\"5\" y=\"5\" width=\"230\" height=\"230\" rx=\"29\" fill=\"#111a26\" stroke=\"#a58b5e\" stroke-width=\"7\"/><rect x=\"12\" y=\"12\" width=\"216\" height=\"216\" rx=\"23\" fill=\"url(#bg)\" stroke=\"#087fbd\" stroke-width=\"4\"/><path d=\"M24 31 72 58 72 15 M216 31 168 58 168 15 M24 209 72 182 72 225 M216 209 168 182 168 225\" fill=\"none\" stroke=\"#14b9ed\" stroke-width=\"7\"/><path d=\"M37 48 120 91 203 48 203 80 145 111 145 203 120 221 95 203 95 111 37 80Z\" fill=\"url(#cyan)\"/><path d=\"M60 90 95 111 95 194 78 179 78 123 60 112Z M180 90 145 111 145 194 162 179 162 123 180 112Z\" fill=\"#003c78\"/></svg>";
const DEFAULT_AVATAR_SRC = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(DEFAULT_AVATAR_SVG);

type Box = { x: number; y: number; width: number; height: number };
type Layout = { width: number; height: number; profile: Box; slots: Box[] };
const layout = layoutJson as unknown as Layout;

/* ------------------------------------------------------------------ */
/* Tipe publik                                                         */
/* ------------------------------------------------------------------ */

export type PosterSkin = { key: string; heroName: string; skinName: string; imageUrl: string };

export type Palette = { hi: string; mid: string; lo: string; glow: string };

export type PosterOptions = {
  skins: PosterSkin[];
  player?: { nickname: string; userId: number; zoneId: number; rank: string; level: string; region: string };
  palette: Palette;
  contact: string;
  title: string;
  price: string;
  /** true = gambar yang membuat canvas "tainted" tetap digambar (hanya untuk preview) */
  allowTainted: boolean;
};

export type RenderReport = { total: number; failed: number };

/* ------------------------------------------------------------------ */
/* Warna                                                               */
/* ------------------------------------------------------------------ */

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbToHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
};

export const GOLD_PALETTE: Palette = { hi: '#f3d99a', mid: '#8c642b', lo: '#e9c77d', glow: '#d9b56a' };

export function makePalette(color: string): Palette {
  return { hi: mix(color, '#ffffff', 0.55), mid: mix(color, '#000000', 0.5), lo: mix(color, '#ffffff', 0.25), glow: color };
}

/* ------------------------------------------------------------------ */
/* Pemuatan gambar (CORS-aman)                                         */
/* ------------------------------------------------------------------ */

type Art = { img: HTMLImageElement; clean: boolean; fx: number; fy: number; hasAlpha: boolean };

const artCache = new Map<string, Promise<Art | null>>();
const blockedHosts = new Set<string>();

const loadImg = (src: string, cors: boolean) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`gagal memuat ${src}`));
    img.src = src;
  });

const hostOf = (url: string) => { try { return new URL(url, location.href).origin; } catch { return ''; } };
const isLocal = (url: string) => url.startsWith('blob:') || url.startsWith('data:') || hostOf(url) === location.origin;

const PROXIES = [
  (u: string) => `https://wsrv.nl/?url=${encodeURIComponent(u)}&w=1400&we`,
  (u: string) => `https://images.weserv.nl/?url=${encodeURIComponent(u)}&w=1400&we`,
];

/** Pusat perhatian gambar (0..1) dari tepi, saturasi, kontras latar, atau alpha. */
function analyse(img: HTMLImageElement): { fx: number; fy: number; hasAlpha: boolean } {
  const iw = img.naturalWidth || 1;
  const ih = img.naturalHeight || 1;
  const W = 64;
  const H = Math.max(16, Math.min(128, Math.round((W * ih) / iw)));
  try {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) throw new Error('no ctx');
    g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    const n = W * H;
    const L = new Float32Array(n);
    let transparent = 0;
    for (let i = 0; i < n; i++) {
      L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      if (d[i * 4 + 3] < 200) transparent++;
    }
    const hasAlpha = transparent / n > 0.08;
    // warna latar rata-rata dari cincin tepi
    let br = 0, bg = 0, bb = 0, bc = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (x < 3 || y < 3 || x >= W - 3 || y >= H - 3) {
        const i = (y * W + x) * 4; br += d[i]; bg += d[i + 1]; bb += d[i + 2]; bc++;
      }
    }
    br /= bc; bg /= bc; bb /= bc;
    let sw = 0, sx = 0, sy = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const p = i * 4;
      const edge = Math.abs(L[i + 1] - L[i - 1]) + Math.abs(L[i + W] - L[i - W]);
      const mx = Math.max(d[p], d[p + 1], d[p + 2]);
      const mn = Math.min(d[p], d[p + 1], d[p + 2]);
      const dist = (Math.abs(d[p] - br) + Math.abs(d[p + 1] - bg) + Math.abs(d[p + 2] - bb)) / 3;
      let s = hasAlpha ? (d[p + 3] / 255) * (20 + edge) : edge + (mx - mn) * 0.35 + dist * 0.5;
      s = s * s;
      const gx = Math.exp(-Math.pow(x / W - 0.5, 2) / (2 * 0.32 * 0.32));
      const gy = Math.exp(-Math.pow(y / H - 0.42, 2) / (2 * 0.5 * 0.5));
      s *= gx * gy;
      sw += s; sx += s * (x / W); sy += s * (y / H);
    }
    if (sw <= 0) return { fx: 0.5, fy: 0.4, hasAlpha };
    return { fx: sx / sw, fy: sy / sw, hasAlpha };
  } catch {
    return { fx: 0.5, fy: 0.4, hasAlpha: false };
  }
}

async function fetchArt(url: string): Promise<Art | null> {
  const attempts: Array<{ src: string; cors: boolean }> = [];
  const origin = hostOf(url);
  if (isLocal(url)) attempts.push({ src: url, cors: false });
  else {
    if (!blockedHosts.has(origin)) attempts.push({ src: url, cors: true });
    for (const p of PROXIES) attempts.push({ src: p(url), cors: true });
  }
  for (const a of attempts) {
    try {
      const img = await loadImg(a.src, a.cors);
      if (!isLocal(url) && a.src === url) { /* CORS langsung berhasil */ }
      const info = analyse(img);
      return { img, clean: true, ...info };
    } catch {
      if (a.src === url && a.cors) blockedHosts.add(origin);
    }
  }
  // Cadangan terakhir: tampil di preview, tetapi tidak aman untuk ekspor.
  if (!isLocal(url)) {
    try {
      const img = await loadImg(url, false);
      return { img, clean: false, fx: 0.5, fy: 0.4, hasAlpha: false };
    } catch { /* abaikan */ }
  }
  return null;
}

export function loadArt(url: string): Promise<Art | null> {
  if (!url) return Promise.resolve(null);
  let p = artCache.get(url);
  if (!p) {
    p = fetchArt(url).then((art) => {
      // jangan simpan kegagalan/tainted agar bisa dicoba ulang
      if (!art || !art.clean) artCache.delete(url);
      return art;
    });
    artCache.set(url, p);
  }
  return p;
}

async function preload(urls: string[]): Promise<Map<string, Art | null>> {
  const unique = [...new Set(urls.filter(Boolean))];
  const out = new Map<string, Art | null>();
  let cursor = 0;
  const worker = async () => {
    while (cursor < unique.length) {
      const u = unique[cursor++];
      out.set(u, await loadArt(u));
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, unique.length) }, worker));
  return out;
}

/* ------------------------------------------------------------------ */
/* Font                                                                */
/* ------------------------------------------------------------------ */

const FONT = "Montserrat, Inter, 'Segoe UI', Arial, sans-serif";

async function ensureFonts() {
  if (!('fonts' in document)) return;
  try {
    await Promise.race([
      Promise.all(['500', '600', '700', '800'].map((w) => document.fonts.load(`${w} 16px Montserrat`))),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch { /* pakai font cadangan */ }
}

/* ------------------------------------------------------------------ */
/* Primitif gambar                                                     */
/* ------------------------------------------------------------------ */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

/** object-fit: cover dengan titik fokus (fx, fy dalam 0..1 pada gambar sumber). */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, fx: number, fy: number) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (!iw || !ih) return;
  const s = Math.max(w / iw, h / ih);
  const sw = w / s;
  const sh = h / s;
  const sx = clamp(fx * iw - sw / 2, 0, iw - sw);
  const sy = clamp(fy * ih - sh / 2, 0, ih - sh);
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

const setFont = (ctx: CanvasRenderingContext2D, weight: number | string, px: number) => { ctx.font = `${weight} ${px}px ${FONT}`; };

function fitPx(ctx: CanvasRenderingContext2D, text: string, maxW: number, weight: number, maxPx: number, minPx: number) {
  let px = maxPx;
  setFont(ctx, weight, px);
  while (px > minPx && ctx.measureText(text).width > maxW) { px -= 0.25; setFont(ctx, weight, px); }
  return px;
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

function wrapWords(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Seimbangkan dua baris: pecah di kata yang membuat lebar kedua baris paling mirip. */
function balancedTwoLines(ctx: CanvasRenderingContext2D, text: string): [string, string] | null {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;
  let best: [string, string] | null = null;
  let bestMax = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
    if (m < bestMax) { bestMax = m; best = [a, b]; }
  }
  return best;
}

/* ------------------------------------------------------------------ */
/* Kartu                                                               */
/* ------------------------------------------------------------------ */

type Rect = { x: number; y: number; w: number; h: number };
const rectOf = (b: Box): Rect => ({
  x: Math.round(((b.x - b.width / 2) / 100) * POSTER_W),
  y: Math.round(((b.y - b.height / 2) / 100) * POSTER_H),
  w: Math.round((b.width / 100) * POSTER_W),
  h: Math.round((b.height / 100) * POSTER_H),
});

function drawFrame(ctx: CanvasRenderingContext2D, r: Rect, radius: number, pal: Palette) {
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, radius);
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  g.addColorStop(0, pal.hi);
  g.addColorStop(0.5, pal.mid);
  g.addColorStop(1, pal.lo);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = pal.glow;
  ctx.stroke();
  ctx.restore();
}

function drawPlaceholder(ctx: CanvasRenderingContext2D, r: Rect, hero: string, failed: boolean) {
  const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  g.addColorStop(0, '#34322f');
  g.addColorStop(1, '#17171a');
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.save();
  ctx.fillStyle = 'rgba(217,181,106,.16)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  setFont(ctx, 800, Math.min(r.w, r.h) * 0.55);
  ctx.fillText((hero.trim()[0] ?? '?').toUpperCase(), r.x + r.w / 2, r.y + r.h * 0.44);
  if (failed) {
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    setFont(ctx, 600, Math.max(8, r.w * 0.075));
    ctx.fillText('gambar tidak termuat', r.x + r.w / 2, r.y + r.h * 0.7);
  }
  ctx.restore();
}

function drawLabel(ctx: CanvasRenderingContext2D, win: Rect, hero: string, skin: string) {
  const padX = Math.max(4, win.w * 0.05);
  const maxW = win.w - padX * 2;
  const heroMax = clamp(win.w * 0.085, 8.5, 15);
  const skinMax = clamp(win.w * 0.1, 9.5, 18);
  const heroPx = fitPx(ctx, hero, maxW, 600, heroMax, heroMax * 0.78);
  const heroText = ellipsize(ctx, hero, maxW);

  // nama skin: 1 baris bila muat, jika tidak 2 baris seimbang
  let lines: string[] = [skin];
  let skinPx = fitPx(ctx, skin, maxW, 800, skinMax, skinMax * 0.82);
  if (ctx.measureText(skin).width > maxW) {
    skinPx = skinMax * 0.92;
    setFont(ctx, 800, skinPx);
    const two = balancedTwoLines(ctx, skin);
    if (two) {
      const widest = Math.max(ctx.measureText(two[0]).width, ctx.measureText(two[1]).width);
      if (widest > maxW) skinPx = fitPx(ctx, widest === ctx.measureText(two[0]).width ? two[0] : two[1], maxW, 800, skinPx, skinMax * 0.62);
      lines = [two[0], two[1]];
    } else {
      lines = wrapWords(ctx, skin, maxW).slice(0, 2);
    }
    setFont(ctx, 800, skinPx);
    lines = lines.map((l) => ellipsize(ctx, l, maxW));
  }

  const heroLH = heroPx * 1.25;
  const skinLH = skinPx * 1.2;
  const barH = Math.round(heroLH + skinLH * lines.length + Math.max(5, win.w * 0.05));
  const top = win.y + win.h - barH;
  const fade = Math.min(22, win.h * 0.12);
  const g = ctx.createLinearGradient(0, top - fade, 0, top);
  g.addColorStop(0, 'rgba(6,6,8,0)');
  g.addColorStop(1, 'rgba(6,6,8,.86)');
  ctx.fillStyle = g;
  ctx.fillRect(win.x, top - fade, win.w, fade);
  ctx.fillStyle = 'rgba(6,6,8,.86)';
  ctx.fillRect(win.x, top, win.w, barH);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const cx = win.x + win.w / 2;
  let y = top + Math.max(3, win.w * 0.03) + heroPx;
  setFont(ctx, 600, heroPx);
  ctx.fillStyle = '#e8d4a2';
  ctx.fillText(heroText, cx, y);
  setFont(ctx, 800, skinPx);
  ctx.fillStyle = '#ffffff';
  for (const line of lines) {
    y += skinLH;
    ctx.fillText(line, cx, y - skinPx * 0.08);
  }
}

type CardInput = { box: Box; skin: PosterSkin | null; art: Art | null; pal: Palette; radius: number };

/** Mengembalikan true bila gambar gagal dimuat. */
function drawSkinCard(ctx: CanvasRenderingContext2D, input: CardInput, allowTainted: boolean): boolean {
  const r = rectOf(input.box);
  const inset = Math.max(2, Math.round(r.w * 0.022));
  const win: Rect = { x: r.x + inset, y: r.y + inset, w: r.w - inset * 2, h: r.h - inset * 2 };
  drawFrame(ctx, r, input.radius, input.pal);

  ctx.save();
  rr(ctx, win.x, win.y, win.w, win.h, Math.max(2, input.radius - inset));
  ctx.clip();
  let failed = false;
  const usable = input.art && (input.art.clean || allowTainted) ? input.art : null;
  if (usable) {
    ctx.fillStyle = '#111116';
    ctx.fillRect(win.x, win.y, win.w, win.h);
    // sedikit bias ke bagian atas agar wajah tidak terpotong
    const fy = clamp(usable.fy * 0.6 + 0.3 * 0.4, 0, 1);
    drawCover(ctx, usable.img, win.x, win.y, win.w, win.h, usable.fx, fy);
  } else {
    failed = !!input.skin?.imageUrl;
    drawPlaceholder(ctx, win, input.skin?.heroName ?? '', failed);
  }
  // scrim gelap di atas agar nomor slot (dari ornamen) selalu terbaca
  const top = ctx.createLinearGradient(0, win.y, 0, win.y + win.h * 0.3);
  top.addColorStop(0, 'rgba(0,0,0,.55)');
  top.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = top;
  ctx.fillRect(win.x, win.y, win.w, win.h * 0.3);
  if (input.skin) drawLabel(ctx, win, input.skin.heroName, input.skin.skinName);
  ctx.restore();

  // garis tipis di tepi jendela gambar
  ctx.save();
  rr(ctx, win.x + 0.5, win.y + 0.5, win.w - 1, win.h - 1, Math.max(2, input.radius - inset));
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,244,220,.22)';
  ctx.stroke();
  ctx.restore();
  return failed;
}

function drawBanner(ctx: CanvasRenderingContext2D, pal: Palette, avatar: HTMLImageElement, player?: PosterOptions['player']): void {
  const r = rectOf(layout.profile);
  const inset = 5;
  const win: Rect = { x: r.x + inset, y: r.y + inset, w: r.w - inset * 2, h: r.h - inset * 2 };
  drawFrame(ctx, r, 20, pal);
  ctx.save();
  rr(ctx, win.x, win.y, win.w, win.h, 15);
  ctx.clip();
  const g = ctx.createLinearGradient(win.x, win.y, win.x + win.w, win.y + win.h);
  g.addColorStop(0, '#26352d');
  g.addColorStop(0.5, '#171d19');
  g.addColorStop(1, '#101311');
  ctx.fillStyle = g;
  ctx.fillRect(win.x, win.y, win.w, win.h);
  const avatarSize = Math.min(250, win.h - 34);
  const avatarX = win.x + 22;
  const avatarY = win.y + (win.h - avatarSize) / 2;
  ctx.save();
  rr(ctx, avatarX, avatarY, avatarSize, avatarSize, 24);
  ctx.clip();
  ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(80,190,245,.8)';
  rr(ctx, avatarX + 1.5, avatarY + 1.5, avatarSize - 3, avatarSize - 3, 23);
  ctx.stroke();

  const textX = avatarX + avatarSize + 34;
  const textW = Math.max(80, win.x + win.w - 28 - textX);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, 700, 24);
  ctx.fillStyle = '#e8d4a2';
  ctx.fillText('MOBILE LEGENDS: BANG BANG', textX, win.y + win.h * 0.35, textW);
  const headline = player?.nickname?.trim() || 'PLAYER PROFILE';
  const headlineSize = fitPx(ctx, headline, textW, 800, 54, 20);
  setFont(ctx, 800, headlineSize);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(ellipsize(ctx, headline, textW), textX, win.y + win.h * 0.63);
  const details = player
    ? 'ID ' + player.userId + ' · ' + player.zoneId + '  |  ' + player.rank + '  |  ' + player.level + '  |  ' + player.region
    : 'ACCOUNT SHOWCASE';
  const detailSize = fitPx(ctx, details, textW, 600, 22, 10);
  setFont(ctx, 600, detailSize);
  ctx.fillStyle = '#e8d4a2';
  ctx.fillText(ellipsize(ctx, details, textW), textX, win.y + win.h * 0.82);
  ctx.restore();
  ctx.save();
  rr(ctx, win.x + 0.5, win.y + 0.5, win.w - 1, win.h - 1, 15);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,244,220,.22)';
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

function drawFooter(ctx: CanvasRenderingContext2D, opts: PosterOptions) {
  const contact = opts.contact.trim();
  const price = opts.price ? `Rp${Number(opts.price).toLocaleString('id-ID')}` : '';
  const sub = [opts.title.trim().toUpperCase(), price].filter(Boolean).join('  ·  ') || 'PLAYER PROFILE  ·  ACCOUNT SHOWCASE';
  const maxW = 760;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (contact) {
    const px = fitPx(ctx, contact, maxW, 700, 27, 16);
    setFont(ctx, 700, px);
    ctx.fillStyle = '#f6e7c1';
    ctx.fillText(ellipsize(ctx, contact, maxW), POSTER_W / 2, 1858);
  }
  const text = sub;
  const px = fitPx(ctx, text, maxW, 500, 15, 10);
  setFont(ctx, 500, px);
  const anyCtx = ctx as unknown as { letterSpacing?: string };
  if ('letterSpacing' in anyCtx) anyCtx.letterSpacing = '1px';
  ctx.fillStyle = '#a89468';
  ctx.fillText(ellipsize(ctx, text, maxW), POSTER_W / 2, contact ? 1886 : 1872);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Render utama                                                        */
/* ------------------------------------------------------------------ */

export async function renderPoster(canvas: HTMLCanvasElement, opts: PosterOptions, scale = 1): Promise<RenderReport> {
  const skins = opts.skins.slice(0, layout.slots.length);

  const [, bg, ornament, avatar, arts] = await Promise.all([
    ensureFonts(),
    loadImg('/poster-assets/background.png', false),
    loadImg('/poster-assets/ornamen-clean.png', false),
    loadImg(DEFAULT_AVATAR_SRC, false),
    preload(skins.map((s) => s.imageUrl)),
  ]);

  canvas.width = Math.round(POSTER_W * scale);
  canvas.height = Math.round(POSTER_H * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, POSTER_W, POSTER_H);
  ctx.drawImage(bg, 0, 0, POSTER_W, POSTER_H);

  const failedUrls = new Set<string>();
  drawBanner(ctx, opts.palette, avatar, opts.player);

  skins.forEach((skin, i) => {
    const box = layout.slots[i];
    const radius = i < 5 ? 14 : 9;
    if (drawSkinCard(ctx, { box, skin, art: arts.get(skin.imageUrl) ?? null, pal: opts.palette, radius }, opts.allowTainted)) failedUrls.add(skin.imageUrl);
  });

  ctx.drawImage(ornament, 0, 0, POSTER_W, POSTER_H);
  drawFooter(ctx, opts);
  return { total: skins.length, failed: failedUrls.size };
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat PNG.'))), 'image/png');
    } catch (e) {
      reject(e instanceof Error ? e : new Error('Gagal membuat PNG.'));
    }
  });
}
