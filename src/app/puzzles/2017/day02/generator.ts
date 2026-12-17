import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, InputGenerator, Part } from '../../puzzle';
import { MAX_NUMBERS, MAX_VALUE } from './solver';

const MAX_ROWS = 100;
const MAX_COLUMNS = 50;
const common: readonly Field[] = [
  { name: 'rows', label: 'Rows', min: 1, max: MAX_ROWS, default: 16 },
  { name: 'columns', label: 'Columns', min: 2, max: MAX_COLUMNS, default: 16 },
];
const answer = (name: string, max: number, value: number): Field => ({ name, label: 'Answer', min: 0, max, default: value });
const fields = (part: Part): readonly Field[] => [
  answer('checksum', MAX_ROWS * MAX_VALUE, part === 1 ? 40_000 : 100),
  ...common,
];

type Random = (bound: number) => number;

/**
 * Splits `total` into `n` parts from `lo` to `hi` (the caller makes sure that fits): equal shares,
 * then random moves between pairs, small ones, so the parts look alike but not the same.
 */
function split(total: number, n: number, lo: number, hi: number, random: Random): number[] {
  const parts = Array.from({ length: n }, (_, i) => lo + Math.floor((total - n * lo) / n) + (i < (total - n * lo) % n ? 1 : 0));
  const spread = Math.floor(parts[0] / 2) + 1;
  for (let k = 0; k < 2 * n && n > 1; k++) {
    const i = random(n);
    const j = (i + 1 + random(n - 1)) % n;
    const delta = random(Math.min(parts[i] - lo, hi - parts[j], spread) + 1);
    parts[i] -= delta;
    parts[j] += delta;
  }
  return parts;
}

function shuffle(row: number[], random: Random): number[] {
  for (let i = row.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [row[i], row[j]] = [row[j], row[i]];
  }
  return row;
}

/** Part 1: the row's smallest number, its largest (`range` more) and others in between. */
function spanRow(range: number, columns: number, random: Random): number[] {
  const low = 1 + random(Math.min(MAX_VALUE - range, 9999));
  const row = [low, low + range];
  while (row.length < columns) row.push(low + random(range + 1));
  return shuffle(row, random);
}

/** Whether `value` neither divides nor is divided by any of `row`, and is not equal to one. */
const apart = (value: number, row: number[]) => row.every((x) => value % x !== 0 && x % value !== 0);

/**
 * The largest quotient a row can have. With 3 or more columns the smaller number of the pair is at least 2,
 * as 1 divides every other number and that would be a second pair; with 2 it can be 1.
 */
const maxQuotient = (columns: number) => (columns === 2 ? MAX_VALUE : Math.floor(MAX_VALUE / 2));

/**
 * Part 2: the pair a and a * quotient, then other numbers of 4 digits that have no even division with
 * anything in the row, found by trying (the checker is `apart`). Undefined if that fails every time.
 */
function quotientRow(quotient: number, columns: number, random: Random): number[] | undefined {
  const least = columns === 2 ? 1 : 2;
  const most = Math.min(Math.floor(MAX_VALUE / quotient), 999);
  for (let attempt = 0; attempt < 20; attempt++) {
    const a = least + random(Math.max(most, least) - least + 1);
    const row = [a, a * quotient];
    for (let tries = 0; row.length < columns && tries < 200; tries++) {
      const value = 1000 + random(9000);
      if (apart(value, row)) row.push(value);
    }
    if (row.length === columns) return shuffle(row, random);
  }
  return undefined;
}

export const generator: InputGenerator = {
  fields,
  generate(part: Part, values, seed) {
    for (const { name, label, min, max } of fields(part)) {
      const value = values[name];
      if (!Number.isInteger(value) || value < min || value > max) {
        return { error: `${label} must be a whole number from ${min} to ${max}.`, kind: 'unsupported' };
      }
    }
    const { checksum: wanted, rows, columns } = values;
    if (rows * columns > MAX_NUMBERS) {
      return { error: `The input can have at most ${MAX_NUMBERS} numbers: use fewer rows or columns.`, kind: 'unsupported' };
    }
    const impossible = (error: string) => ({ error, kind: 'impossible' }) as const;
    const random = seededRandom(seed);
    let table: number[][] = [];
    if (part === 1) {
      // Each row's largest minus smallest is from 0 (all equal) to MAX_VALUE - 1: every answer up to that is possible.
      if (wanted > rows * (MAX_VALUE - 1)) {
        return impossible(`With ${rows} rows the answer is at most ${rows * (MAX_VALUE - 1)}.`);
      }
      table = split(wanted, rows, 0, MAX_VALUE - 1, random).map((range) => spanRow(range, columns, random));
    } else {
      // Each row gives a quotient of at least 1 (two equal numbers), and at most maxQuotient.
      const most = maxQuotient(columns);
      if (wanted < rows) return impossible(`Every row adds at least 1: with ${rows} rows the answer is at least ${rows}.`);
      if (wanted > rows * most) {
        return impossible(`With ${rows} rows of ${columns} columns the answer is at most ${rows * most}.`);
      }
      const quotients = split(wanted, rows, wanted >= 2 * rows ? 2 : 1, most, random);
      for (const quotient of quotients) {
        const row = quotientRow(quotient, columns, random);
        if (!row) {
          const error = 'No input found for this answer with this many columns; try fewer columns or a smaller answer.';
          return { error, kind: 'not-found' };
        }
        table.push(row);
      }
    }
    return { input: table.map((row) => row.join('\t')).join('\n') };
  },
};
