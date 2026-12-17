import { Part } from '../../puzzle';
import { generator } from './generator';
import { checksum } from './solver';

function solve(part: Part, input: string): number {
  const steps = checksum(part)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value as number;
}

function attempt(part: Part, answer: number, rows: number, columns: number, seed = 1) {
  return generator.generate(part, { checksum: answer, rows, columns }, seed);
}

function make(part: Part, answer: number, rows: number, columns: number, seed = 1): string {
  const result = attempt(part, answer, rows, columns, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

describe('2017 day 2 generator', () => {
  it.each([1, 2] as const)('repeats part %i for the same seed only', (part) => {
    expect(make(part, 300, 16, 16, 5)).toBe(make(part, 300, 16, 16, 5));
    expect(make(part, 300, 16, 16, 6)).not.toBe(make(part, 300, 16, 16, 5));
  });

  it.each([
    [1, 0, 1, 2], [1, 999_998, 1, 2], [1, 5, 3, 4], [1, 40_000, 16, 16], [1, 0, 16, 16],
    [1, 1_599_968, 16, 16], [1, 777_777, 100, 25], [1, 99_999_800, 100, 25],
    [2, 1, 1, 2], [2, 999_999, 1, 2], [2, 499_999, 1, 3], [2, 3, 3, 4], [2, 100, 16, 16],
    [2, 5000, 16, 16], [2, 7_999_984, 16, 16], [2, 600, 100, 25], [2, 100, 100, 25],
    [2, 499_999, 1, 50],
  ] as const)('part %i gives %i with %i rows of %i columns', (part, answer, rows, columns) => {
    for (const seed of [0, 1, 4294967295]) {
      const input = make(part, answer, rows, columns, seed);
      const table = input.split('\n').map((line) => line.split('\t'));
      expect(table).toHaveLength(rows);
      for (const row of table) expect(row).toHaveLength(columns);
      expect(solve(part, input)).toBe(answer);
    }
  });

  it('looks like a real input: tab separated, mostly 4 digits', () => {
    const input = make(2, 100, 16, 16);
    expect(input).toMatch(/^\d+(\t\d+)*(\n\d+(\t\d+)*)*$/);
    expect(input.match(/\b\d{4}\b/g)!.length).toBeGreaterThan(200);
  });

  it.each([
    [1, 1_000_000, 1, 2, /at most 999998/],
    [2, 2, 3, 4, /at least 3/],
    [2, 1_000_000, 1, 2, /at most 999999/],
    [2, 500_000, 1, 3, /at most 499999/],
  ] as const)('explains why part %i cannot give %i with %i rows of %i columns', (part, answer, rows, columns, message) => {
    expect(attempt(part, answer, rows, columns)).toEqual({ kind: 'impossible', error: expect.stringMatching(message) });
  });

  it.each([
    [1, -1, 4, 4], [1, 1.5, 4, 4], [2, NaN, 4, 4], [1, 10, 0, 4], [1, 10, 101, 4], [1, 10, 4, 1],
    [2, 10, 4, 51], [1, 10, 100, 26], [2, 10, 51, 50], [1, 100_000_000, 100, 2],
  ] as const)('rejects part %i answer %i with %i rows of %i columns as unsupported', (part, answer, rows, columns) => {
    expect(attempt(part, answer, rows, columns)).toEqual({ kind: 'unsupported', error: expect.any(String) });
  });
});
