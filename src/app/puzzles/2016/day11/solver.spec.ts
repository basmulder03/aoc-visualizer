import { Part } from '../../puzzle';
import { example } from './example';
import { fried, lift, MAX_PAIRS, parse } from './solver';

function run(part: Part, input: string) {
  const solver = lift(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** An input with the given floor (1 to 4) of each element's generator and chip. */
function layout(...pairs: [number, number][]) {
  const items: string[][] = [[], [], [], []];
  pairs.forEach(([generator, chip], i) => {
    const name = `metal${'abcdefghij'[i]}`;
    items[generator - 1].push(`a ${name} generator`);
    items[chip - 1].push(`a ${name}-compatible microchip`);
  });
  return ['first', 'second', 'third', 'fourth']
    .map((n, i) => `The ${n} floor contains ${items[i].join(' and ') || 'nothing relevant'}.`)
    .join('\n');
}

describe('2016 day 11', () => {
  it('solves the example', () => {
    expect([run(1, example).answer, run(2, example).answer]).toEqual([17, 41]);
  });

  it('reads commas, "and" and "nothing relevant"', () => {
    const input = `The first floor contains a ab generator, a cd generator, and an ab-compatible microchip.
The second floor contains a cd-compatible microchip.
The third floor contains nothing relevant.

The fourth floor contains nothing relevant.`;
    expect(parse(input)).toEqual({ names: ['ab', 'cd'], floors: [0, 0, 0, 1] });
  });

  it('knows which chips burn', () => {
    expect(fried([0, 1, 0, 2])).toBe(false);
    expect(fried([0, 1, 1, 1])).toBe(true);
    expect(fried([0, 1, 2, 2])).toBe(false);
  });

  it('answers 0 when everything is up, and null when nothing can be', () => {
    expect(run(1, layout([4, 4])).answer).toBe(0);
    // The lift starts on an empty floor and cannot leave without an item.
    expect(run(1, layout([2, 2])).answer).toBeNull();
  });

  it('replays a path of legal moves', () => {
    const { steps, answer } = run(1, example);
    const path = steps.filter(({ line }) => line === 'replay').map(({ view }) => view);
    expect(path).toHaveLength(answer as number);
    let before = steps[0].view;
    for (const after of path) {
      expect(Math.abs(after.lift - before.lift)).toBe(1);
      expect([1, 2]).toContain(after.carried.length);
      after.floors.forEach((floor, item) => {
        if (after.carried.includes(item)) {
          expect([before.floors[item], floor]).toEqual([before.lift, after.lift]);
        } else expect(floor).toBe(before.floors[item]);
      });
      expect(fried(after.floors)).toBe(false);
      expect(after.queued).toBeLessThan(after.seen);
      before = after;
    }
    expect(before.floors.every((floor) => floor === 3)).toBe(true);
  });

  it('keeps the playback short on the largest search', () => {
    const { steps, answer } = run(2, layout([1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1]));
    expect(answer).toBe(3 * (4 * MAX_PAIRS - 3));
    expect(steps.length).toBeLessThan(1000);
  }, 60_000);

  it.each<[string, Part, string]>([
    ['hello', 1, 'Cannot read this line'],
    [example.replace('a tin generator', 'a tin box'), 1, 'Cannot read this item'],
    [example.split('\n').slice(1).join('\n'), 1, 'needs its own line'],
    [`${example}\n${example}`, 1, 'given twice'],
    [example.replace('a tin generator', 'a neon generator'), 1, 'Twice the same item'],
    [example.replace('a tin generator', 'a tin generator and a gold generator'), 1, 'No microchip for gold'],
    [layout(), 1, 'nothing to carry'],
    [layout([2, 1], [1, 1]), 1, 'already fried'],
    [layout(...Array<[number, number]>(MAX_PAIRS + 1).fill([1, 1])), 1, 'More than 8 elements'],
    [layout(...Array<[number, number]>(MAX_PAIRS - 1).fill([1, 1])), 2, 'at most 6 elements'],
  ])('rejects %#', (input, part, message) => {
    expect(() => run(part, input)).toThrow(message);
  });
});
