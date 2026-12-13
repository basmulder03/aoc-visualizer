import { Part, Solver, Step } from '../../puzzle';

export const LENGTHS: Record<Part, number> = { 1: 272, 2: 35651584 };
export const MAX_INPUT = 1000;

export interface Fold {
  /** The prefix asked for. */
  n: number;
  /** The longest of a, a 0 b, … that is shorter than it, so that n reaches into the mirrored half. */
  h: number;
}

export interface DragonView {
  length: number;
  chunk: number;
  /** The chunk being counted, from 0. */
  index: number;
  checksum: string;
  /** The calls of ones that went on into a shorter prefix, for the current chunk, outermost first. */
  folds: readonly Fold[];
  /** The prefix that lies within the input, once reached. */
  base?: number;
}

export function parse(input: string): string {
  const a = input.trim();
  if (!a) throw new Error('There are no starting digits');
  if (a.length > MAX_INPUT) throw new Error(`There are ${a.length} digits, at most ${MAX_INPUT} are allowed`);
  if (!/^[01]+$/.test(a)) throw new Error('Only the digits 0 and 1 are allowed, on one line');
  return a;
}

/**
 * The checksum of the first `length` (even) characters of the dragon sequence a, a 0 b, … where b is
 * a reversed and inverted, without ever building them. Halving pairs until the length is odd turns
 * each chunk of the largest power of two into one character: 1 if it holds an even number of ones.
 */
export function checksumOf(length: number): Solver<DragonView> {
  return function* (input) {
    const a = parse(input);
    /** onesInA[n]: the ones in the first n characters of a. */
    const onesInA = [0];
    for (const c of a) onesInA.push(onesInA.at(-1)! + Number(c));

    let chunk = 1;
    while (length % (chunk * 2) === 0) chunk *= 2;
    let index = 0;
    let checksum = '';
    let before = 0;
    let folds: Fold[] = [];
    const show = (line: string, n: number, base?: number): Step<DragonView> => ({
      line,
      vars: { chunk, n, before, checksum },
      view: { length, chunk, index, checksum, folds: [...folds], base },
    });

    /** The ones in the first n characters of the sequence. */
    function* ones(n: number): Generator<Step<DragonView>, number, void> {
      if (n <= a.length) {
        yield show('base', n, n);
        return onesInA[n];
      }
      let h = a.length;
      while (2 * h + 1 < n) h = 2 * h + 1;
      folds.push({ n, h });
      yield show('fold', n);
      // h characters, a 0, then the last n − h − 1 of them mirrored and inverted. The ones of the
      // mirrored ones cancel against those of the h, leaving the ones before them.
      return n - h - 1 + (yield* ones(2 * h + 1 - n));
    }

    yield show('start', 0);
    for (; index < length / chunk; index++) {
      folds = [];
      const n = (index + 1) * chunk;
      yield show('call', n);
      const total = yield* ones(n);
      const even = (total - before) % 2 === 0;
      checksum += even ? '1' : '0';
      yield show(even ? 'one' : 'zero', n);
      before = total;
    }
    index--;
    yield show('done', length);
    return checksum;
  };
}

export const dragon = (part: Part) => checksumOf(LENGTHS[part]);
