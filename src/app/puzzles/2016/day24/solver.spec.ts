import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_CELLS, ducts, parse } from './solver';

function run(part: Part, input: string) {
  const solver = ducts(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
const answer = (input: string, part: Part = 1) => run(part, input).answer;

/** Independent: one search over (cell, points visited). Undefined if there is no tour. */
function reference(input: string, part: Part) {
  const rows = input.split('\n');
  const width = rows[0].length;
  const all = [...input.matchAll(/\d/g)].reduce((mask, [digit]) => mask | (1 << Number(digit)), 0);
  const y0 = rows.findIndex((row) => row.includes('0'));
  // Cells and visited sets as numbers in flat arrays, which is much quicker than string keys.
  const masks = all + 1;
  const cell = (c: number, mask: number) => c * masks + mask;
  const seen = new Uint8Array(width * rows.length * masks);
  const queue = [cell(y0 * width + rows[y0].indexOf('0'), 1)];
  const dist = [0];
  for (let head = 0; head < queue.length; head++) {
    const c = Math.floor(queue[head] / masks);
    const mask = queue[head] % masks;
    const [x, y, d] = [c % width, Math.floor(c / width), dist[head]];
    if (mask === all && (part === 1 || rows[y][x] === '0')) return d;
    for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const ch = rows[j]?.[i];
      if (!ch || ch === '#') continue;
      const next = cell(j * width + i, ch === '.' ? mask : mask | (1 << Number(ch)));
      if (seen[next]) continue;
      seen[next] = 1;
      queue.push(next);
      dist.push(d + 1);
    }
  }
  return undefined;
}

/** A small deterministic random generator. */
function random(seed: number) {
  return (n: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) % n;
  };
}
function randomGrid(r: (n: number) => number) {
  const width = 2 + r(10);
  const height = 1 + r(7);
  const cells = Array.from({ length: width * height }, () => (r(4) ? '.' : '#') as string);
  const points = 1 + r(Math.min(6, cells.length));
  for (let digit = 0; digit < points; ) {
    const i = r(cells.length);
    if (!/\d/.test(cells[i])) cells[i] = String(digit++);
  }
  return Array.from({ length: height }, (_, y) => cells.slice(y * width, (y + 1) * width).join('')).join('\n');
}

describe('2016 day 24', () => {
  it('finds the shortest tour, and the way back in part 2', () => {
    // Point 1 is nearer to 0 than point 2 is.
    const line = '2....0.1';
    expect([answer(line, 1), answer(line, 2)]).toEqual([2 + 7, 14]);
  });

  it('solves our example', () => {
    expect([answer(example, 1), answer(example, 2)]).toEqual([reference(example, 1), reference(example, 2)]);
  });

  it('agrees with a search over cells and visited points on random grids', () => {
    const r = random(24);
    let [solved, unsolved] = [0, 0];
    for (let n = 0; n < 1500; n++) {
      const input = randomGrid(r);
      for (const part of [1, 2] as const) {
        const expected = reference(input, part);
        if (expected === undefined) {
          expect(() => run(part, input)).toThrow('cannot be reached');
          unsolved++;
          continue;
        }
        const { steps, answer } = run(part, input);
        const { width, walls, points, route } = steps.at(-1)!.view;
        if (answer !== expected) expect([input, answer]).toEqual([input, expected]);
        // The route is that long, goes from neighbour to neighbour around the walls and visits every point.
        if (route!.length !== expected + 1) expect(route).toHaveLength(expected + 1);
        // One expectation for all the cells: an expect call for each is what made this test slow.
        const walked = route!.slice(1).every((cell, i) => {
          const from = route![i];
          const apart = Math.abs((cell % width) - (from % width)) + Math.abs(Math.floor(cell / width) - Math.floor(from / width));
          return apart === 1 && walls[cell] === '.';
        });
        if (!walked) expect(input).toBe('a route that walks from neighbour to neighbour');
        const visits = points.every((p) => route!.includes(p.cell)) && (route!.at(-1) === points[0].cell || part === 1);
        if (!visits) expect(input).toBe('a route through every point');
        solved++;
      }
    }
    expect(solved).toBeGreaterThan(1000);
    expect(unsolved).toBeGreaterThan(200);
  });

  it('spreads a search one distance at a time and fills in the table', () => {
    const { steps } = run(1, '2....0.1');
    const first = steps.filter((s) => s.view.search?.from === 0 && s.line === 'spread').map((s) => s.view.search!);
    expect(first.map((s) => s.order.slice(s.edge, s.seen))).toEqual([[6, 4], [7, 3], [2], [1], [0]]);
    expect(steps[0].view.distances[0]).toEqual([0, -1, -1]);
    expect(steps.at(-1)!.view.distances).toEqual([[0, 2, 5], [2, 0, 7], [5, 7, 0]]);
    expect(steps.at(-1)!.view.tour).toEqual({ path: [0, 1, 2], length: 9 });
  });

  it('allows numbers to be left out', () => {
    expect(answer('  7.0..3\r\n')).toBe(7);
    expect(run(2, '0').answer).toBe(0);
  });

  it('keeps the steps few on a real-size grid', () => {
    const width = 181;
    const rows = Array.from({ length: 41 }, (_, y) =>
      Array.from({ length: width }, (_, x) => (y % 40 && x % 180 && (x % 2 || y % 2) ? '.' : '#') as string),
    );
    [[1, 1], [179, 39], [179, 1], [1, 39], [91, 21], [45, 11], [135, 31], [91, 1]].forEach(([x, y], digit) => {
      rows[y][x] = String(digit);
    });
    const { steps } = run(2, rows.map((row) => row.join('')).join('\n'));
    expect(steps.length).toBeGreaterThan(500);
    expect(steps.length).toBeLessThan(1500);
  });

  it.each([
    ['', 'no grid'],
    ['..1', 'no point 0'],
    ['...', 'no point 0'],
    ['0.0', 'twice'],
    ['0.x', 'only # . and digits'],
    ['0..\n..', 'Row 2'],
    ['0#1', 'Point 1 cannot be reached'],
    ['0'.padEnd(MAX_CELLS + 1, '.'), 'more than'],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('reads the walls without the digits', () => {
    expect(parse('#1\n0.')).toMatchObject({ width: 2, height: 2, walls: '#...', points: [{ digit: 0, cell: 2 }, { digit: 1, cell: 1 }] });
  });
});
