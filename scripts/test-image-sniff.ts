import assert from 'node:assert/strict';
import { sniffImage } from '../src/lib/imageSniff';

const u = (...n: number[]) => Uint8Array.from(n);
assert.equal(sniffImage(u(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0)), 'image/png');
assert.equal(sniffImage(u(0xff, 0xd8, 0xff, 0xe0)), 'image/jpeg');
assert.equal(sniffImage(u(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50)), 'image/webp');
assert.equal(sniffImage(u(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45)), null, 'WAV is not WebP');
assert.equal(sniffImage(new TextEncoder().encode('<html><script>alert(1)</script>')), null);
assert.equal(sniffImage(u(0x89, 0x50)), null, 'truncated PNG header');
assert.equal(sniffImage(new Uint8Array(0)), null);
console.log('test-image-sniff: 7 passed');
