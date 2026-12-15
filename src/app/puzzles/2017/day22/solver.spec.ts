import { Answer, Solver } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { evolve, infect, sporifica } from './solver';

function run(solver: Solver<unknown>, input: string) {
  const gen = solver(input);
  const steps = [];
  let next = gen.next();
  for (; !next.done; next = gen.next()) steps.push(next.value);
  return { steps, answer: next.value as Answer };
}
const answer = (input: string, evolved: boolean, bursts: number) => {
  const gen = sporifica(input, evolved, bursts);
  let next = gen.next();
  while (!next.done) next = gen.next();
  return next.value;
};

/** Brute force with a string-keyed Map, straight from the rules. Row 0 is up. */
function reference(input: string, evolved: boolean, bursts: number) {
  const lines = input.split('\n').filter(Boolean);
  const state = new Map<string, number>();
  lines.forEach((l, r) => [...l].forEach((ch, c) => ch === '#' && state.set(`${c},${r}`, 2)));
  let x = lines[0].length >> 1;
  let y = lines.length >> 1;
  let dir = 0; // 0 up, 1 right, 2 down, 3 left
  let count = 0;
  for (let b = 0; b < bursts; b++) {
    const key = `${x},${y}`;
    const s = state.get(key) ?? 0;
    if (s === 0) dir = (dir + 3) % 4;
    else if (s === 2) dir = (dir + 1) % 4;
    else if (s === 3) dir = (dir + 2) % 4;
    const next = evolved ? (s + 1) % 4 : s === 2 ? 0 : 2;
    state.set(key, next);
    if (next === 2) count++;
    x += [0, 1, 0, -1][dir];
    y += [-1, 0, 1, 0][dir];
  }
  return count;
}

/** A deterministic made-up grid, n by n. */
function grid(n: number, seed: number) {
  let s = seed;
  return Array.from({ length: n }, () =>
    Array.from({ length: n }, () => {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0;
      return (s >>> 16) % 100 < 35 ? '#' : '.';
    }).join(''),
  ).join('\n');
}

describe('2017 day 22', () => {
  it('works out tiny cases by hand', () => {
    // One infected node at the centre of a 1x1 grid: turn right, clean it, move right. Then clean
    // nodes only: left turns, so the carrier circles the start and infects each node it enters.
    expect(answer('#', false, 1)).toBe(0);
    expect(answer('.', false, 1)).toBe(1);
    expect(answer('.', false, 4)).toBe(4);
    // Evolved, on a clean node: weakened (turn left), then the next visit infects.
    expect(answer('.', true, 1)).toBe(0);
    expect(answer('#', true, 1)).toBe(0);
    expect(answer('#', true, 1)).toBe(reference('#', true, 1));
  });

  it('agrees with the Map reference on made-up grids of several sizes', () => {
    for (const [n, seed] of [[1, 1], [3, 2], [5, 3], [7, 4], [9, 5], [15, 6], [25, 7]] as const) {
      const input = grid(n, seed);
      for (const bursts of [0, 1, 5, 70, 1000, 20000]) {
        expect(answer(input, false, bursts), `part 1, ${n}, ${bursts}`).toBe(reference(input, false, bursts));
        expect(answer(input, true, bursts), `part 2, ${n}, ${bursts}`).toBe(reference(input, true, bursts));
      }
    }
    expect(answer(example, true, 50000)).toBe(reference(example, true, 50000));
  });

  it('copes with CRLF, and with a carrier that leaves the first grid', () => {
    expect(answer(example.replaceAll('\n', '\r\n'), false, 10000)).toBe(answer(example, false, 10000));
    expect(answer('.', true, 3000)).toBe(reference('.', true, 3000));
  });

  it('solves a real-size 25x25 grid quickly, both parts', () => {
    const input = grid(25, 42);
    let t = Date.now();
    expect(run(infect, input).answer).toBe(reference(input, false, 10000));
    expect(Date.now() - t).toBeLessThan(1000);
    t = Date.now();
    const { steps, answer: two } = run(evolve, input);
    expect(Date.now() - t).toBeLessThan(2500);
    expect(two).toBeGreaterThan(1_000_000);
    expect(steps.length).toBeLessThan(500);
  });

  it('uses pseudocode line names that exist', () => {
    for (const [solver, code] of [[infect, part1], [evolve, part2]] as const) {
      const names = new Set(code.map((l) => l.name));
      const { steps } = run(solver, example);
      expect(steps[0].line).toBe('start');
      expect(steps.at(-1)!.line).toBe('done');
      for (const { line: name } of steps) expect(names).toContain(name);
    }
  });
});
