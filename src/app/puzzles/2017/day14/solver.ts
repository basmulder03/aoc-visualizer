import { knotHash } from '../../../shared/algorithms/knot-hash';
import { Part, Solver, Step } from '../../puzzle';

/** The rows and columns of the disk, as the puzzle gives them to everybody. */
export const SIDE = 128;
/** A limit on the pasted key, well above a real one. */
export const MAX_KEY = 64;

export interface DiskView {
  part: Part;
  key: string;
  /** The rows hashed so far are the first `hashed`, each a string of 0 and 1. The list only grows. */
  rows: readonly string[];
  hashed: number;
  /** Squares (`y * SIDE + x`) in the order the fill took them; the first `seen` count. Only grows. */
  order: readonly number[];
  seen: number;
  /** Where each region begins in `order`; the first `regions` count. Only grows. */
  starts: readonly number[];
  regions: number;
}

/** The key is the one line of the input. */
export function parse(input: string): string {
  const key = input.trim();
  if (!key) throw new Error('There is no key');
  if (key.length > MAX_KEY) throw new Error(`The key is over ${MAX_KEY} characters`);
  if (/[^ -~]/.test(key)) throw new Error('The key must be one line of plain ASCII');
  return key;
}

/**
 * Row i of the disk is the bits of the knot hash of "key-i", a 1 for a used square. Part 1 counts
 * the used squares. Part 2 counts the regions joined side by side, with a flood fill on a stack.
 */
export function disk(part: Part): Solver<DiskView> {
  return function* (input) {
    const key = parse(input);
    const rows: string[] = [];
    const order: number[] = [];
    const starts: number[] = [];
    const stack: number[] = [];
    let used = 0;

    const step = (line: string, vars: Step['vars']): Step<DiskView> => ({
      line,
      vars,
      view: {
        part,
        key,
        rows,
        hashed: rows.length,
        order,
        seen: order.length,
        starts,
        regions: starts.length,
      },
    });

    yield step('start', {});
    for (let row = 0; row < SIDE; row++) {
      const bits = knotHash(`${key}-${row}`)
        .map((byte) => byte.toString(2).padStart(8, '0'))
        .join('');
      rows.push(bits);
      yield step('hash', part === 1 ? { row, used } : { row });
      if (part === 1) {
        used += bits.replaceAll('0', '').length;
        yield step('count', { row, used });
      }
    }
    if (part === 1) {
      yield step('done', { used });
      return used;
    }

    const grid = rows.join('');
    const seen = new Uint8Array(grid.length);
    const push = (square: number) => {
      if (grid[square] !== '1' || seen[square]) return;
      seen[square] = 1;
      stack.push(square);
    };
    const vars = (square: number) => ({
      x: square % SIDE,
      y: Math.floor(square / SIDE),
      regions: starts.length,
      stack: stack.length,
    });
    for (let s = 0; s < grid.length; s++) {
      if (grid[s] !== '1' || seen[s]) continue;
      starts.push(order.length);
      push(s);
      yield step('region', vars(s));
      while (stack.length) {
        const t = stack.pop()!;
        order.push(t);
        if (t >= SIDE) push(t - SIDE);
        if (t < grid.length - SIDE) push(t + SIDE);
        if (t % SIDE > 0) push(t - 1);
        if (t % SIDE < SIDE - 1) push(t + 1);
        yield step('take', vars(t));
      }
    }
    yield step('done', { regions: starts.length });
    return starts.length;
  };
}
