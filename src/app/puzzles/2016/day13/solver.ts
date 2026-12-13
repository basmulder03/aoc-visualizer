import { Part, Solver, Step } from '../../puzzle';

/** Most open cells searched before giving up: the grid has no far edge. */
export const MAX_CELLS = 500_000;
export const MAX_DIGITS = 100;
export const LIMIT = 50;
const START = 1;
const TARGET = [31n, 39n] as const;

/** The side of the square window of the grid that a step shows. */
export const SIDE = 48;
export const WALL = '#';
export const OPEN = '.';
export const KNOWN = 'o';
export const QUEUED = 'q';
export const PATH = '*';
export const CURRENT = '@';
export const TARGET_MARK = 'T';

export interface MazeView {
  /** `SIDE * SIDE` marks, row by row, from the cell (left, top). */
  cells: string;
  left: number;
  top: number;
}

/** Whether the cell is a wall: x² + 3x + 2xy + y + y² + n has an odd number of 1 bits. */
export function isWall(x: bigint, y: bigint, n: bigint): boolean {
  const bits = (x * x + 3n * x + 2n * x * y + y + y * y + n).toString(2);
  let odd = false;
  for (let i = 0; i < bits.length; i++) if (bits[i] === '1') odd = !odd;
  return odd;
}

/** The number on the first line, and optionally the target as `x,y` on a second one. */
export function parse(input: string): { n: bigint; target: readonly [bigint, bigint] } {
  const lines = input.split('\n').map((line) => line.trim()).filter(Boolean);
  const whole = (text: string) => {
    if (text.length > MAX_DIGITS) throw new Error(`A number has more than ${MAX_DIGITS} digits`);
    return BigInt(text);
  };
  if (lines.length < 1 || lines.length > 2 || !/^\d+$/.test(lines[0])) {
    throw new Error('Expected a number, and optionally a target "x,y" on a second line');
  }
  const n = whole(lines[0]);
  if (lines.length === 1) return { n, target: TARGET };
  const match = /^(\d+)\s*,\s*(\d+)$/.exec(lines[1]);
  if (!match) throw new Error('The target must be "x,y", both 0 or more');
  return { n, target: [whole(match[1]), whole(match[2])] };
}

const isCheckpoint = (n: number) => n <= 600 || (n <= 5000 ? n % 50 === 0 : n % 5000 === 0);

/**
 * Breadth-first search from (1, 1). Part 1 stops on reaching the target and answers with the steps
 * taken; part 2 counts the cells within `LIMIT` steps.
 */
export function maze(part: Part, most = MAX_CELLS): Solver<MazeView> {
  return function* (input) {
    const { n, target } = parse(input);
    const [tx, ty] = target;
    if (part === 1) {
      const start = BigInt(START);
      if ((tx !== start || ty !== start) && isWall(tx, ty, n)) {
        throw new Error('The target cannot be reached: it is a wall');
      }
      // Walking there takes at least this many steps, each to another cell.
      const apart = (v: bigint) => (v > start ? v - start : start - v);
      if (apart(tx) + apart(ty) >= BigInt(most)) {
        throw new Error(`The target is too far: the search stops after ${most} cells`);
      }
    }

    const walls = new Map<number, boolean>();
    const key = (x: number, y: number) => x * 2 ** 22 + y;
    const wall = (x: number, y: number) => {
      let known = walls.get(key(x, y));
      if (known === undefined) walls.set(key(x, y), (known = isWall(BigInt(x), BigInt(y), n)));
      return known;
    };
    /** Each known cell and its place in the queue. */
    const known = new Map([[key(START, START), 0]]);
    const xs = [START];
    const ys = [START];
    const from = [0];
    const dist = [0];
    let head = 0;

    const at = (line: string, x: number, y: number, steps: number, path?: ReadonlySet<number>): Step<MazeView> => {
      const origin = (v: number) => (v < SIDE - 4 ? 0 : Math.floor((v - SIDE / 4) / (SIDE / 2)) * (SIDE / 2));
      const left = origin(x);
      const top = origin(y);
      let cells = '';
      for (let row = top; row < top + SIDE; row++) {
        for (let col = left; col < left + SIDE; col++) {
          const place = known.get(key(col, row));
          if (col === x && row === y) cells += CURRENT;
          else if (path?.has(key(col, row))) cells += PATH;
          else if (part === 1 && BigInt(col) === tx && BigInt(row) === ty) cells += TARGET_MARK;
          else if (place !== undefined) cells += place > head ? QUEUED : KNOWN;
          else cells += wall(col, row) ? WALL : OPEN;
        }
      }
      return { line, vars: { x, y, steps, known: known.size }, view: { cells, left, top } };
    };

    yield at('start', START, START, 0);
    for (; head < xs.length; head++) {
      const x = xs[head];
      const y = ys[head];
      const d = dist[head];
      const detail = head < 12;
      if (isCheckpoint(head + 1)) yield at('take', x, y, d);
      if (part === 1 && BigInt(x) === tx && BigInt(y) === ty) {
        const path = new Set<number>();
        const way: number[] = [];
        for (let i = head; i > 0; i = from[i]) way.push(i);
        way.reverse();
        // At most about 300 steps of replay, however long the way is.
        const stride = Math.ceil(way.length / 300);
        for (const [i, place] of way.entries()) {
          path.add(key(xs[place], ys[place]));
          if ((i + 1) % stride === 0) yield at('path', xs[place], ys[place], i + 1, path);
        }
        yield at('done', x, y, d, path);
        return d;
      }
      if (part === 2 && d === LIMIT) {
        if (detail || isCheckpoint(head + 1)) yield at('limit', x, y, d);
        continue;
      }
      for (const [nx, ny] of [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]]) {
        if (nx < 0 || ny < 0) continue;
        if (wall(nx, ny)) {
          if (detail) yield at('wall', x, y, d);
        } else if (known.has(key(nx, ny))) {
          if (detail) yield at('seen', x, y, d);
        } else {
          if (known.size === most) {
            throw new Error(`Gave up after ${most} cells without finishing: the target may be unreachable`);
          }
          known.set(key(nx, ny), xs.length);
          xs.push(nx);
          ys.push(ny);
          from.push(head);
          dist.push(d + 1);
          if (detail) yield at('add', nx, ny, d + 1);
        }
      }
    }
    if (part === 1) throw new Error('The target cannot be reached: walls close the start in');
    yield at('done', START, START, LIMIT);
    return known.size;
  };
}
