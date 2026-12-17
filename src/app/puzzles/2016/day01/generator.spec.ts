import { Part } from '../../puzzle';
import { generator } from './generator';
import { HEADINGS, turned, walk } from './solver';

function solve(part: Part, input: string): number | null {
  const steps = walk(part)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value as number | null;
}

function attempt(part: Part, distance: number, instructions: number, seed = 1) {
  return generator.generate(part, { distance, instructions }, seed);
}

function make(part: Part, distance: number, instructions: number, seed = 1): string {
  const result = attempt(part, distance, instructions, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

describe('2016 day 1 generator', () => {
  it.each([1, 2] as const)('repeats part %i for the same seed only', (part) => {
    expect(make(part, 300, 100, 5)).toBe(make(part, 300, 100, 5));
    expect(make(part, 300, 100, 6)).not.toBe(make(part, 300, 100, 5));
  });

  it.each([
    [1, 1, 1], [1, 7, 1], [1, 2, 2], [1, 9, 2], [1, 1, 3], [1, 0, 4], [1, 1, 4], [1, 0, 5],
    [1, 0, 100], [1, 1, 100], [1, 250, 100], [1, 100_000, 100], [1, 100_000, 1], [1, 0, 1000],
    [1, 99_999, 1000], [1, 5, 1000],
    [2, 0, 4], [2, 1, 4], [2, 2, 5], [2, 0, 100], [2, 1, 100], [2, 250, 100], [2, 100_000, 100],
    [2, 100_000, 4], [2, 0, 1000], [2, 54_321, 1000],
  ] as const)('part %i gives %i with %i instructions', (part, distance, count) => {
    for (const seed of [0, 1, 4294967295]) {
      const input = make(part, distance, count, seed);
      expect(input.split(', ')).toHaveLength(count);
      expect(input).toMatch(/^[LR]\d+(, [LR]\d+)*$/);
      expect(solve(part, input)).toBe(distance);
    }
  });

  it.each([[250, 100], [5000, 100], [300, 200]])('part 2 with %i and %i looks like a walk', (distance, count) => {
    for (const seed of [1, 2, 3]) {
      const text = make(2, distance, count, seed).split(', ');
      const common = Math.max(...[...new Set(text)].map((token) => text.filter((t) => t === token).length));
      expect(common).toBeLessThan(count * 0.15);
      const lefts = text.filter((token) => token[0] === 'L').length / count;
      expect(lefts).toBeGreaterThan(0.3);
      expect(lefts).toBeLessThan(0.7);
      expect(solve(2, text.join(', '))).toBe(distance);
      // The first block visited twice comes late, so it is not a loop at the start.
      const visited = new Set(['0,0']);
      let [x, y, heading, index] = [0, 0, 0, -1];
      for (let i = 0; i < count && index < 0; i++) {
        heading = turned(heading, text[i][0] as 'L' | 'R');
        for (let b = +text[i].slice(1); b > 0 && index < 0; b--) {
          x += HEADINGS[heading][0];
          y += HEADINGS[heading][1];
          if (visited.has(`${x},${y}`)) index = i;
          visited.add(`${x},${y}`);
        }
      }
      expect(index).toBeGreaterThanOrEqual(count / 2);
    }
  });

  it('looks like a real input when it can', () => {
    const input = make(1, 250, 100);
    expect(input).toMatch(/L/);
    expect(input).toMatch(/R/);
  });

  it.each([1, 2] as const)('agrees with brute force for part %i on up to 4 instructions', (part) => {
    for (let count = 1; count <= 4; count++) {
      const reachable = new Set<number | null>();
      // Each instruction: a turn and 1 to 4 blocks.
      for (let n = 0; n < 8 ** count; n++) {
        const text: string[] = [];
        for (let i = 0, rest = n; i < count; i++, rest >>= 3) text.push('LR'[rest & 1] + (1 + (rest >> 1 & 3)));
        reachable.add(solve(part, text.join(', ')));
      }
      for (let distance = 0; distance <= 3; distance++) {
        const result = attempt(part, distance, count);
        expect('input' in result).toBe(reachable.has(distance));
        if ('input' in result) expect(solve(part, result.input)).toBe(distance);
      }
    }
  });

  it.each([
    [1, 0, 1, /at least 1 block/],
    [1, 1, 2, /at least 2 blocks/],
    [1, 0, 2, /at least 2 blocks/],
    [1, 0, 3, /at least 4/],
    [2, 5, 3, /at least 4 instructions/],
    [2, 0, 1, /at least 4 instructions/],
  ] as const)('explains why part %i cannot give %i with %i instructions', (part, distance, count, message) => {
    expect(attempt(part, distance, count)).toEqual({ kind: 'impossible', error: expect.stringMatching(message) });
  });

  it.each([
    [1, -1, 9], [1, 1.5, 9], [2, NaN, 9], [1, 100_001, 9], [1, 10, 0], [1, 10, 1001], [2, 10, 2.5],
  ] as const)('rejects part %i distance %i with %i instructions as unsupported', (part, distance, count) => {
    expect(attempt(part, distance, count)).toEqual({ kind: 'unsupported', error: expect.any(String) });
  });
});
