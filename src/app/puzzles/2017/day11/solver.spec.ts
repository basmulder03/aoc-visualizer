import { Part } from '../../puzzle';
import { example } from './example';
import { hexDistance, MAX_STEPS, walk } from './solver';

function run(part: Part, input: string) {
  const solver = walk(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const both = (input: string) => [run(1, input).answer, run(2, input).answer];

describe('2017 day 11', () => {
  it('solves the example', () => {
    expect(both(`${example}\r\n`)).toEqual([4, 9]);
  });

  it.each([
    ['nw', 1, 1],
    ['se,se,se,se', 4, 4],
    ['n, se,sw ,s,nw,ne', 0, 1],
    ['sw,sw,nw,ne,ne,ne', 1, 3],
  ])('walks %s', (input, end, furthest) => {
    expect(both(input)).toEqual([end, furthest]);
  });

  it('finds the fewest steps to every hex near the start', () => {
    // A breadth-first search over the six neighbours.
    const seen = new Map([['0,0', 0]]);
    const queue = [[0, 0]];
    for (const [q, r] of queue) {
      const d = seen.get(`${q},${r}`)!;
      expect(hexDistance(q, r)).toBe(d);
      if (d === 5) continue;
      for (const [a, b] of [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]]) {
        const key = `${q + a},${r + b}`;
        if (seen.has(key)) continue;
        seen.set(key, d + 1);
        queue.push([q + a, r + b]);
      }
    }
    expect(seen.size).toBe(91);
  });

  it('yields a step per move, and in part 2 one more for each new furthest hex', () => {
    const lines = (part: Part) => run(part, 'n,s,s,s').steps.map(({ line }) => line);
    expect(lines(1)).toEqual(['start', 'move', 'move', 'move', 'move', 'done']);
    expect(lines(2)).toEqual([
      ...['start', 'move', 'further', 'move', 'move', 'move', 'further', 'done'],
    ]);
  });

  it.each([
    [' \n', 'no steps'],
    ['n,e', 'Step 2 is "e"'],
    ['N', 'Step 1 is "N"'],
    ['n,,s', 'Step 2 is empty'],
    ['n,s,', 'Step 3 is empty'],
    ['n s', 'Step 1 is "n s"'],
    ['constructor', 'not one of n, ne'],
    [`${'n,'.repeat(MAX_STEPS)}n`, 'More than'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('copes with the longest input', () => {
    expect(run(2, Array(MAX_STEPS).fill('ne').join()).answer).toBe(MAX_STEPS);
  });
});
