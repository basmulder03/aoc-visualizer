import { Answer, Part } from '../../puzzle';
import { generator } from './generator';
import { ride } from './solver';

function solve(part: Part, input: string): Answer {
  const steps = ride(part === 2)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value;
}

function make(part: Part, values: Record<string, number>, seed = 1): string {
  const result = generator.generate(part, values, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

describe('2015 day 1 generator', () => {
  it.each([1, 2] as const)('repeats part %i for the same seed only', (part) => {
    const values = { floor: 4, position: 31, size: 200 };
    expect(make(part, values, 5)).toBe(make(part, values, 5));
    expect(make(part, values, 6)).not.toBe(make(part, values, 5));
  });

  it.each([
    [0, 2], [1, 1], [-1, 1], [12, 100], [-7, 99], [50, 50], [-50, 50], [20_000, 20_000],
  ])('part 1 ends on floor %i after %i instructions', (floor, size) => {
    for (const seed of [0, 1, 2, 3, 4294967295]) {
      const input = make(1, { floor, size }, seed);
      expect(input).toHaveLength(size);
      expect(solve(1, input)).toBe(floor);
    }
  });

  it.each([
    [1, 1], [1, 100], [3, 3], [25, 100], [99, 100], [19_999, 20_000],
  ])('part 2 first reaches the basement at %i of %i', (position, size) => {
    for (const seed of [0, 1, 2, 3, 4294967295]) {
      const input = make(2, { position, size }, seed);
      expect(input).toHaveLength(size);
      expect(solve(2, input)).toBe(position);
    }
  });

  it.each([
    [1, { floor: 11, size: 9 }, 'impossible'],
    [1, { floor: -11, size: 9 }, 'impossible'],
    [1, { floor: 2, size: 9 }, 'impossible'],
    [2, { position: 4, size: 9 }, 'impossible'],
    [2, { position: 11, size: 9 }, 'impossible'],
    [1, { floor: 1.5, size: 9 }, 'unsupported'],
    [1, { floor: NaN, size: 9 }, 'unsupported'],
    [1, { floor: 0, size: 20_002 }, 'unsupported'],
    [1, { floor: 0, size: 0 }, 'unsupported'],
    [2, { position: 0, size: 9 }, 'unsupported'],
    [2, { position: 1, size: 2.5 }, 'unsupported'],
  ] as const)('rejects part %i with %o as %s', (part, values, kind) => {
    expect(generator.generate(part, values, 1)).toEqual({ kind, error: expect.any(String) });
  });
});
