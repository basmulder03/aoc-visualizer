import { md5FirstWord } from '../../../shared/algorithms/md5';
import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, Generated, InputGenerator, Part } from '../../puzzle';

const MAX_ANSWER = 1_000_000;
const KEY_LENGTH = 8;

const fields: readonly Field[] = [
  { name: 'answer', label: 'Answer', min: 1, max: MAX_ANSWER, default: 123_456 },
];

/** Leading zeros wanted, and the most hashes to spend looking for a key. */
const limits: Record<Part, { zeros: number; bound: number }> = {
  1: { zeros: 5, bound: 20_000_000 },
  2: { zeros: 6, bound: 60_000_000 },
};

/**
 * A key for which `n` is the first number to give a digest with `zeros` leading zeros, at most 6.
 * MD5 cannot be run backwards, so random keys are tried until one hits at `n`, and is then kept if
 * no smaller number hits too.
 */
export function search(n: number, zeros: number, bound: number, seed: number): Generated {
  const random = seededRandom(seed);
  // The key and a number in ASCII digits, padded into one MD5 block. Words are little-endian.
  const words = new Int32Array(16);
  const bytes = new Uint8Array(words.buffer);
  // The digest's first hex digits are the lowest byte of its first word, high half first.
  let mask = 0;
  for (let i = 0; i < zeros; i++) mask |= 15 << (8 * (i >> 1) + (i % 2 ? 0 : 4));
  let length = 0;
  let hashes = 0;

  function write(number: number): void {
    const digits = String(number);
    bytes.fill(0, KEY_LENGTH, 56);
    for (let i = 0; i < digits.length; i++) bytes[KEY_LENGTH + i] = digits.charCodeAt(i);
    length = KEY_LENGTH + digits.length;
    bytes[length] = 0x80;
    words[14] = length * 8;
  }

  function hit(): boolean {
    hashes++;
    return (md5FirstWord(words) & mask) === 0;
  }

  /** Whether a number below `n` hits, or the hashes run out before that is known. */
  function earlier(): boolean {
    for (let m = 1; m < n; m++) {
      write(m);
      if (hashes >= bound || hit()) return true;
    }
    return false;
  }

  while (hashes < bound) {
    for (let i = 0; i < KEY_LENGTH; i++) bytes[i] = 97 + random(26); // "a" to "z"
    write(n);
    if (hit() && !earlier()) {
      return { input: String.fromCharCode(...bytes.subarray(0, KEY_LENGTH)) };
    }
  }
  const error = `No key found within ${bound.toLocaleString('en-US')} hashes. Try another seed.`;
  return { error, kind: 'not-found' };
}

export const generator: InputGenerator = {
  fields: () => fields,
  generate(part, { answer }, seed) {
    if (Number.isInteger(answer) && answer <= 0) {
      return { error: 'Not possible: the search starts at 1.', kind: 'impossible' };
    }
    if (!Number.isInteger(answer) || answer > MAX_ANSWER) {
      const error = `Answer must be a whole number from 1 to ${MAX_ANSWER}.`;
      return { error, kind: 'unsupported' };
    }
    const { zeros, bound } = limits[part];
    return search(answer, zeros, bound, seed);
  },
};
