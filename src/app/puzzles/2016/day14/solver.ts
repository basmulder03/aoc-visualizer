import { hex, md5 } from '../../../shared/algorithms/md5';
import { Part, Solver, Step } from '../../puzzle';

export const KEYS = 64;
/** How far after a candidate the five in a row may come. */
export const AHEAD = 1000;
/** How many extra times part 2 hashes each digest. */
export const STRETCH = 2016;
export const MAX_SALT = 100;
/** A progress step is yielded each time this many more indexes have been hashed. */
export const PROGRESS = 100;
/** The window: a candidate and the indexes ahead of it. */
const SLOTS = AHEAD + 1;

export interface Key {
  index: number;
  /** The hex digit that is three in a row at `index` and five in a row at `confirmedBy`. */
  char: string;
  /** The latest index within reach with the five in a row. */
  confirmedBy: number;
}

export interface PadView {
  part: Part;
  salt: string;
  /** The index being looked at. */
  index: number;
  /** The highest index hashed so far, -1 at the start. */
  hashed: number;
  /** The keys found so far, in order. */
  keys: readonly Key[];
  /** Set when `index` has three in a row. */
  candidate?: { char: string; digest: string };
  /** Set when the candidate turns out to be a key. */
  confirm?: { index: number; digest: string };
}

export function parse(input: string): string {
  const salt = input.trim();
  if (!salt) throw new Error('The salt is empty');
  if (/\s/.test(salt)) throw new Error('The salt must be a single word');
  if (salt.length > MAX_SALT) throw new Error(`The salt has ${salt.length} characters, at most ${MAX_SALT} are allowed`);
  return salt;
}

/** The two hex digits of every byte as two bytes of a message word, the first digit lowest. */
const PAIRS = Int32Array.from({ length: 256 }, (_, byte) => {
  const digits = byte.toString(16).padStart(2, '0');
  return digits.charCodeAt(0) | (digits.charCodeAt(1) << 8);
});

/** A left rotation, then an addition: how every MD5 step ends. */
const turn = (x: number, by: number, add: number) => (((x << by) | (x >>> (32 - by))) + add) | 0;

/**
 * Replaces the digest in `state` by the MD5 of its 32 hex digits. Part 2 does this over 40 million
 * times, too many for the general `md5`: the digits go straight into the message words w0 to w7, the
 * steps are written out, and the padding (always the same) is folded into their constants.
 */
function rehash(state: Int32Array): void {
  const w0 = PAIRS[state[0] & 0xff] | (PAIRS[(state[0] >>> 8) & 0xff] << 16);
  const w1 = PAIRS[(state[0] >>> 16) & 0xff] | (PAIRS[state[0] >>> 24] << 16);
  const w2 = PAIRS[state[1] & 0xff] | (PAIRS[(state[1] >>> 8) & 0xff] << 16);
  const w3 = PAIRS[(state[1] >>> 16) & 0xff] | (PAIRS[state[1] >>> 24] << 16);
  const w4 = PAIRS[state[2] & 0xff] | (PAIRS[(state[2] >>> 8) & 0xff] << 16);
  const w5 = PAIRS[(state[2] >>> 16) & 0xff] | (PAIRS[state[2] >>> 24] << 16);
  const w6 = PAIRS[state[3] & 0xff] | (PAIRS[(state[3] >>> 8) & 0xff] << 16);
  const w7 = PAIRS[(state[3] >>> 16) & 0xff] | (PAIRS[state[3] >>> 24] << 16);
  let a = 0x67452301;
  let b = 0xefcdab89 | 0;
  let c = 0x98badcfe | 0;
  let d = 0x10325476;
  a = turn((a + (d ^ (b & (c ^ d))) + w0 + (0xd76aa478 | 0)) | 0, 7, b);
  d = turn((d + (c ^ (a & (b ^ c))) + w1 + (0xe8c7b756 | 0)) | 0, 12, a);
  c = turn((c + (b ^ (d & (a ^ b))) + w2 + (0x242070db | 0)) | 0, 17, d);
  b = turn((b + (a ^ (c & (d ^ a))) + w3 + (0xc1bdceee | 0)) | 0, 22, c);
  a = turn((a + (d ^ (b & (c ^ d))) + w4 + (0xf57c0faf | 0)) | 0, 7, b);
  d = turn((d + (c ^ (a & (b ^ c))) + w5 + (0x4787c62a | 0)) | 0, 12, a);
  c = turn((c + (b ^ (d & (a ^ b))) + w6 + (0xa8304613 | 0)) | 0, 17, d);
  b = turn((b + (a ^ (c & (d ^ a))) + w7 + (0xfd469501 | 0)) | 0, 22, c);
  a = turn((a + (d ^ (b & (c ^ d))) + (0x69809958 | 0)) | 0, 7, b);
  d = turn((d + (c ^ (a & (b ^ c))) + (0x8b44f7af | 0)) | 0, 12, a);
  c = turn((c + (b ^ (d & (a ^ b))) + (0xffff5bb1 | 0)) | 0, 17, d);
  b = turn((b + (a ^ (c & (d ^ a))) + (0x895cd7be | 0)) | 0, 22, c);
  a = turn((a + (d ^ (b & (c ^ d))) + (0x6b901122 | 0)) | 0, 7, b);
  d = turn((d + (c ^ (a & (b ^ c))) + (0xfd987193 | 0)) | 0, 12, a);
  c = turn((c + (b ^ (d & (a ^ b))) + (0xa679448e | 0)) | 0, 17, d);
  b = turn((b + (a ^ (c & (d ^ a))) + (0x49b40821 | 0)) | 0, 22, c);
  a = turn((a + (c ^ (d & (b ^ c))) + w1 + (0xf61e2562 | 0)) | 0, 5, b);
  d = turn((d + (b ^ (c & (a ^ b))) + w6 + (0xc040b340 | 0)) | 0, 9, a);
  c = turn((c + (a ^ (b & (d ^ a))) + (0x265e5a51 | 0)) | 0, 14, d);
  b = turn((b + (d ^ (a & (c ^ d))) + w0 + (0xe9b6c7aa | 0)) | 0, 20, c);
  a = turn((a + (c ^ (d & (b ^ c))) + w5 + (0xd62f105d | 0)) | 0, 5, b);
  d = turn((d + (b ^ (c & (a ^ b))) + (0x02441453 | 0)) | 0, 9, a);
  c = turn((c + (a ^ (b & (d ^ a))) + (0xd8a1e681 | 0)) | 0, 14, d);
  b = turn((b + (d ^ (a & (c ^ d))) + w4 + (0xe7d3fbc8 | 0)) | 0, 20, c);
  a = turn((a + (c ^ (d & (b ^ c))) + (0x21e1cde6 | 0)) | 0, 5, b);
  d = turn((d + (b ^ (c & (a ^ b))) + (0xc33708d6 | 0)) | 0, 9, a);
  c = turn((c + (a ^ (b & (d ^ a))) + w3 + (0xf4d50d87 | 0)) | 0, 14, d);
  b = turn((b + (d ^ (a & (c ^ d))) + (0x455a156d | 0)) | 0, 20, c);
  a = turn((a + (c ^ (d & (b ^ c))) + (0xa9e3e905 | 0)) | 0, 5, b);
  d = turn((d + (b ^ (c & (a ^ b))) + w2 + (0xfcefa3f8 | 0)) | 0, 9, a);
  c = turn((c + (a ^ (b & (d ^ a))) + w7 + (0x676f02d9 | 0)) | 0, 14, d);
  b = turn((b + (d ^ (a & (c ^ d))) + (0x8d2a4c8a | 0)) | 0, 20, c);
  a = turn((a + (b ^ c ^ d) + w5 + (0xfffa3942 | 0)) | 0, 4, b);
  d = turn((d + (a ^ b ^ c) + (0x8771f701 | 0)) | 0, 11, a);
  c = turn((c + (d ^ a ^ b) + (0x6d9d6122 | 0)) | 0, 16, d);
  b = turn((b + (c ^ d ^ a) + (0xfde5390c | 0)) | 0, 23, c);
  a = turn((a + (b ^ c ^ d) + w1 + (0xa4beea44 | 0)) | 0, 4, b);
  d = turn((d + (a ^ b ^ c) + w4 + (0x4bdecfa9 | 0)) | 0, 11, a);
  c = turn((c + (d ^ a ^ b) + w7 + (0xf6bb4b60 | 0)) | 0, 16, d);
  b = turn((b + (c ^ d ^ a) + (0xbebfbc70 | 0)) | 0, 23, c);
  a = turn((a + (b ^ c ^ d) + (0x289b7ec6 | 0)) | 0, 4, b);
  d = turn((d + (a ^ b ^ c) + w0 + (0xeaa127fa | 0)) | 0, 11, a);
  c = turn((c + (d ^ a ^ b) + w3 + (0xd4ef3085 | 0)) | 0, 16, d);
  b = turn((b + (c ^ d ^ a) + w6 + (0x04881d05 | 0)) | 0, 23, c);
  a = turn((a + (b ^ c ^ d) + (0xd9d4d039 | 0)) | 0, 4, b);
  d = turn((d + (a ^ b ^ c) + (0xe6db99e5 | 0)) | 0, 11, a);
  c = turn((c + (d ^ a ^ b) + (0x1fa27cf8 | 0)) | 0, 16, d);
  b = turn((b + (c ^ d ^ a) + w2 + (0xc4ac5665 | 0)) | 0, 23, c);
  a = turn((a + (c ^ (b | ~d)) + w0 + (0xf4292244 | 0)) | 0, 6, b);
  d = turn((d + (b ^ (a | ~c)) + w7 + (0x432aff97 | 0)) | 0, 10, a);
  c = turn((c + (a ^ (d | ~b)) + (0xab9424a7 | 0)) | 0, 15, d);
  b = turn((b + (d ^ (c | ~a)) + w5 + (0xfc93a039 | 0)) | 0, 21, c);
  a = turn((a + (c ^ (b | ~d)) + (0x655b59c3 | 0)) | 0, 6, b);
  d = turn((d + (b ^ (a | ~c)) + w3 + (0x8f0ccc92 | 0)) | 0, 10, a);
  c = turn((c + (a ^ (d | ~b)) + (0xffeff47d | 0)) | 0, 15, d);
  b = turn((b + (d ^ (c | ~a)) + w1 + (0x85845dd1 | 0)) | 0, 21, c);
  a = turn((a + (c ^ (b | ~d)) + (0x6fa87ecf | 0)) | 0, 6, b);
  d = turn((d + (b ^ (a | ~c)) + (0xfe2ce6e0 | 0)) | 0, 10, a);
  c = turn((c + (a ^ (d | ~b)) + w6 + (0xa3014314 | 0)) | 0, 15, d);
  b = turn((b + (d ^ (c | ~a)) + (0x4e0811a1 | 0)) | 0, 21, c);
  a = turn((a + (c ^ (b | ~d)) + w4 + (0xf7537e82 | 0)) | 0, 6, b);
  d = turn((d + (b ^ (a | ~c)) + (0xbd3af235 | 0)) | 0, 10, a);
  c = turn((c + (a ^ (d | ~b)) + w2 + (0x2ad7d2bb | 0)) | 0, 15, d);
  b = turn((b + (d ^ (c | ~a)) + (0xeb86d391 | 0)) | 0, 21, c);
  state[0] = a + 0x67452301;
  state[1] = b + 0xefcdab89;
  state[2] = c + 0x98badcfe;
  state[3] = d + 0x10325476;
}

/** The first hex digit that is three in a row (-1 if none), and a bit for every digit that is five in a row. */
function runs(state: Int32Array) {
  let triple = -1;
  let fives = 0;
  let last = -1;
  let length = 0;
  for (let i = 0; i < 32; i++) {
    // Bytes are written lowest first, each with its high digit first.
    const digit = (state[i >> 3] >>> (((i >> 1) % 4) * 8 + (i % 2 ? 0 : 4))) & 15;
    length = digit === last ? length + 1 : 1;
    last = digit;
    if (length === 3 && triple < 0) triple = digit;
    if (length === 5) fives |= 1 << digit;
  }
  return { triple, fives };
}

/**
 * Finds the index of the 64th key. An index is a key if its digest (the MD5 of the salt followed by
 * the index, in part 2 hashed 2016 more times) has a digit three times in a row, the first such digit
 * counting, and one of the next 1000 digests has that digit five times in a row. Every index is hashed
 * once, up to 1000 ahead of the one looked at, and only the latest index with five of each digit is
 * remembered: that answers the question without searching.
 */
export function oneTimePad(part: Part): Solver<PadView> {
  return function* (input) {
    const salt = parse(input);
    const prefix = new TextEncoder().encode(salt);
    const message = new Uint8Array(prefix.length + 16);
    message.set(prefix);
    const state = new Int32Array(4);
    // The window, indexed by index modulo its size.
    const digests = new Int32Array(SLOTS * 4);
    const triples = new Int8Array(SLOTS);
    const lastFive = new Int32Array(16).fill(-1);
    const digest = (index: number) => {
      const at = (index % SLOTS) * 4;
      return hex(digests.subarray(at, at + 4));
    };

    const hash = (index: number) => {
      const text = String(index);
      for (let i = 0; i < text.length; i++) message[prefix.length + i] = text.charCodeAt(i);
      md5(message, prefix.length + text.length, state);
      if (part === 2) for (let i = 0; i < STRETCH; i++) rehash(state);
      const { triple, fives } = runs(state);
      const slot = index % SLOTS;
      digests.set(state, slot * 4);
      triples[slot] = triple;
      for (let digit = 0; fives >> digit; digit++) if ((fives >> digit) & 1) lastFive[digit] = index;
    };

    let keys: readonly Key[] = [];
    let hashed = -1;
    const step = (line: string, index: number, found?: Pick<PadView, 'candidate' | 'confirm'>): Step<PadView> => {
      const vars: Record<string, string | number> = { i: index, keys: keys.length };
      if (found?.candidate) vars['c'] = found.candidate.char;
      if (found?.confirm) vars['j'] = found.confirm.index;
      return { line, vars, view: { part, salt, index, hashed, keys, ...found } };
    };

    yield step('start', 0);
    let index = 0;
    for (; ; index++) {
      while (hashed < index + AHEAD) {
        hash(++hashed);
        if (hashed % PROGRESS === 0) yield step('hash', index);
      }
      const triple = triples[index % SLOTS];
      if (triple < 0) continue;
      const candidate = { char: triple.toString(16), digest: digest(index) };
      const j = lastFive[triple];
      if (j <= index) {
        yield step('reject', index, { candidate });
        continue;
      }
      keys = [...keys, { index, char: candidate.char, confirmedBy: j }];
      yield step('key', index, { candidate, confirm: { index: j, digest: digest(j) } });
      if (keys.length === KEYS) break;
    }
    yield step('done', index);
    return index;
  };
}
