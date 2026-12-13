import { Part, Solver, Step } from '../../puzzle';

/** The largest circle worked out one by one, enough to see the pattern start again. */
export const SMALL = 27;
export const MAX_ELVES = 1e15;

export interface CircleView {
  part: Part;
  n: number;
  /** The winning seat of every circle worked out so far, from a circle of 1. */
  winners: readonly number[];
  /** The power of 2 (part 1) or 3 (part 2) reached so far, once looked for. */
  p?: number;
  answer?: number;
}

export function parse(input: string): number {
  const text = input.trim();
  if (!/^\d+$/.test(text)) throw new Error('The input is one number, how many elves there are');
  const n = Number(text);
  if (n < 1 || n > MAX_ELVES) throw new Error('There must be 1 to 10^15 elves');
  return n;
}

/**
 * The first take in a circle of m leaves a circle of m − 1, so its winner follows from the one before:
 * count from the elf who starts next, and step over the seat that was emptied. The small circles show
 * where the winners start again, at powers of 2 or 3, which gives the winner of the real circle at once.
 */
export function circle(part: Part): Solver<CircleView> {
  return function* (input) {
    const n = parse(input);
    const winners = [1];
    let m = 1;
    let w = 1;
    let p: number | undefined;
    let answer: number | undefined;
    const show = (line: string): Step<CircleView> => ({
      line,
      vars: p === undefined ? { n, m, w } : { n, p, r: n - p },
      view: { part, n, winners: [...winners], p, answer },
    });
    /** The winner of this circle is known once no further line changes it. */
    const settle = (more: boolean) => {
      if (!more) winners.push(w);
    };

    yield show('start');
    for (m = 2; m <= Math.min(n, SMALL); m++) {
      // In part 1 the emptied seat is always just before the next starter, in part 2 it is across.
      w += part === 1 ? 2 : 1;
      const skip = part === 2 && w >= 1 + Math.floor(m / 2);
      settle(skip || w > m);
      yield show('shift');
      if (skip) {
        w++;
        settle(w > m);
        yield show('skip');
      }
      if (w > m) {
        w -= m;
        settle(false);
        yield show('wrap');
      }
    }

    const base = part === 1 ? 2 : 3;
    p = 1;
    while (part === 1 ? p * base <= n : p * base < n) {
      p *= base;
      yield show('power');
    }
    const r = n - p;
    let line = 'done';
    if (part === 1) answer = 2 * r + 1;
    else if (n === 1) [line, answer] = ['one', 1];
    else if (r <= p) [line, answer] = ['low', r];
    else [line, answer] = ['high', 2 * r - p];
    yield show(line);
    return answer;
  };
}
