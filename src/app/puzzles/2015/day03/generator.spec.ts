import { Part } from '../../puzzle';
import { generator } from './generator';
import { DIRECTIONS, deliver } from './solver';

function solve(part: Part, input: string): number {
  const steps = deliver(part)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value as number;
}

function attempt(part: Part, houses: number, moves: number, seed = 1) {
  return generator.generate(part, { houses, moves }, seed);
}

function make(part: Part, houses: number, moves: number, seed = 1): string {
  const result = attempt(part, houses, moves, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

describe('2015 day 3 generator', () => {
  it.each([1, 2] as const)('repeats part %i for the same seed only', (part) => {
    expect(make(part, 300, 800, 5)).toBe(make(part, 300, 800, 5));
    expect(make(part, 300, 800, 6)).not.toBe(make(part, 300, 800, 5));
  });

  it.each([
    [1, 2, 1],
    [1, 2, 2],
    [1, 3, 2],
    [1, 2, 9],
    [1, 5, 9],
    [1, 10, 9],
    [1, 50, 400],
    [1, 400, 400],
    [1, 401, 400],
    [1, 2000, 8000],
    [1, 8001, 8000],
    [1, 10_001, 10_000],
    [1, 2, 8000],
    [2, 2, 1],
    [2, 2, 2],
    [2, 3, 2],
    [2, 2, 9],
    [2, 4, 9],
    [2, 10, 9],
    [2, 50, 400],
    [2, 401, 400],
    [2, 2000, 8000],
    [2, 5000, 8000],
    [2, 8001, 8000],
    [2, 10_001, 10_000],
    [2, 2, 8000],
  ] as const)(
    'part %i gives %i houses with %i moves',
    (part, houses, moves) => {
      for (const seed of [0, 1, 4294967295]) {
        const input = make(part, houses, moves, seed);
        expect(input).toMatch(/^[\^v<>]+$/);
        expect(input).toHaveLength(moves);
        expect(solve(part, input)).toBe(houses);
      }
    },
  );

  it('revisits houses like a real walk when it can', () => {
    const input = make(1, 3000, 8000);
    expect(new Set(input).size).toBe(4);
    expect(input).not.toMatch(/^(\^+|v+|<+|>+)$/);
  });

  it.each([
    [1, 2000, 8000],
    [2, 2000, 8000],
    [1, 300, 800],
    [2, 300, 800],
    [1, 2001, 2000],
    [2, 4001, 4000],
    [2, 5001, 5000],
  ] as const)(
    'part %i with %i houses and %i moves is not dominated by repeats',
    (part, houses, moves) => {
      for (const seed of [1, 2, 3]) {
        const s = make(part, houses, moves, seed);
        for (const arrow of '^v<>')
          expect(
            [...s].filter((c) => c === arrow).length / s.length,
          ).toBeLessThan(0.45);
        for (let p = 1; p <= 8; p++) {
          let same = 0;
          for (let i = p; i < s.length; i++) if (s[i] === s[i - p]) same++;
          expect(same / (s.length - p)).toBeLessThan(0.6);
        }
        const grams = new Map<string, number>();
        for (let i = 0; i + 4 <= s.length; i++)
          grams.set(s.slice(i, i + 4), (grams.get(s.slice(i, i + 4)) ?? 0) + 1);
        expect(Math.max(...grams.values()) / (s.length - 3)).toBeLessThan(0.05);
      }
    },
  );

  it('makes a varied walk when every move reaches a new house', () => {
    for (const seed of [1, 2, 3]) {
      const input = make(1, 2001, 2000, seed);
      expect(new Set(input).size).toBeGreaterThanOrEqual(3);
      expect(solve(1, input)).toBe(2001);
    }
  });

  it('generates all-fresh confined part 2 walks quickly', () => {
    for (const [houses, moves] of [
      [4001, 4000],
      [5001, 5000],
    ]) {
      const start = Date.now();
      for (let seed = 1; seed <= 10; seed++)
        expect(solve(2, make(2, houses, moves, seed))).toBe(houses);
      expect((Date.now() - start) / 10).toBeLessThan(1000);
    }
  });

  it.each([1, 2] as const)(
    'agrees with brute force for part %i on up to 8 moves',
    (part) => {
      const arrows = Object.keys(DIRECTIONS);
      for (let moves = 1; moves <= 8; moves++) {
        const reachable = new Set<number>();
        for (let n = 0; n < 4 ** moves; n++) {
          const position = Array.from({ length: part }, () => [0, 0]);
          const seen = new Set(['0,0']);
          for (
            let i = 0, rest = n;
            i < moves;
            i++, rest = Math.floor(rest / 4)
          ) {
            const p = position[i % part];
            p[0] += DIRECTIONS[arrows[rest % 4]][0];
            p[1] += DIRECTIONS[arrows[rest % 4]][1];
            seen.add(p.join());
          }
          reachable.add(seen.size);
        }
        for (let houses = 1; houses <= moves + 2; houses++) {
          const result = attempt(part, houses, moves);
          expect('input' in result).toBe(reachable.has(houses));
          if ('input' in result) expect(solve(part, result.input)).toBe(houses);
        }
      }
    },
  );

  it.each([
    [1, 10, 8, /8 moves visit at most 9 houses/],
    [2, 3, 1, /1 moves visit at most 2 houses/],
    [1, 1, 5, /at least 2 houses/],
    [2, 1, 5, /at least 2 houses/],
  ] as const)(
    'explains why part %i cannot give %i houses with %i moves',
    (part, houses, moves, message) => {
      expect(attempt(part, houses, moves)).toEqual({
        kind: 'impossible',
        error: expect.stringMatching(message),
      });
    },
  );

  it.each([
    [1, 0, 9],
    [1, 1.5, 9],
    [2, NaN, 9],
    [1, 10, 0],
    [1, 10, 10_001],
    [2, 10, 2.5],
    [1, 10_002, 9_999],
  ] as const)(
    'rejects part %i houses %i with %i moves as unsupported',
    (part, houses, moves) => {
      expect(attempt(part, houses, moves)).toEqual({
        kind: 'unsupported',
        error: expect.any(String),
      });
    },
  );
});
