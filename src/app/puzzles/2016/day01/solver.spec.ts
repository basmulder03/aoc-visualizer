import { Part } from '../../puzzle';
import { HEADINGS, turned, walk } from './solver';

function run(part: Part, input: string) {
  const solver = walk(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** Part 2 the slow way, remembering every block. */
function everyBlock(input: string): number | null {
  const seen = new Set(['0,0']);
  let [x, y, heading] = [0, 0, 0];
  for (const text of input.split(', ')) {
    heading = turned(heading, text[0] as 'L' | 'R');
    for (let i = 0; i < +text.slice(1); i++) {
      x += HEADINGS[heading][0];
      y += HEADINGS[heading][1];
      if (seen.has(`${x},${y}`)) return Math.abs(x) + Math.abs(y);
      seen.add(`${x},${y}`);
    }
  }
  return null;
}

describe('2016 day 1', () => {
  it.each([
    ['', 0, null],
    ['R7', 7, null],
    ['L3, L4', 7, null],
    ['R6, R2, R2, R5', 7, 4],
    ['L1, L1, L1, L1', 0, 0],
    // A turn without a step, and another one, walks back.
    ['R5, R0, R3', 2, 4],
  ])('solves both parts of %j', (input, end, twice) => {
    expect(run(1, input).answer).toBe(end);
    expect(run(2, input).answer).toBe(twice);
  });

  it('agrees with remembering every block on random walks', () => {
    let seed = 1;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 500; round++) {
      const input = Array.from({ length: 1 + random(30) }, () => 'LR'[random(2)] + random(12));
      expect(run(2, input.join(', ')).answer).toBe(everyBlock(input.join(', ')));
    }
  });

  it('handles very long walks without visiting each block', () => {
    const input = 'R999999999, R999999999, R999999999, R999999999';
    expect(run(1, input).answer).toBe(0);
    expect(run(2, input).answer).toBe(0);
  });

  it.each(['U2', 'R', 'R-1', 'R1000000000', 'L1 '.repeat(10_001)])('rejects %#', (input) => {
    expect(() => run(1, input)).toThrow(/nstruction/);
  });

  it('reports the state after each line', () => {
    const { steps } = run(2, 'R2,\nR0');
    expect(steps.map(({ line }) => line)).toEqual([
      'start',
      ...['forEach', 'turn', 'check', 'move'],
      ...['forEach', 'turn', 'check', 'move'],
      'never',
    ]);
    expect(steps.at(-1)).toEqual({
      line: 'never',
      vars: { position: '(2, 0)', heading: 'south', instruction: 'R0', '|segments|': 2 },
      view: { kind: 'walk', walked: 2, x: 2, y: 0, found: false, index: 4, done: true },
    });
  });
});
