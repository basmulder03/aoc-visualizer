import { Part } from '../../puzzle';
import { generator } from './generator';
import { lights, parse } from './solver';

function solve(part: Part, input: string): number {
  const steps = lights(part)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value as number;
}

function make(part: Part, total: number, instructions: number, seed = 1): string {
  const result = generator.generate(part, { total, instructions }, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

/** The input has that many lines, all of them instructions that stay on the grid. */
function check(input: string, instructions: number): void {
  expect(input.split('\n')).toHaveLength(instructions);
  expect(parse(input)).toHaveLength(instructions);
  for (const number of input.match(/-?\d+/g)!) {
    expect(+number).toBeGreaterThanOrEqual(0);
    expect(+number).toBeLessThan(1000);
  }
}

describe('2015 day 6 generator', () => {
  it.each([1, 2] as const)('repeats part %i for the same seed only', (part) => {
    expect(make(part, 90_000, 40, 5)).toBe(make(part, 90_000, 40, 5));
    expect(make(part, 90_000, 40, 6)).not.toBe(make(part, 90_000, 40, 5));
  });

  it.each([
    [1, 0, 1], [1, 1, 1], [1, 999_000, 1], [1, 1_000_000, 1], [1, 0, 2], [1, 1, 2],
    [1, 1009, 2], [1, 5000, 2], [1, 999_999, 2], [1, 1_000_000, 2], [1, 0, 3], [1, 1009, 3],
    [1, 1_000_000, 4], [1, 400_000, 300], [1, 123_457, 500], [2, 0, 1], [2, 1, 1],
    [2, 2_000_000, 1], [2, 0, 3], [2, 1, 3], [2, 2, 2], [2, 3, 3], [2, 1_000, 2],
    [2, 1_000_000, 2], [2, 2_000_000, 2], [2, 2_000_000, 3], [2, 499, 500], [2, 500, 500],
    [2, 9_000_000, 10], [2, 15_000_000, 300],
  ] as const)('part %i gives %i with %i instructions', (part, total, instructions) => {
    // Long inputs take longer to solve, so they get fewer seeds.
    for (const seed of instructions > 100 ? [1] : [0, 1, 4294967295]) {
      const input = make(part, total, instructions, seed);
      check(input, instructions);
      expect(solve(part, input)).toBe(total);
    }
  });

  it('builds large totals for every seed', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const [total, instructions] of [[2_000_000, 3], [9_000_000, 10], [499_000_000, 500]]) {
        expect(generator.generate(2, { total, instructions }, seed)).toHaveProperty('input');
      }
    }
  });

  it.each([
    [1, 1009, 1, 'impossible'], // A prime longer than a side.
    [2, 2018, 1, 'impossible'],
    [2, 2_000_001, 1, 'impossible'],
    [2, 6_000_001, 3, 'impossible'],
    [2, 1_999_999, 2, 'unsupported'],
    [2, 2_000_001, 3, 'unsupported'],
    [2, 900_000_000, 500, 'unsupported'],
    [1, 1_000_001, 9, 'unsupported'],
    [1, -1, 9, 'unsupported'],
    [1, 1.5, 9, 'unsupported'],
    [2, NaN, 9, 'unsupported'],
    [1, 100, 0, 'unsupported'],
    [2, 100, 501, 'unsupported'],
    [2, 100, 2.5, 'unsupported'],
  ] as const)('rejects part %i total %i with %i instructions as %s', (part, total, size, kind) => {
    expect(generator.generate(part, { total, instructions: size }, 1)).toEqual({
      kind,
      error: expect.any(String),
    });
  });
});
