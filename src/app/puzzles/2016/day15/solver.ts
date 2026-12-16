import { Part, Solver, Step } from '../../puzzle';

export const MAX_DISCS = 20;
/** With MAX_DISCS this bounds the run: a disc is waited for at most as many times as it has positions. */
export const MAX_SIZE = 1000;
/** The disc that part 2 adds below the others. */
export const EXTRA: Disc = { size: 11, position: 0 };

export interface Disc {
  size: number;
  /** Where it is at time 0. */
  position: number;
}

export interface DiscsView {
  discs: readonly Disc[];
  /** The time to press the button that is being considered. */
  time: number;
  /** How far the time moves: the lcm of the sizes of the discs lined up so far. */
  step: number;
  /** How many discs are lined up. The next one, if any, is being waited for. */
  aligned: number;
  /** How many times the time has moved for the disc last worked on. */
  tries: number;
  /** The disc (from 0) this step works on, absent at the start and end. */
  disc?: number;
}

const LINE = /^Disc #(\d+) has (\d+) positions; at time=0, it is at position (\d+)\.$/;

export function parse(input: string): Disc[] {
  const lines = input.trim().split('\n');
  if (!lines[0]) throw new Error('There are no discs');
  if (lines.length > MAX_DISCS) throw new Error(`There are ${lines.length} discs, at most ${MAX_DISCS} are allowed`);
  return lines.map((line, i) => {
    const match = LINE.exec(line.trim());
    if (!match) throw new Error(`Line ${i + 1} does not describe a disc`);
    const [number, size, position] = match.slice(1).map(Number);
    if (number !== i + 1) throw new Error(`Line ${i + 1} should be about disc #${i + 1}`);
    if (size < 1 || size > MAX_SIZE) throw new Error(`Disc #${number} must have 1 to ${MAX_SIZE} positions`);
    if (position >= size) throw new Error(`Disc #${number} starts outside its ${size} positions`);
    return { size, position };
  });
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Where disc `i` (from 0) is when a capsule released at `time` reaches it: it passes at 0. */
export const arrival = ({ size, position }: Disc, i: number, time: number) => (position + time + i + 1) % size;

/**
 * A sieve: line up one disc at a time, moving the time only in steps that keep the earlier discs lined up,
 * the lcm of their sizes. The answer is the first time that lines up all of them.
 */
export function capsule(part: Part): Solver<DiscsView> {
  return function* (input) {
    const discs = parse(input);
    if (part === 2) discs.push(EXTRA);
    let time = 0;
    let step = 1;
    let aligned = 0;
    let tries = 0;
    let current: number | undefined;
    const show = (line: string, weight = 1): Step<DiscsView> => ({
      line,
      weight,
      vars: { t: time, step, disc: Math.min(aligned + 1, discs.length) },
      view: { discs, time, step, aligned, tries, disc: current },
    });

    yield show('start');
    for (const [i, disc] of discs.entries()) {
      current = i;
      // After this many moves the disc is back where it started, so it never gets to 0.
      const limit = disc.size / gcd(step, disc.size);
      // The time stays below the new lcm; this leaves room to add a position and a disc number exactly.
      const next = step * limit;
      if (next > Number.MAX_SAFE_INTEGER - 2 * MAX_SIZE) throw new Error('The times grow past 2^53, too large to be exact');
      for (tries = 0; arrival(disc, i, time) !== 0; ) {
        time += step;
        if (++tries === limit) throw new Error(`No time lines up disc #${i + 1} with the discs above it`);
        yield show('wait');
      }
      step = next;
      aligned++;
      yield show('align', 3);
    }
    current = undefined;
    yield show('done');
    return time;
  };
}
