import { example } from './example';
import { MAX_WIDTH, parse, safeTiles, traps } from './solver';

function run(solve: ReturnType<typeof safeTiles>, input: string) {
  const solver = solve(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** Independent: tile by tile, on characters. */
function naive(rows: number, first: string) {
  let row = first;
  let safe = 0;
  for (let i = 0; i < rows; i++) {
    safe += row.split('.').length - 1;
    row = Array.from(row, (_, x) => ((row[x - 1] === '^') !== (row[x + 1] === '^') ? '^' : '.')).join('');
  }
  return safe;
}

describe('2016 day 18', () => {
  it('knows the example', () => {
    expect(run(traps(1), example).answer).toBe(naive(40, example));
    expect(run(traps(1), example).answer).toBe(549);
    expect(run(traps(2), example).answer).toBe(5453337);
  });

  it('makes one row after another', () => {
    const { steps, answer } = run(safeTiles(3), '..^..');
    expect(answer).toBe(4 + 3 + 3);
    expect(steps.map((s) => s.line)).toEqual(['start', 'first', 'next', 'count', 'next', 'count', 'done']);
  });

  it('agrees with going tile by tile, also across words', () => {
    let seed = 18;
    const tile = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) >>> 31 ? '^' : '.');
    for (const width of [1, 2, 31, 32, 33, 63, 64, 65, 100, MAX_WIDTH]) {
      const first = Array.from({ length: width }, tile).join('');
      expect([first, run(safeTiles(300), first).answer]).toEqual([first, naive(300, first)]);
    }
  });

  it('takes few steps for the long floor', () => {
    const { steps } = run(traps(2), example);
    expect(steps.length).toBeLessThan(300);
    expect(steps.at(-1)!.view.made).toBe(400000);
  });

  it.each([
    ['', 'no first row'],
    ['.^\n^.', 'Only the tiles'],
    ['.x', 'Only the tiles'],
    ['.'.repeat(MAX_WIDTH + 1), 'at most'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });
});
