/** Kingdom card content (pure) and the website PNG renderer. Only what the player leaves visible is included. */

export type CardFormat = 'landscape' | 'square' | 'portrait';
export const CARD_SIZE: Record<CardFormat, { w: number; h: number }> = { landscape: { w: 1200, h: 630 }, square: { w: 1080, h: 1080 }, portrait: { w: 1080, h: 1350 } };
export const CARD_FIELDS = ['name', 'title', 'realm', 'alliance', 'citadel', 'power', 'hero', 'collection', 'achievements'] as const;
export type CardField = (typeof CARD_FIELDS)[number];
export const FIELD_LABEL: Record<CardField, string> = { name: 'Name', title: 'Title', realm: 'Kingdom number', alliance: 'Alliance', citadel: 'Castle level', power: 'Power', hero: 'Favourite hero', collection: 'Hero collection', achievements: 'Achievements' };

export interface CardData {
  name: string; title: string; realm: string; alliance: string; citadel: number | null; power: string; hero: string;
  collection: string; achievements: string[]; stage: string;
}
export function cardLines(d: CardData, hidden: string[]) {
  const on = (f: CardField) => !hidden.includes(f);
  return {
    name: on('name') ? d.name : '', title: on('title') ? d.title : '',
    facts: [on('citadel') && d.citadel !== null ? `Citadel ${d.citadel}` : '', on('power') && d.power ? `Power ${d.power}` : '', on('realm') && d.realm ? `Kingdom #${d.realm}` : '', on('alliance') && d.alliance ? d.alliance : ''].filter(Boolean),
    hero: on('hero') ? d.hero : '', collection: on('collection') ? d.collection : '', achievements: on('achievements') ? d.achievements.slice(0, 3) : [],
  };
}
/** Plain text for Discord, same visibility rules. */
export function cardText(d: CardData, hidden: string[]): string {
  const l = cardLines(d, hidden);
  return [l.name ? `**${l.name}**${l.title ? ` — ${l.title}` : ''}` : '', l.facts.join(' · '), l.hero ? `Favourite hero: ${l.hero}` : '', l.collection, l.achievements.length ? `Achievements: ${l.achievements.join(', ')}` : '', `${d.stage} · made with Frozen Codex`].filter(Boolean).join('\n');
}

const load = (uri: string) => new Promise<HTMLImageElement | null>((res) => { const i = new window.Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = uri; });
function cover(g: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, fx = 0.55) {
  const s = Math.max(w / img.width, h / img.height); const dw = img.width * s, dh = img.height * s;
  g.drawImage(img, Math.min(0, Math.max(w - dw, w / 2 - dw * fx)), (h - dh) * 0.4, dw, dh);
}

/** Draws the card on the website. Returns a PNG data URL, or null where canvas isn't available. */
export async function renderCard(d: CardData, hidden: string[], f: CardFormat, art: { castle: string; hero?: string }): Promise<string | null> {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !('Image' in window)) return null;
  const { w, h } = CARD_SIZE[f]; const l = cardLines(d, hidden);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (!g) return null;
  g.fillStyle = '#0B1430'; g.fillRect(0, 0, w, h);
  const castle = await load(art.castle); if (castle) cover(g, castle, w, h);
  const grd = f === 'landscape' ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, 'rgba(6,11,24,0.1)'); grd.addColorStop(f === 'landscape' ? 0.0 : 0.35, 'rgba(6,11,24,0.15)'); grd.addColorStop(1, 'rgba(6,11,24,0.9)');
  if (f === 'landscape') { const lg = g.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, 'rgba(6,11,24,0.92)'); lg.addColorStop(0.55, 'rgba(6,11,24,0.35)'); lg.addColorStop(1, 'rgba(6,11,24,0)'); g.fillStyle = lg; }
  else g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(226,184,92,0.55)'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28);
  const pad = 60; let y = f === 'landscape' ? 120 : h * 0.5;
  const heroImg = art.hero && l.hero ? await load(art.hero) : null;
  const hs = f === 'landscape' ? 150 : 190;
  if (heroImg) {
    g.save(); g.beginPath(); g.arc(pad + hs / 2, y + hs / 2, hs / 2, 0, Math.PI * 2); g.closePath(); g.clip();
    const s = Math.max(hs / heroImg.width, hs / heroImg.height); g.drawImage(heroImg, pad + (hs - heroImg.width * s) / 2, y, heroImg.width * s, heroImg.height * s); g.restore();
    g.strokeStyle = '#E2B85C'; g.lineWidth = 4; g.beginPath(); g.arc(pad + hs / 2, y + hs / 2, hs / 2, 0, Math.PI * 2); g.stroke();
    y += hs + 30;
  }
  g.textBaseline = 'top'; g.fillStyle = '#E2B85C'; g.font = '700 22px Georgia, serif'; g.fillText('THE ROYAL KEEP', pad, f === 'landscape' ? 60 : 60);
  if (l.name) { g.fillStyle = '#F6EEDB'; g.font = `700 ${f === 'landscape' ? 54 : 64}px Georgia, serif`; g.fillText(l.name.slice(0, 28), pad, y); y += f === 'landscape' ? 64 : 76; }
  if (l.title) { g.fillStyle = '#E2B85C'; g.font = 'italic 28px Georgia, serif'; g.fillText(l.title, pad, y); y += 42; }
  g.fillStyle = '#D9CFB8'; g.font = '30px sans-serif';
  if (l.facts.length) { g.fillText(l.facts.join('  ·  ').slice(0, 70), pad, y); y += 46; }
  if (l.hero) { g.fillText(`Favourite hero: ${l.hero}`, pad, y); y += 42; }
  if (l.collection) { g.fillText(l.collection, pad, y); y += 42; }
  if (l.achievements.length) { g.fillStyle = '#E2B85C'; g.font = '26px sans-serif'; g.fillText(`★ ${l.achievements.join('   ★ ')}`.slice(0, 80), pad, y); }
  g.fillStyle = 'rgba(246,238,219,0.7)'; g.font = '20px sans-serif'; g.textAlign = 'right'; g.fillText(`${d.stage} · Frozen Codex`, w - 40, h - 52);
  try { return c.toDataURL('image/png'); } catch { return null; }
}
