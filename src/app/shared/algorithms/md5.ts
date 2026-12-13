/** MD5 (RFC 1321), allocating nothing per hash: the search computes millions of them. */
const SHIFTS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const SHIFT = Uint8Array.from({ length: 64 }, (_, i) => SHIFTS[(i >> 4) * 4 + (i % 4)]);
const SINE = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32));
/** The 64-byte block being mixed, as little-endian words. */
const words = new Int32Array(16);

/**
 * Hashes the first `length` bytes of `bytes` into the four words of `state`. When `state` already
 * holds the first `done` bytes, mixed in by `md5Block`, only the rest are read.
 */
export function md5(bytes: Uint8Array, length: number, state: Int32Array, done = 0): void {
  if (!done) reset(state);
  // Padding is a 1 bit, zeros, and the length in bits in the last 8 bytes of the last block.
  const end = (((length + 8) >> 6) + 1) << 6;
  for (let start = done; start < end; start += 64) {
    load(bytes, start, Math.min(length, start + 64));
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

/**
 * Mixes the full 64 bytes from `start` into `state`, which holds those before them. Messages that
 * begin alike can then share this work.
 */
export function md5Block(bytes: Uint8Array, start: number, state: Int32Array): void {
  if (!start) reset(state);
  load(bytes, start, start + 64);
  mix(state);
}

function reset(state: Int32Array): void {
  state[0] = 0x67452301;
  state[1] = 0xefcdab89;
  state[2] = 0x98badcfe;
  state[3] = 0x10325476;
}

function load(bytes: Uint8Array, start: number, stop: number): void {
  words.fill(0);
  for (let i = start; i < stop; i++) words[(i - start) >> 2] |= bytes[i] << ((i % 4) * 8);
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

/** A left rotation, then an addition: how every MD5 step ends. */
const turn = (x: number, by: number, add: number) => (((x << by) | (x >>> (32 - by))) + add) | 0;

/**
 * The first word of the digest (its first 8 hex digits, lowest byte first) of a message that is
 * already padded into one block of 16 words. For searches over tens of millions of messages: the
 * steps are written out, and the last three, which do not change this word, are left out.
 */
export function md5FirstWord(w: Int32Array): number {
  let a = 0x67452301;
  let b = 0xefcdab89 | 0;
  let c = 0x98badcfe | 0;
  let d = 0x10325476;
  a = turn((a + (d ^ (b & (c ^ d))) + w[0] + (0xd76aa478 | 0)) | 0, 7, b);
  d = turn((d + (c ^ (a & (b ^ c))) + w[1] + (0xe8c7b756 | 0)) | 0, 12, a);
  c = turn((c + (b ^ (d & (a ^ b))) + w[2] + (0x242070db | 0)) | 0, 17, d);
  b = turn((b + (a ^ (c & (d ^ a))) + w[3] + (0xc1bdceee | 0)) | 0, 22, c);
  a = turn((a + (d ^ (b & (c ^ d))) + w[4] + (0xf57c0faf | 0)) | 0, 7, b);
  d = turn((d + (c ^ (a & (b ^ c))) + w[5] + (0x4787c62a | 0)) | 0, 12, a);
  c = turn((c + (b ^ (d & (a ^ b))) + w[6] + (0xa8304613 | 0)) | 0, 17, d);
  b = turn((b + (a ^ (c & (d ^ a))) + w[7] + (0xfd469501 | 0)) | 0, 22, c);
  a = turn((a + (d ^ (b & (c ^ d))) + w[8] + (0x698098d8 | 0)) | 0, 7, b);
  d = turn((d + (c ^ (a & (b ^ c))) + w[9] + (0x8b44f7af | 0)) | 0, 12, a);
  c = turn((c + (b ^ (d & (a ^ b))) + w[10] + (0xffff5bb1 | 0)) | 0, 17, d);
  b = turn((b + (a ^ (c & (d ^ a))) + w[11] + (0x895cd7be | 0)) | 0, 22, c);
  a = turn((a + (d ^ (b & (c ^ d))) + w[12] + (0x6b901122 | 0)) | 0, 7, b);
  d = turn((d + (c ^ (a & (b ^ c))) + w[13] + (0xfd987193 | 0)) | 0, 12, a);
  c = turn((c + (b ^ (d & (a ^ b))) + w[14] + (0xa679438e | 0)) | 0, 17, d);
  b = turn((b + (a ^ (c & (d ^ a))) + w[15] + (0x49b40821 | 0)) | 0, 22, c);
  a = turn((a + (c ^ (d & (b ^ c))) + w[1] + (0xf61e2562 | 0)) | 0, 5, b);
  d = turn((d + (b ^ (c & (a ^ b))) + w[6] + (0xc040b340 | 0)) | 0, 9, a);
  c = turn((c + (a ^ (b & (d ^ a))) + w[11] + (0x265e5a51 | 0)) | 0, 14, d);
  b = turn((b + (d ^ (a & (c ^ d))) + w[0] + (0xe9b6c7aa | 0)) | 0, 20, c);
  a = turn((a + (c ^ (d & (b ^ c))) + w[5] + (0xd62f105d | 0)) | 0, 5, b);
  d = turn((d + (b ^ (c & (a ^ b))) + w[10] + (0x02441453 | 0)) | 0, 9, a);
  c = turn((c + (a ^ (b & (d ^ a))) + w[15] + (0xd8a1e681 | 0)) | 0, 14, d);
  b = turn((b + (d ^ (a & (c ^ d))) + w[4] + (0xe7d3fbc8 | 0)) | 0, 20, c);
  a = turn((a + (c ^ (d & (b ^ c))) + w[9] + (0x21e1cde6 | 0)) | 0, 5, b);
  d = turn((d + (b ^ (c & (a ^ b))) + w[14] + (0xc33707d6 | 0)) | 0, 9, a);
  c = turn((c + (a ^ (b & (d ^ a))) + w[3] + (0xf4d50d87 | 0)) | 0, 14, d);
  b = turn((b + (d ^ (a & (c ^ d))) + w[8] + (0x455a14ed | 0)) | 0, 20, c);
  a = turn((a + (c ^ (d & (b ^ c))) + w[13] + (0xa9e3e905 | 0)) | 0, 5, b);
  d = turn((d + (b ^ (c & (a ^ b))) + w[2] + (0xfcefa3f8 | 0)) | 0, 9, a);
  c = turn((c + (a ^ (b & (d ^ a))) + w[7] + (0x676f02d9 | 0)) | 0, 14, d);
  b = turn((b + (d ^ (a & (c ^ d))) + w[12] + (0x8d2a4c8a | 0)) | 0, 20, c);
  a = turn((a + (b ^ c ^ d) + w[5] + (0xfffa3942 | 0)) | 0, 4, b);
  d = turn((d + (a ^ b ^ c) + w[8] + (0x8771f681 | 0)) | 0, 11, a);
  c = turn((c + (d ^ a ^ b) + w[11] + (0x6d9d6122 | 0)) | 0, 16, d);
  b = turn((b + (c ^ d ^ a) + w[14] + (0xfde5380c | 0)) | 0, 23, c);
  a = turn((a + (b ^ c ^ d) + w[1] + (0xa4beea44 | 0)) | 0, 4, b);
  d = turn((d + (a ^ b ^ c) + w[4] + (0x4bdecfa9 | 0)) | 0, 11, a);
  c = turn((c + (d ^ a ^ b) + w[7] + (0xf6bb4b60 | 0)) | 0, 16, d);
  b = turn((b + (c ^ d ^ a) + w[10] + (0xbebfbc70 | 0)) | 0, 23, c);
  a = turn((a + (b ^ c ^ d) + w[13] + (0x289b7ec6 | 0)) | 0, 4, b);
  d = turn((d + (a ^ b ^ c) + w[0] + (0xeaa127fa | 0)) | 0, 11, a);
  c = turn((c + (d ^ a ^ b) + w[3] + (0xd4ef3085 | 0)) | 0, 16, d);
  b = turn((b + (c ^ d ^ a) + w[6] + (0x04881d05 | 0)) | 0, 23, c);
  a = turn((a + (b ^ c ^ d) + w[9] + (0xd9d4d039 | 0)) | 0, 4, b);
  d = turn((d + (a ^ b ^ c) + w[12] + (0xe6db99e5 | 0)) | 0, 11, a);
  c = turn((c + (d ^ a ^ b) + w[15] + (0x1fa27cf8 | 0)) | 0, 16, d);
  b = turn((b + (c ^ d ^ a) + w[2] + (0xc4ac5665 | 0)) | 0, 23, c);
  a = turn((a + (c ^ (b | ~d)) + w[0] + (0xf4292244 | 0)) | 0, 6, b);
  d = turn((d + (b ^ (a | ~c)) + w[7] + (0x432aff97 | 0)) | 0, 10, a);
  c = turn((c + (a ^ (d | ~b)) + w[14] + (0xab9423a7 | 0)) | 0, 15, d);
  b = turn((b + (d ^ (c | ~a)) + w[5] + (0xfc93a039 | 0)) | 0, 21, c);
  a = turn((a + (c ^ (b | ~d)) + w[12] + (0x655b59c3 | 0)) | 0, 6, b);
  d = turn((d + (b ^ (a | ~c)) + w[3] + (0x8f0ccc92 | 0)) | 0, 10, a);
  c = turn((c + (a ^ (d | ~b)) + w[10] + (0xffeff47d | 0)) | 0, 15, d);
  b = turn((b + (d ^ (c | ~a)) + w[1] + (0x85845dd1 | 0)) | 0, 21, c);
  a = turn((a + (c ^ (b | ~d)) + w[8] + (0x6fa87e4f | 0)) | 0, 6, b);
  d = turn((d + (b ^ (a | ~c)) + w[15] + (0xfe2ce6e0 | 0)) | 0, 10, a);
  c = turn((c + (a ^ (d | ~b)) + w[6] + (0xa3014314 | 0)) | 0, 15, d);
  b = turn((b + (d ^ (c | ~a)) + w[13] + (0x4e0811a1 | 0)) | 0, 21, c);
  a = turn((a + (c ^ (b | ~d)) + w[4] + (0xf7537e82 | 0)) | 0, 6, b);
  return (a + 0x67452301) | 0;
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
