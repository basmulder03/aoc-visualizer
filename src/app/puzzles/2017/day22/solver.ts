import { Solver, Step } from '../../puzzle';

/** The text window around the carrier: columns by rows of nodes. */
export const WINDOW = { columns: 31, rows: 15 } as const;

/** Bursts that are shown one step at a time before the rest is shown in batches. */
const SLOW_BURSTS = 12;
const BATCHES = 300;

export interface VirusView {
  part: 1 | 2;
  burst: number;
  bursts: number;
  infections: number;
  /** The carrier's node and where it points, `^>v<`. */
  here: string;
  facing: string;
  /** Nodes around the carrier, which is drawn as its direction. */
  rows: readonly string[];
  /** False at the start and the end. */
  working: boolean;
}

const CLEAN = 0;
const WEAKENED = 1;
const INFECTED = 2;
const FLAGGED = 3;
const GLYPHS = ['.', 'W', '#', 'F'];
const ARROWS = '^>v<';
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
/** Turn, in quarter turns clockwise, by node state: left, none, right, around. */
const TURN = [3, 0, 1, 2];

/**
 * The carrier's walk over a grid that doubles when the carrier nears its edge. `evolved` has four node
 * states, otherwise a node is clean or infected. Yields a step per burst at first, then batches.
 */
export function* sporifica(input: string, evolved: boolean, bursts: number): Generator<Step<VirusView>, number, void> {
  const lines = input.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) throw new Error('The grid is empty');
  const side = Math.max(lines.length, ...lines.map((l) => l.trim().length));
  let size = 64;
  while (size < 2 * side + 4) size *= 2;
  let grid = new Uint8Array(size * size);
  let x = 0;
  let y = 0;
  for (const [r, line] of lines.entries()) {
    for (const [c, ch] of [...line.trim()].entries()) {
      if (ch === '#') grid[(((size - side) >> 1) + r) * size + ((size - side) >> 1) + c] = INFECTED;
    }
  }
  x = ((size - side) >> 1) + (lines[0].trim().length >> 1);
  y = ((size - side) >> 1) + (lines.length >> 1);
  let dir = 0;
  let infections = 0;
  let burst = 0;

  const grow = () => {
    const next = new Uint8Array(4 * size * size);
    for (let r = 0; r < size; r++) next.set(grid.subarray(r * size, (r + 1) * size), (r + (size >> 1)) * 2 * size + (size >> 1));
    x += size >> 1;
    y += size >> 1;
    size *= 2;
    grid = next;
  };
  const at = (px: number, py: number) => (px < 0 || py < 0 || px >= size || py >= size ? CLEAN : grid[py * size + px]);
  const view = (working: boolean): VirusView => {
    const rows: string[] = [];
    for (let r = -(WINDOW.rows >> 1); r <= WINDOW.rows >> 1; r++) {
      let row = '';
      for (let c = -(WINDOW.columns >> 1); c <= WINDOW.columns >> 1; c++) {
        row += r === 0 && c === 0 ? ARROWS[dir] : GLYPHS[at(x + c, y + r)];
      }
      rows.push(row);
    }
    return { part: evolved ? 2 : 1, burst, bursts, infections, here: GLYPHS[at(x, y)], facing: ARROWS[dir], rows, working };
  };
  const step = (line: string): Step<VirusView> => ({ line, vars: { burst, infected: infections }, view: view(line !== 'start' && line !== 'done') });

  /** One burst, without yielding. */
  const advance = (count: number) => {
    for (const end = burst + count; burst < end; burst++) {
      if (x < 2 || y < 2 || x >= size - 2 || y >= size - 2) grow();
      const i = y * size + x;
      const state = grid[i];
      dir = (dir + TURN[state]) & 3;
      const now = evolved ? (state + 1) & 3 : state ^ INFECTED;
      grid[i] = now;
      if (now === INFECTED) infections++;
      x += DX[dir];
      y += DY[dir];
    }
  };

  yield step('start');
  const batch = Math.max(1, Math.ceil(bursts / BATCHES));
  while (burst < bursts) {
    if (burst < SLOW_BURSTS) {
      // The same burst in its parts: turn, change the node, move.
      if (x < 2 || y < 2 || x >= size - 2 || y >= size - 2) grow();
      const i = y * size + x;
      const state = grid[i];
      dir = (dir + TURN[state]) & 3;
      yield step('turn');
      const now = evolved ? (state + 1) & 3 : state ^ INFECTED;
      grid[i] = now;
      if (now === INFECTED) infections++;
      yield step('update');
      x += DX[dir];
      y += DY[dir];
      burst++;
      yield step('move');
    } else {
      advance(Math.min(batch, bursts - burst));
      yield step('move');
    }
  }
  yield step('done');
  return infections;
}

/** Part 1: infections caused in 10 000 bursts. */
export const infect: Solver<VirusView> = (input) => sporifica(input, false, 10_000);

/** Part 2: infections caused in 10 000 000 bursts by the evolved virus. */
export const evolve: Solver<VirusView> = (input) => sporifica(input, true, 10_000_000);
