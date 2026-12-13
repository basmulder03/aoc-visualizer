import { Part, Solver, Step } from '../../puzzle';

/** How many addresses there are: 0 to 2^32 − 1. */
export const ADDRESSES = 2 ** 32;
/** The stretches of the address line that the picture tells apart. */
export const CELLS = 32;
export const CELL = ADDRESSES / CELLS;
/** The latest merged blocks handed to the view. */
export const SHOWN = 6;
/** Limit on pasted input, so that the playback stays a sensible size. */
const MAX_CHARACTERS = 100_000;

/** The first and last address, both blocked. */
export type Range = readonly [lo: number, hi: number];

export interface BlocklistView {
  part: Part;
  ranges: number;
  /** The range just read, and its number in sorted order (0 before the first). */
  range?: Range;
  number: number;
  /** The last merged blocks, and how many there are in all. */
  blocks: readonly Range[];
  merged: number;
  /** How many addresses of each cell are known to be blocked. */
  cells: readonly number[];
  answer?: number | null;
}

/** The ranges, blank lines left out. */
export function parse(input: string): Range[] {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const ranges: Range[] = [];
  input.split('\n').forEach((text, i) => {
    const line = text.trim();
    if (!line) return;
    const match = /^(\d+)-(\d+)$/.exec(line);
    if (!match) throw new Error(`Line ${i + 1} is not a range like 5-20`);
    const lo = Number(match[1]);
    const hi = Number(match[2]);
    if (Math.max(lo, hi) >= ADDRESSES) throw new Error(`Line ${i + 1} goes past ${ADDRESSES - 1}`);
    if (lo > hi) throw new Error(`Line ${i + 1} ends before it starts`);
    ranges.push([lo, hi]);
  });
  if (!ranges.length) throw new Error('There are no ranges: give one on each line');
  return ranges;
}

/**
 * Sorted by where they start, the ranges can be merged in one sweep. `a` is the first address above
 * everything read so far: a range starting past it leaves a gap, which no later range can fill. Part 1
 * stops at the first gap (no answer if there is none), part 2 adds up the sizes of them all.
 */
export function blocklist(part: Part): Solver<BlocklistView> {
  return function* (input) {
    const ranges = parse(input).sort((x, y) => x[0] - y[0]);
    const blocks: Range[] = [];
    let merged = 0;
    const cells = Array<number>(CELLS).fill(0);
    let a = 0;
    let n = 0;
    let range: Range | undefined;
    let number = 0;
    let answer: number | null | undefined;
    const show = (line: string): Step<BlocklistView> => {
      const vars: Step['vars'] = range ? { a, lo: range[0], hi: range[1] } : { a };
      if (part === 2) vars['n'] = n;
      const view: BlocklistView = {
        part, ranges: ranges.length, range, number,
        blocks: [...blocks], merged, cells: [...cells], answer,
      };
      return { line, vars, view };
    };

    yield show('start');
    for (range of ranges) {
      const [lo, hi] = range;
      number++;
      yield show('read');
      if (lo > a) {
        if (part === 2) n += lo - a;
        yield show('gap');
        if (part === 1) break;
      }
      // Only what lies above `a` is newly blocked.
      for (let from = Math.max(lo, a); from <= hi; ) {
        const cell = Math.floor(from / CELL);
        const to = Math.min(hi + 1, (cell + 1) * CELL);
        cells[cell] += to - from;
        from = to;
      }
      const last = blocks.at(-1);
      if (last && lo <= a) blocks[blocks.length - 1] = [last[0], Math.max(last[1], hi)];
      else {
        blocks.push([lo, hi]);
        if (blocks.length > SHOWN) blocks.shift();
        merged++;
      }
      a = Math.max(a, hi + 1);
      yield show('raise');
    }

    if (part === 2) {
      n += ADDRESSES - a;
      answer = n;
    } else answer = a < ADDRESSES ? a : null;
    yield show(answer === null ? 'none' : 'done');
    return answer;
  };
}
