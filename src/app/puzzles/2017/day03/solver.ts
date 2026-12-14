import { Part, Solver, Step } from '../../puzzle';

/** The largest number accepted: it keeps every number on screen to eight digits. */
export const MAX_N = 9_999_999;

export interface SpiralView {
  part: Part;
  n: number;
  done: boolean;
  /** Part 1: the ring, then the steps back from its last square, then those along one side. */
  r?: number;
  back?: number;
  k?: number;
  distance?: number;
  /** Part 2: the values written so far, in spiral order. */
  values?: readonly number[];
  /** The square being summed (right and up of the centre), its sum so far and the squares added. */
  at?: readonly [number, number];
  sum?: number;
  added?: readonly (readonly [number, number])[];
}

export function parse(input: string): number {
  const word = input.trim();
  const n = Number(word);
  if (!/^\d+$/.test(word) || n < 1 || n > MAX_N)
    throw new Error(`The input must be one whole number from 1 to ${MAX_N}`);
  return n;
}

/** Ring r holds the squares r away from the centre and ends in a corner, at (2r + 1) squared. */
function* distance(n: number): Generator<Step<SpiralView>, number, void> {
  let r = 0;
  let now: Partial<SpiralView> = {};
  const step = (line: string): Step<SpiralView> => {
    const { back, k, distance: d } = now;
    const vars: Step['vars'] = { n, r };
    if (back !== undefined) vars['k'] = k ?? back;
    if (d !== undefined) vars['d'] = d;
    return { line, vars, view: { part: 1, n, r, ...now, done: line === 'done' } };
  };

  yield step('start');
  while (true) {
    yield step('ring');
    if ((2 * r + 1) ** 2 >= n) break;
    r++;
    yield step('grow');
  }
  if (r === 0) {
    now = { distance: 0 };
    yield step('centre');
    return 0;
  }
  const back = (2 * r + 1) ** 2 - n;
  now = { back };
  yield step('back');
  // Each side is 2r long, with a corner at 0 and its middle r along.
  const k = back % (2 * r);
  now = { back, k };
  yield step('side');
  const d = r + Math.abs(k - r);
  now = { back, k, distance: d };
  yield step('dist');
  yield step('done');
  return d;
}

/** Fills the spiral square by square until a sum of neighbours is larger than n. */
function* firstLarger(n: number): Generator<Step<SpiralView>, number, void> {
  const grid = new Map([['0,0', 1]]);
  let values = [1];
  let [x, y, dx, dy, side, walked, turns] = [0, 0, 1, 0, 1, 0, 0];
  let v = 1;
  let added: (readonly [number, number])[] = [];
  const step = (line: string): Step<SpiralView> => ({
    line,
    vars: { n, square: values.length + (line === 'move' || line === 'add' ? 1 : 0), v },
    view: { part: 2, n, values, at: [x, y], sum: v, added, done: line === 'done' },
  });

  yield step('start');
  while (true) {
    yield step('check');
    if (v > n) break;
    x += dx;
    y += dy;
    v = 0;
    added = [];
    yield step('move');
    for (let j = y + 1; j >= y - 1; j--) {
      for (let i = x - 1; i <= x + 1; i++) {
        const t = grid.get(`${i},${j}`);
        if (t === undefined) continue;
        v += t;
        added = [...added, [i, j]];
        yield step('add');
      }
    }
    grid.set(`${x},${y}`, v);
    values = [...values, v];
    yield step('write');
    // Turn left after each side; the sides grow by one after every second turn.
    if (++walked === side) {
      walked = 0;
      [dx, dy] = [-dy, dx];
      if (++turns % 2 === 0) side++;
    }
  }
  yield step('done');
  return v;
}

/** Part 1: steps from square n to the centre. Part 2: the first sum larger than n. */
export function spiral(part: Part): Solver<SpiralView> {
  return function* (input) {
    const n = parse(input);
    return yield* part === 1 ? distance(n) : firstLarger(n);
  };
}
