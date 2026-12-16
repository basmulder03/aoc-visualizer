import { Answer, Part } from '../../puzzle';
import { generator } from './generator';
import { parse, wrap } from './solver';

function solve(part: Part, input: string): Answer {
  const steps = wrap(part)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value;
}

function make(part: Part, total: number, boxes: number, seed = 1): string {
  const result = generator.generate(part, { total, boxes }, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

describe('2015 day 2 generator', () => {
  it.each([1, 2] as const)('repeats part %i for the same seed only', (part) => {
    expect(make(part, 90_000, 40, 5)).toBe(make(part, 90_000, 40, 5));
    expect(make(part, 90_000, 40, 6)).not.toBe(make(part, 90_000, 40, 5));
  });

  it.each([
    [1, 7, 1], [1, 6300, 1], [1, 52, 1], [1, 14, 2], [1, 12_600, 2], [1, 21, 3], [1, 18_900, 3],
    [1, 28, 4], [1, 25_200, 4], [1, 7000, 1000], [1, 160_000, 100], [1, 600_000, 100],
    [1, 6_000_000, 1000], [1, 6_300_000, 1000], [2, 5, 1], [2, 27_120, 1], [2, 81_360, 3],
    [2, 20, 4], [2, 5000, 1000], [2, 380_000, 100], [2, 2_400_000, 100], [2, 25_000_000, 1000],
    [2, 27_120_000, 1000],
  ] as const)('part %i gives %i with %i boxes', (part, total, boxes) => {
    for (const seed of [0, 1, 2, 3, 4294967295]) {
      const input = make(part, total, boxes, seed);
      expect(parse(input)).toHaveLength(boxes);
      for (const { size } of parse(input)) {
        expect(Math.min(...size)).toBeGreaterThanOrEqual(1);
        expect(Math.max(...size)).toBeLessThanOrEqual(30);
      }
      expect(solve(part, input)).toBe(total);
    }
  });

  it.each([
    [1, 13, 2, 'impossible'], // Below the smallest boxes.
    [1, 6301, 1, 'impossible'],
    [1, 8, 1, 'impossible'], // No single box.
    [1, 15, 2, 'impossible'], // No pair.
    [1, 22, 3, 'impossible'], // No three.
    [2, 4999, 1000, 'impossible'],
    [1, 29, 4, 'not-found'],
    [2, 27_119_999, 1000, 'not-found'],
    [1, 1.5, 9, 'unsupported'],
    [1, NaN, 9, 'unsupported'],
    [1, 6_300_001, 1000, 'unsupported'],
    [1, 100, 0, 'unsupported'],
    [2, 100, 1001, 'unsupported'],
    [2, 100, 2.5, 'unsupported'],
  ] as const)('rejects part %i total %i with %i boxes as %s', (part, total, boxes, kind) => {
    expect(generator.generate(part, { total, boxes }, 1)).toEqual({
      kind,
      error: expect.any(String),
    });
  });
});
