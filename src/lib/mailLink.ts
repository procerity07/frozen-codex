import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import qrcode from 'qrcode-generator';
import { parseMessage, type Destination, type Draft } from './messageDesigner';

/**
 * A finished message carried inside a link, so a mail written on a computer can be copied on the phone.
 * It sits after the #, which browsers don't send to the website. Copying on the phone also avoids the extra
 * line-break characters Windows adds to copied text.
 */
export interface MailLink { code: string; dest: Destination; spaced: boolean; limit: number; name: string }
export interface ReceivedMail extends MailLink { draft: Draft }

const PATH = '/tools/alliance-mail';
const MARK = 'm1=';
const DESTS: Destination[] = ['Mail', 'Bulletin', 'Chat', 'Discord', 'Plain'];
/** The largest message a link can open to, so a made-up link can't fill the device's memory. */
const MAX_BYTES = 200_000;

export function makeMailLink(m: MailLink, site: string): string {
  const packed = deflateSync(strToU8(JSON.stringify([m.code, DESTS.indexOf(m.dest), m.spaced ? 1 : 0, m.limit, m.name])), { level: 9 });
  let bin = '';
  packed.forEach((b) => { bin += String.fromCharCode(b); });
  return `${site}${PATH}#${MARK}${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

export const hasMail = (hash: string): boolean => hash.startsWith(`#${MARK}`);

/** The message in a link's # part, or null when it is damaged, cut short or not one of ours. */
export function readMailLink(hash: string): ReceivedMail | null {
  if (!hasMail(hash) || hash.length > 60_000) return null;
  try {
    const bin = atob(hash.slice(MARK.length + 1).replace(/-/g, '+').replace(/_/g, '/'));
    const raw = inflateSync(Uint8Array.from(bin, (c) => c.charCodeAt(0)), { out: new Uint8Array(MAX_BYTES) });
    const v: unknown = JSON.parse(strFromU8(raw));
    if (!Array.isArray(v)) return null;
    const [code, dest, spaced, limit, name] = v as unknown[];
    const to = DESTS[dest as number];
    if (typeof code !== 'string' || !to) return null;
    const draft = parseMessage(code);
    if (!draft.text.trim() || draft.text.length > 8000) return null;
    return { code, draft, dest: to, spaced: spaced === 1, limit: Number.isInteger(limit) && (limit as number) > 0 && (limit as number) <= 99_999 ? (limit as number) : 0, name: typeof name === 'string' ? name.slice(0, 60) : '' };
  } catch { return null; }
}

/** The scan code for a link as an SVG path, or null when the link is too long to scan easily off a screen. */
export function scanCode(link: string): { size: number; path: string } | null {
  try {
    const qr = qrcode(0, 'L');
    qr.addData(link);
    qr.make();
    const size = qr.getModuleCount();
    if (size > 117) return null;
    let path = '';
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (!qr.isDark(y, x)) continue;
      const from = x;
      while (x + 1 < size && qr.isDark(y, x + 1)) x++;
      path += `M${from} ${y}h${x - from + 1}v1h-${x - from + 1}z`;
    }
    return { size, path };
  } catch { return null; }
}
