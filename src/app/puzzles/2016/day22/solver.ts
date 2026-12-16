import { Part, Solver, Step } from '../../puzzle';

/** Limit on the grid, so that the search and the playback stay a sensible size. */
export const MAX_NODES = 5000;
const MAX_CHARACTERS = 500_000;

/** Steps to the four neighbours. Turning a side around is `(side + 2) % 4`. */
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** A grid of storage nodes, each at index `y * width + x`. */
export interface Grid {
  width: number;
  height: number;
  size: number[];
  used: number[];
}

export interface GridView {
  part: Part;
  width: number;
  height: number;
  /** Part 1: the node whose data is being counted, and the nodes with room for it. */
  node?: number;
  room?: number[];
  /** Part 1: the free space of every node, sorted, and the place the binary search looks at. */
  avail?: number[];
  index?: number;
  count?: number;
  /** Part 2: one character per node, `#` for a wall and `.` otherwise. */
  walls?: string;
  empty?: number;
  goal?: number;
  /** Part 2: the walk of the empty node being looked at. */
  walk?: number[];
  /** Part 2: the nodes the goal data has been in, in order, on the way found. */
  trail?: number[];
  steps?: number;
  done: boolean;
  /** True for the step that sets up, before anything is read. */
  start?: boolean;
}

const NODE = /^\/dev\/grid\/node-x(\d+)-y(\d+)\s+(\d{1,9})T\s+(\d{1,9})T\s+(\d{1,9})T\s+\d+%$/;

/** `df` lines, one per node, in any order. The command line, column titles and blank lines are skipped. */
export function parse(input: string): Grid {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const nodes: { line: number; x: number; y: number; size: number; used: number }[] = [];
  input.split('\n').forEach((raw, index) => {
    const line = index + 1;
    const text = raw.trim();
    if (!text || text.startsWith('root@') || text.startsWith('Filesystem')) return;
    const match = NODE.exec(text);
    if (!match) throw new Error(`Line ${line} is not "/dev/grid/node-x0-y0 <size>T <used>T <avail>T <use>%"`);
    const [x, y, size, used, avail] = match.slice(1).map(Number);
    if (used + avail > size) throw new Error(`Line ${line} uses and has free more than its size`);
    if (x >= MAX_NODES || y >= MAX_NODES || nodes.length === MAX_NODES)
      throw new Error(`Line ${line}: the grid has more than ${MAX_NODES} nodes`);
    nodes.push({ line, x, y, size, used });
  });
  if (!nodes.length) throw new Error('There are no nodes: give one on each line');

  const width = 1 + Math.max(...nodes.map((n) => n.x));
  const height = 1 + Math.max(...nodes.map((n) => n.y));
  if (width * height > MAX_NODES) throw new Error(`The grid has more than ${MAX_NODES} nodes`);
  const size = new Array<number>(width * height);
  const used = new Array<number>(width * height);
  for (const n of nodes) {
    const i = n.y * width + n.x;
    if (i in size) throw new Error(`Line ${n.line} gives node x${n.x}-y${n.y} again`);
    size[i] = n.size;
    used[i] = n.used;
  }
  if (nodes.length !== width * height)
    throw new Error(`The grid is not a full rectangle: ${nodes.length} of ${width * height} nodes`);
  return { width, height, size, used };
}

/** Part 1: for each node with data, how many other nodes have that much free, by binary search. */
function* pairs({ width, height, size, used }: Grid): Generator<Step<GridView>, number, void> {
  const free = size.map((s, i) => s - used[i]);
  const avail = free.toSorted((a, b) => a - b);
  const n = avail.length;
  let count = 0;
  let node: number | undefined;
  let room: number[] | undefined;
  let index: number | undefined;
  const at = (line: string, vars: Step['vars'] = {}): Step<GridView> => ({
    line,
    vars: { count, ...vars },
    view: { part: 1, width, height, node, room, avail, index, count, done: line === 'done', start: line === 'start' },
  });

  yield at('sort');
  yield at('start');
  let seen = 0;
  for (let a = 0; a < n; a++) {
    if (!used[a]) continue;
    const detail = seen++ < 5;
    node = a;
    room = undefined;
    index = undefined;
    if (detail) yield at('take', { used: used[a] });
    let low = 0;
    let high = n;
    while (low < high) {
      const mid = (low + high) >> 1;
      index = mid;
      if (detail) yield at('probe', { used: used[a], low, high, mid });
      if (avail[mid] < used[a]) low = mid + 1;
      else high = mid;
    }
    index = low;
    count += n - low;
    // Only small grids mark the nodes with room: finding them is a pass over every node.
    if (n <= 100 || detail) room = free.flatMap((f, b) => (b !== a && f >= used[a] ? [b] : []));
    yield at('count', { used: used[a], i: low });
    if (free[a] >= used[a]) {
      count--;
      yield at('self', { used: used[a] });
    }
  }
  node = room = index = undefined;
  yield at('done');
  return count;
}

/**
 * Which nodes are walls: their data does not fit in the empty node. The search treats all other data
 * alike, so the grid is refused unless that is true of it.
 */
function findWalls({ width, size, used }: Grid): { empty: number; wall: boolean[] } {
  const empties = used.flatMap((u, i) => (u ? [] : [i]));
  if (empties.length !== 1) throw new Error(`Part 2 needs exactly one empty node, not ${empties.length}`);
  const [empty] = empties;
  const wall = used.map((u) => u > size[empty]);
  let data = 0;
  let room = 0;
  let smallest = Infinity;
  let largest = 0;
  let stuck = Infinity;
  let least = Infinity;
  let lightest = Infinity;
  for (let i = 0; i < size.length; i++) {
    if (i !== empty) {
      least = Math.min(least, used[i]);
      room = Math.max(room, size[i] - used[i]);
    }
    if (wall[i]) {
      stuck = Math.min(stuck, used[i]);
    } else {
      data = Math.max(data, used[i]);
      if (used[i]) lightest = Math.min(lightest, used[i]);
      smallest = Math.min(smallest, size[i]);
      largest = Math.max(largest, size[i]);
    }
  }
  const name = `the empty node x${empty % width}-y${Math.floor(empty / width)}`;
  if (data > smallest) throw new Error(`Some data fits ${name} but not every node like it: cannot solve`);
  if (stuck <= largest) throw new Error(`Some data too big for ${name} fits another node: cannot solve`);
  if (least <= room) throw new Error('Some node has room for data besides the empty one: cannot solve');
  if (2 * lightest <= largest) throw new Error('Two pieces of data could share a node: cannot solve');
  return { empty, wall };
}

/**
 * Part 2: a shortest-path search (Dijkstra) over where the goal data is and which side of it the empty
 * node is on. An edge swaps the two (1 move), or walks the empty node around to another side.
 */
function* carry(grid: Grid): Generator<Step<GridView>, number, void> {
  const { width, height } = grid;
  const cells = width * height;
  let goal = width - 1;
  let empty: number | undefined;
  let walk: number[] | undefined;
  let trail: number[] | undefined;
  let steps = 0;
  let walls = '.'.repeat(cells);
  const at = (line: string, vars: Step['vars'] = {}): Step<GridView> => ({
    line,
    vars: { ...vars },
    view: { part: 2, width, height, walls, empty, goal, walk, trail, steps, done: line === 'done', start: line === 'start' },
  });
  const xy = (i: number) => `${i % width},${Math.floor(i / width)}`;

  if (goal === 0) {
    yield at('done', { d: 0 });
    return 0;
  }
  const found = findWalls(grid);
  const { wall } = found;
  let hole = found.empty;
  if (hole === goal) throw new Error('The goal node is the empty one: there is no data to fetch');
  const blocked = () => new Error('The goal data cannot reach x0-y0: walls are in the way');
  if (wall[goal]) throw blocked();
  walls = wall.map((w) => (w ? '#' : '.')).join('');
  empty = hole;
  yield at('start', { goal: xy(goal), empty: xy(hole) });

  const next = (i: number, side: number) => {
    const x = (i % width) + SIDES[side][0];
    const y = Math.floor(i / width) + SIDES[side][1];
    return x < 0 || y < 0 || x >= width || y >= height ? -1 : y * width + x;
  };

  const dist = new Int32Array(cells);
  const from = new Int32Array(cells);
  const queue = new Int32Array(cells);
  /** Breadth-first walk of the empty node around walls and the goal, until every target is reached. */
  const explore = (start: number, avoid: number, targets: number[]) => {
    dist.fill(-1);
    dist[start] = 0;
    queue[0] = start;
    let left = targets.filter((t) => t !== start).length;
    for (let head = 0, tail = 1; head < tail && left; head++) {
      const i = queue[head];
      for (let side = 0; side < 4; side++) {
        const j = next(i, side);
        if (j < 0 || j === avoid || wall[j] || dist[j] >= 0) continue;
        dist[j] = dist[i] + 1;
        from[j] = i;
        queue[tail++] = j;
        if (targets.includes(j)) left--;
      }
    }
  };
  /** The nodes of the walk last explored, after its start, up to `to`. */
  const route = (to: number) => {
    const way: number[] = [];
    for (let i = to; dist[i] > 0; i = from[i]) way.push(i);
    return way.reverse();
  };
  const open = (i: number) => i >= 0 && !wall[i];

  /** A state is `goal * 4 + side`. */
  const best = new Int32Array(cells * 4).fill(-1);
  const parent = new Int32Array(cells * 4);
  /** The states waiting at each distance. */
  const waiting: number[][] = [];
  let pending = 0;
  const reach = (state: number, d: number, previous: number) => {
    if (best[state] >= 0 && best[state] <= d) return false;
    best[state] = d;
    parent[state] = previous;
    (waiting[d] ??= []).push(state);
    pending++;
    return true;
  };

  const sides = [0, 1, 2, 3].filter((s) => open(next(goal, s)));
  explore(hole, goal, sides.map((s) => next(goal, s)));
  for (const s of sides) {
    const p = next(goal, s);
    if (dist[p] < 0) continue;
    reach(goal * 4 + s, dist[p], -1);
    empty = p;
    walk = route(p);
    steps = dist[p];
    yield at('walk', { empty: xy(p), d: steps });
  }

  /** Enough states are shown to follow the search, however big the grid is. */
  const stride = Math.ceil(cells / 75);
  let taken = 0;
  let last = -1;
  for (let d = 0; pending && last < 0; d++) {
    for (const state of waiting[d] ?? []) {
      pending--;
      if (best[state] !== d) continue;
      const g = state >> 2;
      const side = state & 3;
      const p = next(g, side);
      const detail = taken < 12;
      const shown = detail || taken % stride === 0;
      taken++;
      goal = g;
      empty = p;
      walk = undefined;
      steps = d;
      if (shown) yield at('take', { goal: xy(g), empty: xy(p), d });
      if (g === 0) {
        last = state;
        break;
      }
      if (reach(p * 4 + ((side + 2) % 4), d + 1, state) && detail) {
        goal = p;
        empty = g;
        steps = d + 1;
        yield at('swap', { goal: xy(p), empty: xy(g), d: steps });
      }
      const others = [0, 1, 2, 3].filter((t) => t !== side && open(next(g, t)));
      explore(p, g, others.map((t) => next(g, t)));
      for (const t of others) {
        const q = next(g, t);
        if (dist[q] < 0 || !reach(g * 4 + t, d + dist[q], state) || !detail) continue;
        goal = g;
        empty = q;
        walk = route(q);
        steps = d + dist[q];
        yield at('around', { goal: xy(g), empty: xy(q), d: steps });
      }
    }
  }
  if (last < 0) throw blocked();

  const chain: number[] = [];
  for (let state = last; state >= 0; state = parent[state]) chain.push(state);
  chain.reverse();
  const total = best[last];
  /** At most about 400 moves of replay, however long the way is. */
  const every = Math.ceil(total / 400);
  goal = width - 1;
  empty = hole;
  trail = [goal];
  walk = undefined;
  steps = 0;
  yield at('replay', { d: 0 });
  for (const state of chain) {
    const g = state >> 2;
    const p = next(g, state & 3);
    // The same state's goal means a walk around it; a new one means the two swapped.
    const swapped = g !== goal;
    if (!swapped) explore(hole, goal, [p]);
    for (const to of swapped ? [goal] : route(p)) {
      if (swapped) trail = [...trail, (goal = g)];
      hole = empty = to;
      steps++;
      if (steps % every === 0) yield at(swapped ? 'push' : 'move', { goal: xy(goal), empty: xy(to), d: steps });
    }
  }
  yield at('done', { d: total });
  return total;
}

/** Part 1 counts the pairs where one node's data fits another. Part 2 counts the moves to fetch the data. */
export function gridData(part: Part): Solver<GridView> {
  return function* (input) {
    const grid = parse(input);
    return yield* part === 1 ? pairs(grid) : carry(grid);
  };
}
