import { Part } from '../../puzzle';
import { generator } from './generator';
import { matching } from './solver';

function solve(part: Part, input: string): number {
  const steps = matching(part)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value as number;
}

function attempt(part: Part, sum: number, digits: number, seed = 1) {
  return generator.generate(part, { sum, digits }, seed);
}

function make(part: Part, sum: number, digits: number, seed = 1): string {
  const result = attempt(part, sum, digits, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

describe('2017 day 1 generator', () => {
  it.each([1, 2] as const)('repeats part %i for the same seed only', (part) => {
    expect(make(part, 90, 40, 5)).toBe(make(part, 90, 40, 5));
    expect(make(part, 90, 40, 6)).not.toBe(make(part, 90, 40, 5));
  });

  it.each([
    [1, 0, 1], [1, 7, 1], [1, 9, 1], [1, 0, 2], [1, 8, 2], [1, 18, 2], [1, 0, 3], [1, 9, 3],
    [1, 12, 3], [1, 27, 3], [1, 0, 4], [1, 18, 4], [1, 36, 4], [1, 40, 10],
    [1, 72, 10], [1, 72, 10], [1, 90, 10], [1, 0, 2000], [1, 1234, 2000], [1, 3000, 2000],
    [1, 17_982, 2000], [1, 18_000, 2000], [1, 45_000, 5000], [1, 44_982, 5000],
    [2, 0, 2], [2, 18, 2], [2, 8, 4], [2, 36, 4], [2, 60, 10], [2, 90, 10], [2, 0, 2000],
    [2, 1234, 2000], [2, 9000, 2000], [2, 17_998, 2000], [2, 18_000, 2000], [2, 45_000, 5000],
  ] as const)('part %i gives %i with %i digits', (part, sum, digits) => {
    for (const seed of [0, 1, 4294967295]) {
      const input = make(part, sum, digits, seed);
      expect(input).toMatch(/^\d+$/);
      expect(input).toHaveLength(digits);
      expect(solve(part, input)).toBe(sum);
    }
  });

  it('does not repeat digits where it is not needed', () => {
    const input = make(1, 200, 2000);
    expect(input.match(/(\d)\1\1/g) ?? []).toHaveLength(0);
    expect(new Set(input).size).toBeGreaterThan(5);
  });

  it.each([1, 2] as const)('agrees with brute force for part %i on up to 6 digits', (part) => {
    for (let digits = 1; digits <= 6; digits++) {
      const reachable = new Set<number>();
      for (let n = 0; n < 10 ** digits; n++) {
        const text = String(n).padStart(digits, '0');
        const offset = part === 1 ? 1 : digits / 2;
        let total = 0;
        for (let i = 0; i < digits; i++) {
          if (text[i] === text[(i + offset) % digits]) total += +text[i];
        }
        if (part === 1 || digits % 2 === 0) reachable.add(total);
      }
      for (let sum = 0; sum <= 9 * digits; sum++) {
        const result = attempt(part, sum, digits);
        expect('input' in result).toBe(reachable.has(sum));
        if ('input' in result) expect(solve(part, result.input)).toBe(sum);
      }
    }
  });

  it.each([
    [1, 11, 2, /multiple of 2/],
    [1, 46, 5, /more than 45/],
    [1, 29, 4, /multiple of 4/],
    [2, 8, 3, /even number of digits/],
    [2, 7, 4, /must be even/],
    [2, 41, 4, /more than 36/],
  ] as const)('explains why part %i cannot give %i with %i digits', (part, sum, digits, message) => {
    expect(attempt(part, sum, digits)).toEqual({ kind: 'impossible', error: expect.stringMatching(message) });
  });

  it.each([
    [1, -1, 9], [1, 1.5, 9], [2, NaN, 9], [1, 10, 0], [1, 10, 5001], [2, 10, 2.5], [1, 45_001, 9],
  ] as const)('rejects part %i sum %i with %i digits as unsupported', (part, sum, digits) => {
    expect(attempt(part, sum, digits)).toEqual({ kind: 'unsupported', error: expect.any(String) });
  });
});
