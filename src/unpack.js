// 3D shapes travel as differences from one value to the next, sorted so that plain gzip can make them small. This puts them back exactly as the loaders want them.
// File: size of the result, length of the list, the list, the data. A list item: where to, bytes a value, values a point, points, and for texture positions how fine they are
export function unpack(B) {
  const h = new DataView(B); if (h.byteLength < 12 || h.getUint32(0, true) !== 0x31505748) return B; const out = new ArrayBuffer(h.getUint32(4, true)), n = h.getUint32(8, true), L = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 12, n))), s = new Uint8Array(B, 12 + n); let at = 0;
  for (const [o, size, comp, count, fine] of L) {
    const N = comp * count, D = fine ? new Float32Array(out, o, N) : size === 1 ? new Uint8Array(out, o, N) : size === 2 ? new Uint16Array(out, o, N) : new Uint32Array(out, o, N);
    for (let c = 0; c < comp; c++) { let v = 0; for (let i = 0, j = c; i < count; i++, j += comp) { let z = s[at + i]; if (size > 1) z |= s[at + count + i] << 8; if (size > 2) z |= s[at + 2 * count + i] << 16 | s[at + 3 * count + i] << 24; v = v + (z >>> 1 ^ -(z & 1)) | 0; D[j] = fine ? (v << 16 >> 16) / fine : v; } at += count * size; }
  } return out;
}
