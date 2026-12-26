/** Per-address limits (Cloudflare rate-limit bindings, see wrangler.toml). Without a binding the worker still runs, unlimited. */
export interface Limiter { limit(o: { key: string }): Promise<{ success: boolean }> }
export interface Limits {
  WRITE_LIMITER?: Limiter;
  /** New events and new device links, which take up storage. */
  NEW_LIMITER?: Limiter;
  READ_LIMITER?: Limiter;
}

/** Who is asking. A home with IPv6 has a huge number of addresses sharing the first 64 bits, so those count as one. */
export function caller(req: Request): string {
  const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (!ip.includes(':')) return ip;
  const [head = '', tail] = ip.toLowerCase().split('::');
  const a = head ? head.split(':') : [];
  const b = tail ? tail.split(':') : [];
  const all = tail === undefined ? a : [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return `${all.slice(0, 4).map((p) => p.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}
export async function allowed(l: Limiter | undefined, key: string): Promise<boolean> {
  return !l || (await l.limit({ key })).success;
}
