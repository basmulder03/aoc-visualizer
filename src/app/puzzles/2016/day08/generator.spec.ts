import { Part } from '../../puzzle';
import { generator, lettersFor } from './generator';
import { display } from './solver';

function solve(part: Part, input: string): number | string {
  const steps = display(part)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value as number | string;
}

const attempt = (part: Part, values: Record<string, number>, seed = 1) => generator.generate(part, values, seed);

function make(part: Part, values: Record<string, number>, seed = 1): string {
  const result = attempt(part, values, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

const lines = (input: string) => input.split('\n');

describe('2016 day 8 generator', () => {
  it('repeats part 1 for the same seed only', () => {
    const values = { lit: 123, instructions: 150 };
    expect(make(1, values, 5)).toBe(make(1, values, 5));
    expect(make(1, values, 6)).not.toBe(make(1, values, 5));
  });

  it('repeats part 2 for the same seed only', () => {
    expect(make(2, {}, 5)).toBe(make(2, {}, 5));
    expect(make(2, {}, 6)).not.toBe(make(2, {}, 5));
  });

  it.each([2, 3, 150, 500])('part 1 lights every count from 0 to 300 with %i instructions', (instructions) => {
    for (let lit = 0; lit <= 300; lit++) {
      const input = make(1, { lit, instructions }, lit);
      expect(lines(input)).toHaveLength(instructions);
      expect(solve(1, input)).toBe(lit);
    }
  });

  it.each([[0, 1], [1, 1], [300, 1], [299, 2], [47, 150], [53, 150], [251, 150], [251, 500], [48, 1]])(
    'part 1 gives %i with %i instructions for several seeds',
    (lit, instructions) => {
      for (const seed of [0, 1, 7, 4294967295]) {
        const result = attempt(1, { lit, instructions }, seed);
        if ('error' in result) throw new Error(result.error);
        expect(lines(result.input)).toHaveLength(instructions);
        expect(solve(1, result.input)).toBe(lit);
        expect(result.input.length).toBeLessThan(100_000);
      }
    },
  );

  it('looks like an input: starts with a rect and has both kinds of rotation', () => {
    const input = make(1, { lit: 120, instructions: 150 });
    expect(input).toMatch(/^rect \d+x\d+\n/);
    expect(input).toMatch(/rotate row y=\d by \d+/);
    expect(input).toMatch(/rotate column x=\d+ by \d+/);
  });

  it('part 1 mixes rects and rotations instead of ending in a long run of rotations', () => {
    for (const seed of [1, 2, 3]) {
      const all = lines(make(1, { lit: 120, instructions: 150 }, seed));
      const rects = all.filter((line) => line.startsWith('rect')).length;
      expect(rects).toBeGreaterThanOrEqual(30);
      expect(rects).toBeLessThanOrEqual(90);
      let run = 0;
      let longest = 0;
      for (const line of all) {
        run = line.startsWith('rect') ? 0 : run + 1;
        longest = Math.max(longest, run);
      }
      expect(longest).toBeLessThanOrEqual(15);
    }
  });

  it.each([53, 251, 299, 301 - 2])('one instruction cannot light %i pixels, and says so', (lit) => {
    expect(attempt(1, { lit, instructions: 1 })).toEqual({ kind: 'impossible', error: expect.stringMatching(/needs at least 2 instructions/) });
  });

  it('part 2 shows 10 letters from the font, chosen by the seed', () => {
    const words = new Set<string>();
    for (const seed of [0, 1, 2, 3, 4294967295]) {
      const word = lettersFor(seed, 10);
      const input = make(2, {}, seed);
      expect(word).toMatch(/^[A-Z]{10}$/);
      expect(solve(2, input)).toBe(word);
      expect(input.length).toBeLessThan(100_000);
      words.add(word);
    }
    expect(words.size).toBeGreaterThan(3);
  });

  describe('with a word', () => {
    const say = (word: string, seed = 1) => {
      const result = generator.generate(2, {}, seed, { word });
      return 'input' in result ? result.input : result;
    };

    it('shows the word, which is read back exactly', () => {
      for (const word of ['ABCEFGHIJK', 'HI', 'Z']) expect(solve(2, say(word) as string)).toBe(word);
      expect(solve(2, say(' kly ') as string)).toBe('KLY');
    });

    it('repeats for the same word and seed, and works for other seeds', () => {
      expect(say('HELP'.replace('E', 'I'), 4)).toBe(say('HIlP', 4));
      for (const seed of [0, 2, 99]) expect(solve(2, say('OK', seed) as string)).toBe('OK');
    });

    it('gives the old input when empty', () => {
      expect(say('')).toBe(make(2, {}));
      expect(say('  ', 3)).toBe(make(2, {}, 3));
    });

    it('rejects other letters and long words', () => {
      expect(say('AXQ')).toEqual({ kind: 'unsupported', error: expect.stringMatching(/X Q.*not supported/) });
      expect(say('ABCEFGHIJKL')).toEqual({ kind: 'unsupported', error: expect.stringMatching(/only 10 fit/) });
    });
  });

  it.each([
    [1, { lit: -1, instructions: 5 }], [1, { lit: 301, instructions: 5 }], [1, { lit: 1.5, instructions: 5 }],
    [1, { lit: 10, instructions: 0 }], [1, { lit: 10, instructions: 501 }], [1, { lit: NaN, instructions: 5 }],
  ] as const)('rejects part %i with %j as unsupported', (part, values) => {
    expect(attempt(part, values)).toEqual({ kind: 'unsupported', error: expect.any(String) });
  });
});
