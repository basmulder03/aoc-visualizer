import { Part, Solver, Step } from '../../puzzle';

/** Limit on pasted input, so that the playback stays a sensible length. */
export const MAX_DIGITS = 100_000;
/** Digits of the ring that a step carries around each of the two positions. */
export const SHOWN = 11;

export interface RingView {
  n: number;
  /** How far ahead of `i` the other digit is. */
  offset: number;
  sum: number;
  /** The position compared, absent before the first and after the last. */
  i?: number;
  /** The digits around `i` and around its partner, those two in the middle. */
  here: string;
  there: string;
  /** Where in the input the digit at `i` is. */
  index: number;
}

/** The digits around `middle`, going round the ring; `|` marks where the list wraps. */
function around(digits: string, middle: number): string {
  const n = digits.length;
  const shown = Math.min(n, SHOWN);
  let text = '';
  for (let k = 0; k < shown; k++) {
    const at = (middle - (shown >> 1) + k + n) % n;
    text += `${k ? (at ? ' ' : '|') : ''}${digits[at]}`;
  }
  return text;
}

/** The sum of the digits equal to their partner: the next one, or the one halfway round. */
export function matching(part: Part): Solver<RingView> {
  return function* (input) {
    const digits = input.trim();
    if (!/^\d+$/.test(digits)) throw new Error('The input must be a string of digits');
    const n = digits.length;
    if (n > MAX_DIGITS) throw new Error(`The input is too long: at most ${MAX_DIGITS} digits`);
    if (part === 2 && n % 2) throw new Error('Part 2 needs an even number of digits');
    const offset = part === 1 ? 1 : n / 2;
    const start = input.indexOf(digits);
    let sum = 0;
    const step = (line: string, i?: number): Step<RingView> => {
      const j = i === undefined ? undefined : (i + offset) % n;
      return {
        line,
        vars: i === undefined ? { n, sum } : { i, j: j!, sum },
        view: {
          n,
          offset,
          sum,
          i,
          here: i === undefined ? '' : around(digits, i),
          there: j === undefined ? '' : around(digits, j),
          index: i === undefined ? -1 : start + i,
        },
      };
    };

    yield step('start');
    for (let i = 0; i < n; i++) {
      yield step('check', i);
      if (digits[i] === digits[(i + offset) % n]) {
        sum += Number(digits[i]);
        yield step('add', i);
      }
    }
    yield step('done');
    return sum;
  };
}
