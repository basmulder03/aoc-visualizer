import { Part } from '../../puzzle';
import { example } from './example';
import { GENERATIONS, lights, parse } from './solver';

function run(part: Part, input: string) {
  const solver = lights(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** A different way to count: a set of number keys, and a neighbour lookup by offsets. */
function reference(input: string, part: Part): number {
  const rows = input.split(/\r?\n/).filter((row) => row.length);
  const width = Math.max(0, ...rows.map((row) => row.length));
  // Numbers, not strings, to stay fast. Unique for x from -1 to the width, as long as that is below 1023.
  const key = (x: number, y: number) => y * 1024 + x;
  let on = new Set<number>();
  rows.forEach((row, y) => [...row].forEach((c, x) => c === '#' && on.add(key(x, y))));
  const corners = [[0, 0], [width - 1, 0], [0, rows.length - 1], [width - 1, rows.length - 1]];
  const stick = () => {
    if (part === 2 && rows.length) for (const [x, y] of corners) on.add(key(x, y));
  };
  stick();
  for (let g = 0; g < 100; g++) {
    const after = new Set<number>();
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < width; x++) {
        let n = 0;
        for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) {
          if (on.has(key(x + dx, y + dy))) n++;
        }
        if (n === 3 || (n === 2 && on.has(key(x, y)))) after.add(key(x, y));
      }
    }
    on = after;
    stick();
  }
  return on.size;
}

/** A small seeded generator (mulberry32), so the grids are the same in every run. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function grid(seed: number, width: number, height: number, density: number): string {
  const next = random(seed);
  return Array.from({ length: height }, () =>
    Array.from({ length: width }, () => (next() < density ? '#' : '.')).join(''),
  ).join('\n');
}

describe('2015 day 18', () => {
  it.each([
    [1, 1, 0.5], [2, 2, 0.5], [3, 5, 0.4], [4, 6, 0.5], [5, 7, 0.3], [6, 12, 0.5], [7, 17, 0.45], [8, 100, 0.5],
    [9, 100, 0.3],
  ])('matches the reference on a random square grid (seed %i, %i wide)', (seed, size, density) => {
    const input = grid(seed, size, size, density);
    for (const part of [1, 2] as const) expect(run(part, input).answer).toBe(reference(input, part));
  }, 15_000);

  it.each([[10, 3, 9], [11, 9, 3], [12, 1, 20], [13, 20, 1], [14, 37, 8], [15, 100, 60]])(
    'matches the reference on a random grid that is not square (seed %i, %i by %i)',
    (seed, width, height) => {
      const input = grid(seed, width, height, 0.45);
      for (const part of [1, 2] as const) expect(run(part, input).answer).toBe(reference(input, part));
    },
    15_000,
  );

  it('matches the reference on the example', () => {
    for (const part of [1, 2] as const) expect(run(part, example).answer).toBe(reference(example, part));
  });

  it('knows a few settled answers', () => {
    // A block never changes; a lone light dies, but in part 2 it is a corner and stays.
    expect(run(1, '##\n##').answer).toBe(4);
    expect(run(2, '##\n##').answer).toBe(4);
    expect(run(1, '#').answer).toBe(0);
    expect(run(2, '#').answer).toBe(1);
    expect(run(1, '.').answer).toBe(0);
    expect(run(2, '.').answer).toBe(1);
    // A blinker has the same number of lights in every generation.
    expect(run(1, '.....\n.###.\n.....\n.....\n.....').answer).toBe(3);
  });

  it('has no lights and no answer other than 0 for empty input', () => {
    for (const input of ['', '\n', '\r\n']) {
      for (const part of [1, 2] as const) {
        expect(run(part, input).answer).toBe(0);
        expect(run(part, input).steps.at(-1)!.view.grid).toHaveLength(0);
      }
    }
  });

  it('reads \\r\\n and a trailing newline like plain lines', () => {
    const input = grid(21, 15, 11, 0.5);
    for (const part of [1, 2] as const) {
      const answer = run(part, input).answer;
      expect(run(part, input.replaceAll('\n', '\r\n') + '\r\n').answer).toBe(answer);
      expect(run(part, input + '\n').answer).toBe(answer);
    }
  });

  it('parses the grid', () => {
    const { width, height, cells } = parse('#.\n.#\n');
    expect([width, height, [...cells]]).toEqual([2, 2, [1, 0, 0, 1]]);
  });

  it('takes one step per generation between start and done', () => {
    const { steps, answer } = run(1, example);
    expect(steps).toHaveLength(GENERATIONS + 2);
    expect(steps.map(({ line }) => line)).toEqual([
      'start',
      ...Array(GENERATIONS).fill('generation'),
      'done',
    ]);
    expect(steps.map(({ view }) => view.generation)).toEqual([...Array(GENERATIONS + 1).keys(), GENERATIONS]);
    expect(steps.at(-1)!.vars).toEqual({ generation: GENERATIONS, 'lights on': answer });
    expect(steps[0].vars['lights on']).toBe(parse(example).cells.reduce((a, b) => a + b));
  });

  it('keeps a separate snapshot of the grid in every step', () => {
    const { steps } = run(1, example);
    const first = [...steps[0].view.grid];
    expect(first).toEqual([...parse(example).cells]);
    expect(steps[1].view.grid).not.toEqual(steps[0].view.grid);
    expect(steps[0].view.grid).toBeInstanceOf(Uint8Array);
    expect([...steps[0].view.grid]).toEqual(first);
  });

  it('keeps the corners on in part 2, also in the snapshot of the first step', () => {
    const { steps } = run(2, '.....\n.....\n..#..\n.....\n.....');
    expect(steps.map(({ line }) => line).slice(0, 3)).toEqual(['start', 'corners', 'stick']);
    expect(steps[0].view.grid[0]).toBe(0);
    for (const { view: { grid }, line } of steps.slice(1)) {
      expect([grid[0], grid[4], grid[20], grid[24]], line).toEqual([1, 1, 1, 1]);
    }
  });

  it('is the same on every run', () => {
    expect(run(2, example).steps.map(({ vars }) => vars)).toEqual(run(2, example).steps.map(({ vars }) => vars));
  });
});
