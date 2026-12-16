import { Part, Solver, Step } from '../../puzzle';

/** A limit on pasted input, well above a real one, so that a run stays short. */
export const MAX_STEPS = 20_000;
/** The size of the map, narrow enough for a phone. */
export const WIDTH = 29;
export const HEIGHT = 17;
/** Characters across for one column of hexes, so that the map keeps its proportions. */
const ACROSS = 4;

/**
 * Axial coordinates of hexes with flat tops: `q` counts columns eastwards and `r` southwards
 * within a column. The third cube coordinate is -q - r.
 */
const OFFSETS = new Map<string, readonly [number, number]>([
  ['n', [0, -1]],
  ['ne', [1, -1]],
  ['se', [1, 0]],
  ['s', [0, 1]],
  ['sw', [-1, 1]],
  ['nw', [-1, 0]],
]);

/** A column and a row of the map. */
export type Spot = readonly [number, number];

export interface HexView {
  part: Part;
  /** The hexes walked over so far, one string per row of the map. */
  map: readonly string[];
  start: Spot;
  at: Spot;
  /** Part 2: the first of the furthest hexes so far. */
  far?: Spot;
  /** Steps taken, of `count`, and the last one. */
  number: number;
  count: number;
  token: string;
  distance: number;
  furthest: number;
  /** Whether neighbouring hexes may share a character. */
  shrunk: boolean;
  /** Where the last step is in the input, -1 before the first and at the end. */
  index: number;
}

/** The fewest steps from the start to hex (q, r). */
export const hexDistance = (q: number, r: number) =>
  (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;

/** Steps with commas between. */
export function parse(input: string) {
  if (!input.trim()) throw new Error('There are no steps');
  const items = input.split(',');
  if (items.length > MAX_STEPS) throw new Error(`More than ${MAX_STEPS} steps`);
  let next = 0;
  return items.map((item, i) => {
    const token = item.trim();
    const offset = OFFSETS.get(token);
    if (!offset) {
      const found = token ? `"${token.slice(0, 20)}"` : 'empty';
      throw new Error(`Step ${i + 1} is ${found}, not one of ${[...OFFSETS.keys()].join(', ')}`);
    }
    const index = next + item.indexOf(token);
    next += item.length + 1;
    return { token, offset, index };
  });
}

/** Where on the map each hex goes, scaled and centred so that the whole walk fits. */
function fit(moves: ReturnType<typeof parse>) {
  // In half rows, a hex is 2r + q down from the start.
  let q = 0;
  let r = 0;
  let [left, right, top, bottom] = [0, 0, 0, 0];
  for (const { offset } of moves) {
    q += offset[0];
    r += offset[1];
    left = Math.min(left, q);
    right = Math.max(right, q);
    top = Math.min(top, 2 * r + q);
    bottom = Math.max(bottom, 2 * r + q);
  }
  const width = (right - left) * ACROSS;
  const height = bottom - top;
  const scale = Math.min(1, (WIDTH - 1) / width, (HEIGHT - 1) / height);
  const x = Math.floor((WIDTH - 1 - Math.round(width * scale)) / 2);
  const y = Math.floor((HEIGHT - 1 - Math.round(height * scale)) / 2);
  const spot = (q: number, r: number): Spot => [
    x + Math.round((q - left) * ACROSS * scale),
    y + Math.round((2 * r + q - top) * scale),
  ];
  return { spot, shrunk: scale < 1 };
}

/** Follows the steps and returns the distance at the end, or in part 2 the largest on the way. */
export function walk(part: Part): Solver<HexView> {
  return function* (input) {
    const moves = parse(input);
    const { spot, shrunk } = fit(moves);
    const start = spot(0, 0);
    let map: readonly string[] = Array<string>(HEIGHT).fill(' '.repeat(WIDTH));
    let q = 0;
    let r = 0;
    let furthest = 0;
    let far = start;
    let number = 0;

    /** Puts a dot on the map. Steps share the map until it changes. */
    const mark = ([x, y]: Spot) => {
      if (map[y][x] === '.') return;
      map = map.with(y, `${map[y].slice(0, x)}.${map[y].slice(x + 1)}`);
    };
    const step = (line: string): Step<HexView> => {
      const last = moves[number - 1];
      const distance = hexDistance(q, r);
      const vars: Step['vars'] = { q, r, distance };
      if (part === 2) vars['furthest'] = furthest;
      const view: HexView = {
        part,
        map,
        start,
        at: spot(q, r),
        far: part === 2 ? far : undefined,
        number,
        count: moves.length,
        token: last?.token ?? '',
        distance,
        furthest,
        shrunk,
        index: line === 'done' ? -1 : (last?.index ?? -1),
      };
      return { line, vars, view };
    };

    mark(start);
    yield step('start');
    for (const { offset } of moves) {
      q += offset[0];
      r += offset[1];
      number++;
      mark(spot(q, r));
      yield step('move');
      if (part === 2 && hexDistance(q, r) > furthest) {
        furthest = hexDistance(q, r);
        far = spot(q, r);
        yield step('further');
      }
    }
    yield step('done');
    return part === 1 ? hexDistance(q, r) : furthest;
  };
}
