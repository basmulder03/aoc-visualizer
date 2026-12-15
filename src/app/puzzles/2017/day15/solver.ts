import { Part, Solver, Step } from '../../puzzle';

/** The factors and the modulus, as the puzzle gives them to everybody. */
export const FACTOR_A = 16807;
export const FACTOR_B = 48271;
export const MODULUS = 2147483647;
/** The pairs to judge in each part. */
export const PAIRS = { 1: 40_000_000, 2: 5_000_000 } as const;
/** Only values divisible by these count in part 2. */
const PICKY = { a: 4, b: 8 };
/** Pairs shown in full, step by step. */
const SHOWN = 4;
/** After those, about this many steps in all, each judging a batch of pairs. */
const BATCHES = 200;

export interface DuelView {
  part: Part;
  /** The pairs to judge, and how many have been. */
  pairs: number;
  judged: number;
  a: number;
  b: number;
  /** Whether the current pair has been compared (it has not while its values are made). */
  compared: boolean;
  matches: number;
  /** Values part 2 passed over for the current pair, a step at a time. Empty when judging in batches. */
  passedA: readonly number[];
  passedB: readonly number[];
  /** All the values passed over so far. */
  skippedA: number;
  skippedB: number;
}

/** The start number is the last integer on each of the two lines. */
export function parse(input: string): [number, number] {
  const lines = input.split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length !== 2) {
    throw new Error(`The input should have two lines, one for each generator, but has ${lines.length}`);
  }
  const [a, b] = lines.map((line, i) => {
    const digits = /(\d+)\D*$/.exec(line);
    if (!digits) throw new Error(`Line ${i + 1} has no start number`);
    const start = Number(digits[1]);
    if (start < 1 || start >= MODULUS) {
      throw new Error(`The start number on line ${i + 1} should be from 1 to ${MODULUS - 1}`);
    }
    return start;
  });
  return [a, b];
}

interface State {
  a: number;
  b: number;
  matches: number;
  skippedA: number;
  skippedB: number;
}

/** Judges `count` pairs without showing any: a plain function, as the loop is hot. */
function advance(s: State, part: Part, count: number): void {
  let { a, b, matches, skippedA, skippedB } = s;
  for (let i = 0; i < count; i++) {
    a = (a * FACTOR_A) % MODULUS;
    b = (b * FACTOR_B) % MODULUS;
    if (part === 2) {
      while (a % PICKY.a !== 0) {
        a = (a * FACTOR_A) % MODULUS;
        skippedA++;
      }
      while (b % PICKY.b !== 0) {
        b = (b * FACTOR_B) % MODULUS;
        skippedB++;
      }
    }
    if (((a ^ b) & 0xffff) === 0) matches++;
  }
  Object.assign(s, { a, b, matches, skippedA, skippedB });
}

/**
 * Two generators each multiply their last value by a factor, modulo a prime. A pair matches when the
 * lowest 16 bits agree. Part 2 makes the generators wait for a value divisible by 4 and by 8.
 * `pairs` is the number to judge, which tests lower.
 */
export function duel(part: Part, pairs: number = PAIRS[part]): Solver<DuelView> {
  return function* (input) {
    const [startA, startB] = parse(input);
    const s: State = { a: startA, b: startB, matches: 0, skippedA: 0, skippedB: 0 };
    const interval = Math.max(1, Math.ceil(pairs / BATCHES));
    let judged = 0;
    let compared = false;
    let passedA: number[] = [];
    let passedB: number[] = [];

    const step = (line: string): Step<DuelView> => ({
      line,
      vars: { a: s.a, b: s.b, hits: s.matches, pairs: judged },
      view: {
        part, pairs, judged, a: s.a, b: s.b, compared, matches: s.matches,
        passedA: [...passedA], passedB: [...passedB], skippedA: s.skippedA, skippedB: s.skippedB,
      },
    });

    yield step('start');
    while (judged < pairs) {
      compared = false;
      passedA = [];
      passedB = [];
      if (judged < SHOWN) {
        s.a = (s.a * FACTOR_A) % MODULUS;
        yield step('genA');
        if (part === 2) {
          while (s.a % PICKY.a !== 0) {
            passedA.push(s.a);
            s.a = (s.a * FACTOR_A) % MODULUS;
            s.skippedA++;
            yield step('skipA');
          }
        }
        s.b = (s.b * FACTOR_B) % MODULUS;
        yield step('genB');
        if (part === 2) {
          while (s.b % PICKY.b !== 0) {
            passedB.push(s.b);
            s.b = (s.b * FACTOR_B) % MODULUS;
            s.skippedB++;
            yield step('skipB');
          }
        }
        if (((s.a ^ s.b) & 0xffff) === 0) s.matches++;
        judged++;
      } else {
        const to = Math.min(pairs, (Math.floor(judged / interval) + 1) * interval);
        advance(s, part, to - judged);
        judged = to;
      }
      compared = true;
      yield step('compare');
    }
    yield step('done');
    return s.matches;
  };
}
