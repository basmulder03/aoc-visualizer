import { hex, md5 } from '../../../shared/algorithms/md5';
import { generator, search } from './generator';
import { mine } from './solver';

function digest(text: string) {
  const bytes = new TextEncoder().encode(text);
  const state = new Int32Array(4);
  md5(bytes, bytes.length, state);
  return hex(state);
}

function key(n: number, zeros: number, seed: number): string {
  const result = search(n, zeros, 2_000_000, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

describe('2015 day 4 generator', () => {
  it('repeats a result for the same seed only', () => {
    expect(key(500, 2, 5)).toBe(key(500, 2, 5));
    expect(key(500, 2, 6)).not.toBe(key(500, 2, 5));
  });

  it('makes a part 1 key that the solver answers with the wanted number', () => {
    // Seed 0 is one that finds its key quickly.
    const result = generator.generate(1, { answer: 1000 }, 0);
    if (!('input' in result)) throw new Error(result.error);
    expect(result.input).toMatch(/^[a-z]{8}$/);
    const steps = mine(1)(result.input);
    let next = steps.next();
    while (!next.done) next = steps.next();
    expect(next.value).toBe(1000);
  });

  // Fewer zeros than the parts ask for, to keep it quick.
  it.each([
    [1, 2],
    [10, 2],
    [1000, 2],
    [100, 3],
    [10_000, 3],
  ])('gives a key whose first hit is %i, at %i zeros', (n, zeros) => {
    const found = key(n, zeros, 1);
    const hits = (m: number) => digest(`${found}${m}`).startsWith('0'.repeat(zeros));
    expect(hits(n)).toBe(true);
    for (let m = 1; m < n; m++) expect(hits(m)).toBe(false);
  });

  it.each([1000, 1_000_000])('gives up on %i at the bound, suggesting another seed', (n) => {
    expect(search(n, 6, 5000, 1)).toEqual({
      kind: 'not-found',
      error: 'No key found within 5,000 hashes. Try another seed.',
    });
  });

  it.each([
    [0, 'impossible'],
    [-5, 'impossible'],
    [1.5, 'unsupported'],
    [NaN, 'unsupported'],
    [1_000_001, 'unsupported'],
  ] as const)('rejects answer %d as %s', (answer, kind) => {
    for (const part of [1, 2] as const) {
      expect(generator.generate(part, { answer }, 1)).toEqual({ kind, error: expect.any(String) });
    }
  });
});
