import { Part, Solver, Step } from '../../puzzle';

/** Limit on the grid, so that the search and the playback stay a sensible size. */
export const MAX_CELLS = 20_000;

/** A grid of cells, each at index `y * width + x`. */
export interface Grid {
  width: number;
  height: number;
  /** One character per cell, `#` for a wall and `.` otherwise. */
  walls: string;
  /** The numbered cells, by rising number. The first is 0. */
  points: readonly { digit: number; cell: number }[];
}

/** Points are named by their index in `points`, which is the digit when no number is left out. */
export interface DuctView extends Grid {
  part: Part;
  /** Walking distance from point to point, -1 while not known. A change makes a new table. */
  distances: readonly (readonly number[])[];
  /** The longest of those distances once all are known, there from the first step on. */
  longest: number;
  /**
   * The breadth-first search running. `order` holds the cells in the order they were reached and only
   * grows: the first `seen` are visited, and those from `edge` up to `seen` are the frontier.
   */
  search?: { from: number; order: readonly number[]; edge: number; seen: number; depth: number };
  /** The points of the way being looked at, in order, and its length. */
  tour?: { path: readonly number[]; length: number };
  /** The shortest complete tour found so far. */
  best?: { path: readonly number[]; length: number };
  /** The cells walked by the shortest tour, from point 0 on. Set at the end. */
  route?: readonly number[];
}

/** Rows of `#` walls, `.` passages and the digits of the points, all rows equally long. */
export function parse(input: string): Grid {
  const rows = input.trim().split('\n').map((row) => row.trim());
  const width = rows[0].length;
  if (!width) throw new Error('There is no grid');
  if (width * rows.length > MAX_CELLS) throw new Error(`The grid has more than ${MAX_CELLS} cells`);
  const points: { digit: number; cell: number }[] = [];
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Row ${y + 1} is not ${width} characters like the first`);
    for (let x = 0; x < width; x++) {
      if (!/[#.0-9]/.test(row[x])) throw new Error(`Row ${y + 1} has "${row[x]}": only # . and digits`);
      if (row[x] === '#' || row[x] === '.') continue;
      const digit = Number(row[x]);
      if (points.some((p) => p.digit === digit)) throw new Error(`Point ${digit} is in the grid twice`);
      points.push({ digit, cell: y * width + x });
    }
  });
  points.sort((a, b) => a.digit - b.digit);
  if (points[0]?.digit !== 0) throw new Error('There is no point 0 to start from');
  return { width, height: rows.length, walls: rows.join('').replace(/\d/g, '.'), points };
}

/** The cells next to `cell`, -1 or past the ends of the grid for those outside it. */
function neighbours(cell: number, width: number): number[] {
  const x = cell % width;
  // Off the top or bottom is past the string's ends; off a side would wrap to another row.
  return [cell - width, x + 1 < width ? cell + 1 : -1, cell + width, x ? cell - 1 : -1];
}

/** The longest walk between two points, found ahead of the searches that are shown. */
function longestDistance({ width, walls, points }: Grid): number {
  let longest = 0;
  for (const { cell: start } of points) {
    const steps = new Int32Array(walls.length).fill(-1);
    steps[start] = 0;
    const order = [start];
    for (const cell of order) {
      for (const next of neighbours(cell, width)) {
        if (walls[next] !== '.' || steps[next] >= 0) continue;
        steps[next] = steps[cell] + 1;
        order.push(next);
      }
    }
    longest = Math.max(longest, ...points.map((p) => steps[p.cell]));
  }
  return longest;
}

/**
 * A breadth-first search from every point gives the distances between them. A dynamic program over the
 * sets of points visited then finds the shortest tour from 0 through all of them, in part 2 back to 0.
 */
export function ducts(part: Part): Solver<DuctView> {
  return function* (input) {
    const grid = parse(input);
    const { width, walls, points } = grid;
    const n = points.length;
    let distances: DuctView['distances'] = points.map((_, i) => points.map((_, j) => (i === j ? 0 : -1) as number));
    const longest = longestDistance(grid);
    let best: DuctView['best'];
    const step = (line: string, vars: Step['vars'], more: Partial<DuctView> = {}): Step<DuctView> => ({
      line,
      vars,
      view: { part, ...grid, distances, longest, best, ...more },
    });
    const pointAt = new Map(points.map((p, i) => [p.cell, i]));
    const name = (i: number) => points[i].digit;
    const names = (path: readonly number[]) => path.map(name).join(' ');

    // On big grids only every `stride`th distance of a search is shown.
    const stride = Math.ceil([...walls].filter((c) => c === '.').length / 1500);
    /** For each search, the cell that each cell was reached from. */
    const parents: Int32Array[] = [];
    yield step('start', { points: n });
    for (let from = 0; from < n; from++) {
      const start = points[from].cell;
      const parent = new Int32Array(walls.length).fill(-1);
      parent[start] = start;
      parents.push(parent);
      const order = [start];
      let edge = 0;
      let depth = 0;
      let left = n - 1;
      const search = () => ({ search: { from, order, edge, seen: order.length, depth } });
      yield step('source', { from: name(from) }, search());
      while (left && edge < order.length) {
        const end = order.length;
        const found: number[] = [];
        depth++;
        for (; edge < end; edge++) {
          const cell = order[edge];
          for (const next of neighbours(cell, width)) {
            if (walls[next] !== '.' || parent[next] >= 0) continue;
            parent[next] = cell;
            order.push(next);
            const point = pointAt.get(next);
            if (point !== undefined) found.push(point);
          }
        }
        if (depth % stride === 0) yield step('spread', { from: name(from), d: depth }, search());
        for (const to of found) {
          left--;
          distances = distances.with(from, distances[from].with(to, depth));
          yield step('found', { from: name(from), to: name(to), d: depth }, search());
        }
      }
      const missing = distances[from].indexOf(-1);
      if (missing >= 0) throw new Error(`Point ${name(missing)} cannot be reached from point ${name(from)}`);
    }

    // A set is a bit mask of points. Only sets with point 0 (bit 0) occur, so they are the odd numbers.
    const all = (1 << n) - 1;
    const length = new Array<number>((all + 1) * n).fill(Infinity);
    const before = new Int8Array((all + 1) * n);
    length[1 * n + 0] = 0;
    const pathTo = (set: number, last: number) => {
      const path = [last];
      while (set > 1) {
        const previous = before[set * n + last];
        set ^= 1 << last;
        path.push((last = previous));
      }
      return path.reverse();
    };
    for (let set = 3; set <= all; set += 2) {
      for (let last = 1; last < n; last++) {
        if (!(set & (1 << last))) continue;
        const rest = set ^ (1 << last);
        const state = set * n + last;
        for (let previous = 0; previous < n; previous++) {
          if (!(rest & (1 << previous))) continue;
          const d = length[rest * n + previous] + distances[previous][last];
          if (d >= length[state]) continue;
          length[state] = d;
          before[state] = previous;
        }
        const path = pathTo(set, last);
        yield step('extend', { visited: names(path), d: length[state] }, { tour: { path, length: length[state] } });
      }
    }

    for (let last = n > 1 ? 1 : 0; last < n; last++) {
      const open = pathTo(all, last);
      const path = part === 2 ? [...open, 0] : open;
      const total = length[all * n + last] + (part === 2 ? distances[last][0] : 0);
      const tour = { path, length: total };
      yield step('close', { last: name(last), total }, { tour });
      if (best && best.length <= total) continue;
      best = tour;
      yield step('better', { shortest: total }, { tour });
    }

    const { path, length: shortest } = best!;
    const route = [points[0].cell];
    for (let leg = 1; leg < path.length; leg++) {
      // The search from the leg's end leads back to it from the leg's start.
      const parent = parents[path[leg]];
      for (let cell = route[route.length - 1]; cell !== points[path[leg]].cell; ) route.push((cell = parent[cell]));
    }
    yield step('done', { tour: names(path), shortest }, { tour: best, route });
    return shortest;
  };
}
