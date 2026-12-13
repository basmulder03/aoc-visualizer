import { Part, Solver, Step } from '../../puzzle';

export const ROWS: Record<Part, number> = { 1: 40, 2: 400000 };
export const MAX_WIDTH = 500;
/** The rows made one step at a time. */
const SINGLE = 40;
/** At most this many steps for all the rows after those. */
const JUMPS = 200;
/** The latest rows kept for the picture. The solving itself needs only the last one. */
export const KEPT = 16;

export interface TrapView {
  width: number;
  rows: number;
  /** The rows made so far. */
  made: number;
  safe: number;
  /** The latest rows, oldest first, bit i of the words (32 to a word) set if tile i is a trap. */
  latest: readonly Uint32Array[];
}

export function parse(input: string): string {
  const row = input.trim();
  if (!row) throw new Error('There is no first row');
  if (row.length > MAX_WIDTH) throw new Error(`The row has ${row.length} tiles, at most ${MAX_WIDTH} are allowed`);
  if (!/^[.^]+$/.test(row)) throw new Error('Only the tiles . and ^ are allowed, on one line');
  return row;
}

function ones(word: number): number {
  word -= (word >>> 1) & 0x55555555;
  word = (word & 0x33333333) + ((word >>> 2) & 0x33333333);
  return Math.imul((word + (word >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

/**
 * The safe tiles in `rows` rows. A tile is a trap if exactly one of the tiles diagonally above it is,
 * so a whole row is the row above shifted one way, xor the same shifted the other way.
 */
export function safeTiles(rows: number): Solver<TrapView> {
  return function* (input) {
    const first = parse(input);
    const width = first.length;
    const words = Math.ceil(width / 32);
    let row = new Uint32Array(words);
    for (let i = 0; i < width; i++) if (first[i] === '^') row[i >>> 5] |= 1 << i;
    /** The bits of the last word that are inside the row. */
    const mask = 0xffffffff >>> (words * 32 - width);

    const safeIn = (r: Uint32Array) => r.reduce((safe, word) => safe - ones(word), width);
    function below(above: Uint32Array) {
      const next = new Uint32Array(words);
      for (let w = 0; w < words; w++) {
        const left = (above[w] << 1) | (above[w - 1] >>> 31);
        const right = (above[w] >>> 1) | (above[w + 1] << 31);
        next[w] = left ^ right;
      }
      next[words - 1] &= mask;
      return next;
    }

    let made = 1;
    let safe = 0;
    const latest = [row];
    const show = (line: string): Step<TrapView> => ({
      line,
      vars: { rows, made, safe },
      view: { width, rows, made, safe, latest: [...latest] },
    });
    const add = () => {
      row = below(row);
      made++;
      latest.push(row);
      if (latest.length > KEPT) latest.shift();
    };

    yield show('start');
    safe = safeIn(row);
    yield show('first');
    while (made < Math.min(rows, SINGLE)) {
      add();
      yield show('next');
      safe += safeIn(row);
      yield show('count');
    }
    const jump = Math.ceil((rows - made) / JUMPS);
    while (made < rows) {
      for (let left = Math.min(jump, rows - made); left > 0; left--) {
        add();
        safe += safeIn(row);
      }
      yield show('count');
    }
    yield show('done');
    return safe;
  };
}

export const traps = (part: Part) => safeTiles(ROWS[part]);
