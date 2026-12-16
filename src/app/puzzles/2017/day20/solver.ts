import { Solver, Step } from '../../puzzle';

/** Size of the text plot of positions in part 2, and how many rows a table or log shows. */
export const WINDOW = { columns: 25, rows: 8, lines: 5 } as const;

export interface Row {
  index: number;
  a: number;
  v: number;
  p: number;
}

export interface NearestView {
  part: 1;
  total: number;
  minA: number | null;
  candidates: number;
  /** A window of the candidates, with the one being compared and the best so far (indexes). */
  table: readonly Row[];
  current: number | null;
  best: number | null;
}

export interface CollideView {
  part: 2;
  total: number;
  time: number;
  alive: number;
  hit: number;
  /** The last collisions, e.g. `t=2: 0 1 2`. */
  log: readonly string[];
  /** Positions in x and y at `time`: `o` a particle, `X` one that is hit now. */
  plot: readonly string[];
  /** The particles hit now, ascending. */
  ids: readonly number[];
  /** Set on the step that has tried every pair. */
  pairing: boolean;
}

/** Nine numbers per particle: p, v and a, each x, y, z. */
export function parse(input: string): number[] {
  const out: number[] = [];
  for (const line of input.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const nums = line.match(/-?\d+/g);
    if (nums?.length !== 9) throw new Error(`Cannot read a particle from "${line.trim()}"`);
    out.push(...nums.map(Number));
  }
  return out;
}

const sum = (P: readonly number[], at: number) => Math.abs(P[at]) + Math.abs(P[at + 1]) + Math.abs(P[at + 2]);

/** Part 1: among the smallest accelerations, the particle that stays nearest <0,0,0>. */
export const nearest: Solver<NearestView> = function* (input) {
  const P = parse(input);
  const n = P.length / 9;
  if (!n) return null;
  let minA: number | null = null;
  let best: number | null = null;
  let table: Row[] = [];
  const step = (line: string, candidates: number, current: number | null): Step<NearestView> => ({
    line,
    vars: { m: minA ?? '-', candidates, best: best ?? '-' },
    view: { part: 1, total: n, minA, candidates, table: [...table], current, best },
  });
  const row = (i: number): Row => ({ index: i, p: sum(P, 9 * i), v: sum(P, 9 * i + 3), a: sum(P, 9 * i + 6) });

  yield step('start', 0, null);
  minA = Math.min(...Array.from({ length: n }, (_, i) => sum(P, 9 * i + 6)));
  yield step('minA', 0, null);
  const C = Array.from({ length: n }, (_, i) => i).filter((i) => sum(P, 9 * i + 6) === minA);
  table = C.slice(0, WINDOW.rows).map(row);
  yield step('filter', C.length, null);

  // Exact distance at a tick far beyond any crossing: 2*(p + v*t + a*t*(t+1)/2) in BigInt.
  const T = 10n ** 12n;
  const far = (i: number) => {
    let d = 0n;
    for (let k = 0; k < 3; k++) {
      const [p, v, a] = [0, 3, 6].map((o) => BigInt(P[9 * i + o + k]));
      const x = a * T * (T + 1n) + 2n * v * T + 2n * p;
      d += x < 0n ? -x : x;
    }
    return d;
  };
  let bestFar = 0n;
  for (const [k, i] of C.entries()) {
    const d = far(i);
    const better = best === null || d < bestFar;
    if (better) {
      best = i;
      bestFar = d;
    }
    const start = Math.max(0, Math.min(k - 2, C.length - WINDOW.rows));
    if (k < 20 || better) {
      table = C.slice(start, start + WINDOW.rows).map(row);
      yield step('compare', C.length, i);
      if (better) yield step('better', C.length, i);
    }
  }
  table = C.slice(0, WINDOW.rows).map(row);
  yield step('done', C.length, null);
  return best;
};

/** The whole ticks t >= 1 at which particles i and j are in the same place. */
export function meetings(P: readonly number[], i: number, j: number): number[] {
  const d = (o: number, k: number) => P[9 * i + o + k] - P[9 * j + o + k];
  // Per axis: dp + dv*t + da*t*(t+1)/2 = 0, that is da*t^2 + (da + 2dv)*t + 2dp = 0.
  const same = (t: number) => [0, 1, 2].every((k) => d(0, k) + d(3, k) * t + (d(6, k) * t * (t + 1)) / 2 === 0);
  for (let k = 0; k < 3; k++) {
    const A = d(6, k);
    const B = A + 2 * d(3, k);
    const C = 2 * d(0, k);
    if (!A && !B && !C) continue; // equal for ever on this axis: the others decide
    const roots: number[] = [];
    if (!A) {
      if (B && C % B === 0) roots.push(-C / B);
    } else {
      const disc = B * B - 4 * A * C;
      const s = disc < 0 ? NaN : Math.round(Math.sqrt(disc));
      if (s * s === disc) {
        for (const num of s ? [-B + s, -B - s] : [-B]) if (num % (2 * A) === 0) roots.push(num / (2 * A));
      }
    }
    return roots.filter((t) => t >= 1 && same(t));
  }
  return [1]; // equal for ever: they meet at the first tick
}

/** Part 2: how many particles are left once every collision, in time order, has removed its particles. */
export const collide: Solver<CollideView> = function* (input) {
  const P = parse(input);
  const n = P.length / 9;
  if (!n) return 0;
  const alive = new Array<boolean>(n).fill(true);
  let left = n;
  let time = 0;
  const log: string[] = [];

  const plot = (hit: ReadonlySet<number>): string[] => {
    const at = (i: number, k: number) => P[9 * i + k] + P[9 * i + 3 + k] * time + (P[9 * i + 6 + k] * time * (time + 1)) / 2;
    const live = Array.from({ length: n }, (_, i) => i).filter((i) => alive[i]);
    const lo = [0, 1].map((k) => Math.min(...live.map((i) => at(i, k))));
    const hi = [0, 1].map((k) => Math.max(...live.map((i) => at(i, k))));
    const grid = Array.from({ length: WINDOW.rows }, () => Array<string>(WINDOW.columns).fill('.'));
    for (const i of live) {
      const c = Math.min(WINDOW.columns - 1, Math.floor(((at(i, 0) - lo[0]) / (hi[0] - lo[0] + 1)) * WINDOW.columns));
      const r = Math.min(WINDOW.rows - 1, Math.floor(((at(i, 1) - lo[1]) / (hi[1] - lo[1] + 1)) * WINDOW.rows));
      if (grid[r][c] !== 'X') grid[r][c] = hit.has(i) ? 'X' : 'o';
    }
    return grid.map((r) => r.join(''));
  };
  const step = (line: string, hit: ReadonlySet<number>): Step<CollideView> => ({
    line,
    vars: { t: time, alive: left, hit: hit.size },
    view: { part: 2, total: n, time, alive: left, hit: hit.size, log: log.slice(-WINDOW.lines), plot: left ? plot(hit) : [], ids: [...hit].sort((x, y) => x - y), pairing: line === 'pairs' },
  });

  yield step('start', new Set());
  const evT: number[] = [];
  const evI: number[] = [];
  const evJ: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (const t of meetings(P, i, j)) {
        evT.push(t);
        evI.push(i);
        evJ.push(j);
      }
    }
  }
  const order = evT.keys().toArray().sort((x, y) => evT[x] - evT[y]);
  yield step('pairs', new Set());

  for (let g = 0; g < order.length; ) {
    time = evT[order[g]];
    const hit = new Set<number>();
    for (; g < order.length && evT[order[g]] === time; g++) {
      const i = evI[order[g]];
      const j = evJ[order[g]];
      if (alive[i] && alive[j]) hit.add(i).add(j);
    }
    if (!hit.size) continue;
    const ids = [...hit].sort((x, y) => x - y);
    log.push(`t=${time}: ${ids.slice(0, 6).join(' ')}${ids.length > 6 ? ' ...' : ''}`);
    yield step('group', hit);
    for (const i of hit) alive[i] = false;
    left -= hit.size;
    yield step('remove', hit);
  }
  yield step('done', new Set());
  return left;
};
