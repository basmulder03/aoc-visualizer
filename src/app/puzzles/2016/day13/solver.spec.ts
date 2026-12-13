import { Part } from '../../puzzle';
import { example } from './example';
import { LIMIT, MAX_CELLS, MAX_DIGITS, SIDE, isWall, maze, parse } from './solver';

function run(part: Part, input: string, most?: number) {
  const solver = maze(part, most)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
const answer = (input: string, part: Part = 1) => run(part, input).answer;

/** Independent: distances from (1, 1), a whole ring at a time, within `rings` steps. */
function reference(n: number, rings: number) {
  const open = (x: number, y: number) =>
    [...(x * x + 3 * x + 2 * x * y + y + y * y + n).toString(2).replaceAll('0', '')].length % 2 === 0;
  const dist = new Map([['1,1', 0]]);
  let ring = [[1, 1]];
  for (let d = 1; d <= rings && ring.length; d++) {
    const next: number[][] = [];
    for (const [x, y] of ring) {
      for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (a < 0 || b < 0 || dist.has(`${a},${b}`) || !open(a, b)) continue;
        dist.set(`${a},${b}`, d);
        next.push([a, b]);
      }
    }
    ring = next;
  }
  return dist;
}

describe('2016 day 13', () => {
  it('knows the example', () => {
    expect(answer(example, 1)).toBe(74);
    expect(answer(example, 2)).toBe(reference(6171, LIMIT).size);
  });

  it('agrees with a plain search on other numbers and targets', () => {
    let reached = 0;
    for (let n = 2000; n < 2200; n++) {
      const dist = reference(n, 1000);
      expect([n, answer(String(n), 2)]).toEqual([n, reference(n, LIMIT).size]);
      const [target, steps] = [...dist].at(-1)!;
      expect([n, answer(`${n}\n${target}`)]).toEqual([n, steps]);
      reached += steps;
    }
    expect(reached).toBeGreaterThan(1000);
  }, 120_000);

  it('counts a target at the start as no steps', () => {
    expect(answer('6171\n1,1')).toBe(0);
  });

  it('keeps large numbers exact', () => {
    // 2^60 has one bit, so adding it to the small value of (0, 0) flips the parity; a float would not.
    const n = 2n ** 60n;
    expect(isWall(0n, 0n, n)).toBe(true);
    expect(isWall(0n, 0n, n + 1n)).toBe(false);
  });

  it('shows the whole window in every step and replays the way to the target', () => {
    const { steps } = run(1, example);
    expect(steps.every((s) => s.view.cells.length === SIDE * SIDE)).toBe(true);
    expect(steps.filter((s) => s.line === 'path')).toHaveLength(74);
    expect(steps.length).toBeLessThan(2000);
    expect(steps.at(-1)!.line).toBe('done');
  });

  it('stops when the target cannot be reached', () => {
    expect(() => run(1, '6171\n0,6')).toThrow(isWall(0n, 6n, 6171n) ? 'it is a wall' : 'cannot be reached');
    expect(() => run(1, '2024')).toThrow('walls close the start in');
    expect(() => run(1, `6171\n${MAX_CELLS},1`)).toThrow(/too far|wall/);
    expect(() => run(1, `6171\n${'9'.repeat(40)},${'9'.repeat(40)}`)).toThrow(/too far|wall/);
  });

  it('gives up after the most cells it may search', () => {
    expect(() => run(1, example, 100)).toThrow('Gave up after 100 cells');
  });

  it.each([
    ['', 'Expected a number'],
    ['-4', 'Expected a number'],
    ['5\n1,2\n3', 'Expected a number'],
    ['5\n1 2', 'x,y'],
    ['5\n-1,2', 'x,y'],
    ['1'.repeat(MAX_DIGITS + 1), 'digits'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });
});
