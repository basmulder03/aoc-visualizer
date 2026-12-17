import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, InputGenerator, Part } from '../../puzzle';

const MAX_DIGITS = 5000;
const fields: readonly Field[] = [
  { name: 'sum', label: 'Answer', min: 0, max: 9 * MAX_DIGITS, default: 40 },
  { name: 'digits', label: 'Digits', min: 1, max: MAX_DIGITS, default: 20 },
];

type Random = (bound: number) => number;

/** `count` digits from 1 to 9 in random order that add up to `total` (count <= total <= 9 * count). */
function split(total: number, count: number, random: Random): number[] {
  const values: number[] = [];
  for (let left = total - count, i = 0; i < count; i++) {
    const rest = count - i - 1;
    const low = Math.max(0, left - 8 * rest);
    const extra = low + random(Math.min(8, left) - low + 1);
    values.push(1 + extra);
    left -= extra;
  }
  for (let i = count - 1; i > 0; i--) {
    const j = random(i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

/** A number of matches averaging about an eighth of `room`, but within [low, high]. */
function matches(low: number, high: number, room: number, random: Random): number {
  return Math.min(high, Math.max(low, random((room >> 2) + 1)));
}

/**
 * Part 1 on a ring cut into blocks of equal digits: a block of length L gives L - 1 matches of its digit,
 * and neighbouring blocks differ. Blocks are pairs (one match) or single digits, or two long runs.
 */
function ring(sum: number, n: number, random: Random): string {
  const low = Math.ceil(sum / 9);
  const sparse = Math.min(Math.floor(n / 3), n - 2, sum);
  type Block = { length: number; digit?: number };
  const units: Block[][] = [];
  if (low <= sparse) {
    const count = matches(low, sparse, n, random);
    // Every pair is followed by a single digit, so two pairs never touch.
    for (const digit of split(sum, count, random)) {
      units.push([{ length: 2, digit }, { length: 1 }]);
    }
    while (units.length < n - 2 * count) units.push([{ length: 1 }]);
  } else {
    // Many matches: the sum splits into `rest` matches of one digit and the others of the next one up.
    const count = low;
    const digit = Math.floor(sum / count);
    const rest = sum - digit * count;
    if (rest) units.push([{ length: rest + 1, digit: digit + 1 }]);
    if (count > rest) units.push([{ length: count - rest + 1, digit }]);
    while (units.length < n - count) units.push([{ length: 1 }]);
  }
  for (let i = units.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [units[i], units[j]] = [units[j], units[i]];
  }
  const blocks = units.flat();
  // Single digits avoid the digits next to them; every other block already has its digit.
  const next = (i: number) => blocks[(i + 1) % blocks.length].digit;
  let previous = blocks[blocks.length - 1].digit;
  let text = '';
  blocks.forEach((block, i) => {
    let digit = block.digit;
    if (digit === undefined) {
      do digit = random(10);
      while (digit === previous || digit === next(i));
      block.digit = digit;
    }
    previous = digit;
    text += String(digit).repeat(block.length);
  });
  return text;
}

/** Part 2: a digit and the one half way round are equal or not; every equal pair counts twice. */
function halves(sum: number, n: number, random: Random): string {
  const half = n / 2;
  const total = sum / 2;
  const count = matches(Math.ceil(total / 9), Math.min(half, total), half, random);
  const order = Array.from({ length: half }, (_, i) => i);
  for (let i = half - 1; i > 0; i--) {
    const j = random(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const values = split(total, count, random);
  const digits: number[] = new Array(n);
  order.forEach((at, k) => {
    const first = k < count ? values[k] : random(10);
    digits[at] = first;
    digits[at + half] = k < count ? first : (first + 1 + random(9)) % 10;
  });
  return digits.join('');
}

export const generator: InputGenerator = {
  fields: () => fields,
  generate(part: Part, values, seed) {
    for (const { name, label, min, max } of fields) {
      const value = values[name];
      if (!Number.isInteger(value) || value < min || value > max) {
        const error = `${label} must be a whole number from ${min} to ${max}.`;
        return { error, kind: 'unsupported' };
      }
    }
    const { sum, digits: n } = values;
    const random = seededRandom(seed);
    const impossible = (error: string) => ({ error, kind: 'impossible' }) as const;

    if (sum > 9 * n) return impossible(`${n} digits cannot add up to more than ${9 * n}.`);
    if (part === 2) {
      if (n % 2) return impossible('Part 2 needs an even number of digits.');
      if (sum % 2) return impossible('Every match counts twice in part 2, so the answer must be even.');
      return { input: halves(sum, n, random) };
    }
    if (sum > 9 * (n - 2) && sum % n) {
      return impossible(
        `With ${n} digits, an answer above ${Math.max(0, 9 * (n - 2))} needs every digit equal, so it must be a multiple of ${n}.`,
      );
    }
    if (sum > 9 * (n - 2)) return { input: String(sum / n).repeat(n) };
    return { input: ring(sum, n, random) };
  },
};
