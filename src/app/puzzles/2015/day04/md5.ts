/** MD5 (RFC 1321), allocating nothing per hash: the search computes millions of them. */
const SHIFTS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const SHIFT = Uint8Array.from({ length: 64 }, (_, i) => SHIFTS[(i >> 4) * 4 + (i % 4)]);
const SINE = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32));
/** The 64-byte block being mixed, as little-endian words. */
const words = new Int32Array(16);

/** Hashes the first `length` bytes of `bytes` into the four words of `state`. */
export function md5(bytes: Uint8Array, length: number, state: Int32Array): void {
  state[0] = 0x67452301;
  state[1] = 0xefcdab89;
  state[2] = 0x98badcfe;
  state[3] = 0x10325476;
  // Padding is a 1 bit, zeros, and the length in bits in the last 8 bytes of the last block.
  const end = (((length + 8) >> 6) + 1) << 6;
  for (let start = 0; start < end; start += 64) {
    words.fill(0);
    const stop = Math.min(length, start + 64);
    for (let i = start; i < stop; i++) words[(i - start) >> 2] |= bytes[i] << ((i % 4) * 8);
    if (length >= start && length < start + 64) {
      words[(length - start) >> 2] |= 0x80 << ((length % 4) * 8);
    }
    if (start + 64 === end) {
      words[14] = length << 3;
      words[15] = length >>> 29;
    }
    mix(state);
  }
}

function mix(state: Int32Array): void {
  let a = state[0];
  let b = state[1];
  let c = state[2];
  let d = state[3];
  for (let i = 0; i < 64; i++) {
    let f: number;
    let g: number;
    if (i < 16) {
      f = (b & c) | (~b & d);
      g = i;
    } else if (i < 32) {
      f = (d & b) | (~d & c);
      g = (5 * i + 1) & 15;
    } else if (i < 48) {
      f = b ^ c ^ d;
      g = (3 * i + 5) & 15;
    } else {
      f = c ^ (b | ~d);
      g = (7 * i) & 15;
    }
    const x = (a + f + SINE[i] + words[g]) | 0;
    a = d;
    d = c;
    c = b;
    b = (b + ((x << SHIFT[i]) | (x >>> (32 - SHIFT[i])))) | 0;
  }
  state[0] += a;
  state[1] += b;
  state[2] += c;
  state[3] += d;
}

/** The digest as 32 hex digits. */
export function hex(state: Int32Array): string {
  return Array.from({ length: 16 }, (_, i) =>
    ((state[i >> 2] >>> ((i % 4) * 8)) & 0xff).toString(16).padStart(2, '0'),
  ).join('');
}

/** How many `0`s the hex digest starts with, without building the string. */
export function leadingZeros(state: Int32Array): number {
  let zeros = 0;
  for (let i = 0; i < 16; i++) {
    const byte = (state[i >> 2] >>> ((i % 4) * 8)) & 0xff;
    if (byte) return byte < 16 ? zeros + 1 : zeros;
    zeros += 2;
  }
  return zeros;
}
