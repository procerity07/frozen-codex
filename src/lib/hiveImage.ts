import { Platform } from 'react-native';
import { HIVE_COLOR_HEX, MEMBER_COLOR, coordsOf, type Hive } from '@/lib/hive';

const KIND_FILL: Record<string, string> = { fort: '#B45309', gate: '#7C3AED', gather: '#0EA5E9', warehouse: '#0EA5E9', hospital: '#0EA5E9', outpost: '#16A34A', blocked: '#475569' };

type Piece = Hive['pieces'][number];
export const pieceFill = (p: Piece) => (p.kind === 'member' ? HIVE_COLOR_HEX[p.color ?? MEMBER_COLOR] : KIND_FILL[p.kind] ?? '#64748B');
export const pieceLabel = (p: Piece) => (p.kind === 'member' ? p.name ?? '' : p.kind === 'blocked' ? '' : p.kind[0]!.toUpperCase() + p.kind.slice(1));

/** Size and grid of the map image (shared by the website PNG and the phone app's share image). */
export function hiveImageLayout(h: Hive) {
  const pad = 3;
  const c0 = Math.min(...h.pieces.map((p) => p.col)) - pad, r0 = Math.min(...h.pieces.map((p) => p.row)) - pad;
  const c1 = Math.max(...h.pieces.map((p) => p.col + p.size)) + pad, r1 = Math.max(...h.pieces.map((p) => p.row + p.size)) + pad;
  // Never larger than 1800px a side, title included, however spread out the plan is.
  const head = 40, MAX = 1800;
  const cell = Math.min(40, MAX / Math.max(1, c1 - c0), (MAX - head) / Math.max(1, r1 - r0));
  return { c0, r0, cols: c1 - c0, rows: r1 - r0, cell, head, width: (c1 - c0) * cell, height: (r1 - r0) * cell + head };
}

/** Website: draws the plan's pieces (no map art) as a clean PNG and downloads it.
 *  Resolves true once the download has started, false if the image couldn't be made (or not on the website). */
export async function downloadHiveImage(h: Hive): Promise<boolean> {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !h.pieces.length) return false;
  const { c0, r0, cols, rows, cell } = hiveImageLayout(h); const c1 = c0 + cols, r1 = r0 + rows;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cell; canvas.height = rows * cell + 40;
  try {
  const g = canvas.getContext('2d');
  if (!g) return false;
  g.fillStyle = '#0F172A'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.strokeStyle = 'rgba(148,163,184,0.12)';
  for (let c = 0; c <= c1 - c0; c++) { g.beginPath(); g.moveTo(c * cell, 40); g.lineTo(c * cell, canvas.height); g.stroke(); }
  for (let r = 0; r <= r1 - r0; r++) { g.beginPath(); g.moveTo(0, 40 + r * cell); g.lineTo(canvas.width, 40 + r * cell); g.stroke(); }
  g.fillStyle = '#F8FAFC'; g.font = 'bold 20px sans-serif'; g.textBaseline = 'middle';
  g.fillText(h.name, 10, 20);
  for (const p of h.pieces) {
    const x = (p.col - c0) * cell, y = 40 + (p.row - r0) * cell, s = p.size * cell;
    g.fillStyle = pieceFill(p);
    const m = Math.min(1, s * 0.1);
    g.fillRect(x + m, y + m, Math.max(0, s - 2 * m), Math.max(0, s - 2 * m));
    const label = pieceLabel(p);
    if (label && s >= 28) { // too small to read below this, so leave the coloured square only
      const xy = coordsOf(h, p.col, p.row);
      g.fillStyle = '#0B1120'; g.textAlign = 'center';
      g.font = `bold ${Math.max(8, Math.floor(cell * 0.38))}px sans-serif`;
      g.fillText(label.slice(0, 12), x + s / 2, y + s / 2 - cell * 0.22, s - 4);
      g.font = `${Math.max(7, Math.floor(cell * 0.3))}px sans-serif`;
      g.fillText(`${xy.x}:${xy.y}`, x + s / 2, y + s / 2 + cell * 0.28, s - 4);
      g.textAlign = 'left';
    }
  }
  const name = `${h.name.replace(/[^a-z0-9 _-]/gi, '').trim() || 'hive'}.png`;
  const save = (href: string, done?: () => void) => {
    const a = document.createElement('a');
    a.href = href; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    done?.();
  };
  const blob = canvas.toBlob ? await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png')) : null;
  if (blob) {
    const url = URL.createObjectURL(blob);
    save(url, () => setTimeout(() => URL.revokeObjectURL(url), 10_000));
    return true;
  }
  const data = canvas.toDataURL('image/png');
  if (!data.startsWith('data:image/png')) return false;
  save(data);
  return true;
  } catch {
    return false;
  }
}

/** Website only: opens a print-friendly member list. */
export function printRelocation(text: string): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const w = window.open('', '_blank');
  if (!w) return false;
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Hive list</title><pre style="font:16px/1.6 sans-serif;white-space:pre-wrap;padding:24px">${esc(text)}</pre>`);
  w.document.close(); w.focus(); w.print();
  return true;
}
