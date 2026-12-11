/** Local skin-tag artwork supplied by the project owner. */
const tagFiles: Record<string, string> = {
  'abyss': 'Abyss.png', 'anniversary': 'Anniversary.png', 'aspirant': 'Aspirant.png',
  'artifact': 'Artifact.png', 'blazing': 'Blazing.png', 'collector': 'Collector.png',
  'christmas': 'Chritsmas.png', 'dawningstars': 'Dawning stars.png', 'dragontamer': 'Dragon tamer.png',
  'elite': 'Elite.png', 'epic': 'Epic.png', 'exorcist': 'Exorcist.png', 'halloween': 'Hallowen.png',
  'hero': 'Hero.png', 'jujutsukaisen': 'Jujutsu kaisen.png', 'kof': 'KOF.png',
  'kungfupanda': 'Kungfu panda.png', 'legend': 'Legend.png', 'lightborn': 'Lighborn.png',
  'limited': 'Limited.png', 'lunarfest': 'Lunar fest.png', 'mcp': 'MCPass.png',
  'm1': 'M1.png', 'm2': 'Skin M2.png', 'm3': 'M3.png', 'mpl': 'MPL.png',
  'mworld': 'M world.png', 'neymar': 'Neymar.png', 'paquiao': 'Paquiao.png',
  'prime': 'Prime.png', 'sanrio': 'Sanrio.png', 'saintseiya': 'Saint seiya.png',
  'special': 'Special.png', 'starlight': 'Starlight bulanan.png',
  'starlightbulanan': 'Starlight bulanan.png', 'starlighttahunan': 'Starlight tahunan.png',
  'starwars': 'Star wars.png', 'summer': 'Summer.png', 'squadsaber': 'Squad Saber.png',
  'stun': 'Stun.png', 'transformer': 'Transformer.png', 'valentine': 'Valentine.png',
  'venom': 'Venom.png', 'zodiac': 'Zodiac.png', '515': '515.png',
  'dragon tamer': 'Dragon tamer.png', 'blazingbounties': 'Blazing.png',
};
for (let i = 1; i <= 29; i++) tagFiles[`s${i}`] = `S${i}.png`;
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9.]/g, '');
const normalizedFiles = new Map(Object.entries(tagFiles).map(([key, file]) => [normalize(key), file]));

export function getSkinTagImage(tag?: string | null): string | undefined {
  if (!tag) return undefined;
  const key = normalize(tag);
  const file = normalizedFiles.get(key);
  return file ? `/assets/skin-tags/${encodeURIComponent(file)}` : undefined;
}
