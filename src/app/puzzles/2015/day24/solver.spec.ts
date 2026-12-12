import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_CANDIDATE_STEPS, MAX_PACKAGES, balance, parse, split } from './solver';

function run(part: Part, input: string) {
  const solver = balance(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
const answer = (weights: number[], part: Part = 1) => run(part, weights.join('\n')).answer;

/** Independent: every subset by bitmask, the rest checked by trying every subset again. */
function reference(weights: number[], groups: number): bigint | null {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total % groups) return null;
  const target = total / groups;
  const full = (1 << weights.length) - 1;
  const sum = (mask: number) => weights.reduce((s, w, i) => s + (mask & (1 << i) ? w : 0), 0);
  const splits = (mask: number, count: number): boolean => {
    if (count === 1) return sum(mask) === target;
    for (let sub = mask; sub > 0; sub = (sub - 1) & mask) if (sum(sub) === target && splits(mask ^ sub, count - 1)) return true;
    return false;
  };
  let best: { size: number; product: bigint } | undefined;
  for (let mask = 1; mask <= full; mask++) {
    if (sum(mask) !== target || !splits(full ^ mask, groups - 1)) continue;
    const size = weights.filter((_, i) => mask & (1 << i)).length;
    const product = weights.reduce((p, w, i) => (mask & (1 << i) ? p * BigInt(w) : p), 1n);
    if (!best || size < best.size || (size === best.size && product < best.product)) best = { size, product };
  }
  return best?.product ?? null;
}

/** A candidate (part 1) fails the check before one passes. */
const unsplit = '4\n15\n13\n3\n14\n12\n10\n19\n18';

function random(seed: number) {
  return (n: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) % n;
  };
}

describe('2015 day 24', () => {
  it('knows the example', () => {
    expect(run(1, example).answer).toBe(1260);
    expect(run(2, example).answer).toBe(252);
    expect(reference(parse(example), 3)).toBe(1260n);
    expect(reference(parse(example), 4)).toBe(252n);
  });

  it.each([
    ['ten mixed weights', [3, 4, 5, 8, 9, 12, 13, 15, 16, 23], 299, 92],
    ['a package equal to the target', [20, 7, 13, 8, 12], 20, null],
    ['equal weights', Array(12).fill(5), 625, 125],
    ['a group of four weights', [10, 10, 10, 10, 3, 3, 3, 3, 3, 3, 3, 3], null, 90],
    ['a total that does not divide', [1, 2, 4], null, null],
    ['groups that cannot be made', [1, 9, 11, 7, 6, 2], null, null],
    ['a single package', [5], null, null],
  ])('answers %s', (_, weights, one, two) => {
    expect(answer(weights, 1)).toBe(one);
    expect(answer(weights, 2)).toBe(two);
  });

  it('returns the product as text past 2^53', () => {
    // 18 weights from 9000, six packages of about 9008 per group: a product near 10^23.
    const result = answer(Array.from({ length: 18 }, (_, i) => 9000 + i), 1);
    expect(typeof result).toBe('string');
    expect(String(result)).toMatch(/^\d{16,}$/);
  });

  it('chooses the fewest packages before the smallest product', () => {
    // Target 24: 16 7 1 has product 112 and splits the rest, but two packages (16 8, product 128) beat three.
    expect(answer([2, 14, 5, 7, 1, 8, 10, 9, 16], 1)).toBe(128);
  });

  it('splits the rest into equal groups', () => {
    expect(split([9, 9, 8], 2, 13)).toBeNull();
    const groups = split([5, 5, 4, 3, 3, 2, 2, 2, 2, 1, 1], 3, 10)!;
    expect(groups.map((g) => g.reduce((a, b) => a + b, 0))).toEqual([10, 10, 10]);
    expect(groups.flat().sort()).toEqual([5, 5, 4, 3, 3, 2, 2, 2, 2, 1, 1].sort());
  });

  it('agrees with a brute force on random lists, duplicates included', () => {
    const r = random(24);
    for (let n = 0; n < 150; n++) {
      const weights = Array.from({ length: 4 + r(8) }, () => 1 + r(9));
      const k = n % 2 ? 4 : 3;
      const expected = reference(weights, k);
      const got = answer(weights, k === 3 ? 1 : 2);
      expect(got === null ? null : BigInt(got), weights.join()).toBe(expected);
    }
  });

  it('is fast on a real-size list of 28 weights', () => {
    const weights = [20, 2, 3, 5, 7, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107];
    const started = performance.now();
    const one = answer(weights, 1);
    const two = answer(weights, 2);
    expect(performance.now() - started).toBeLessThan(5000);
    expect(typeof one).toBe('number');
    expect(typeof two).toBe('number');
  });

  it('yields start, size, candidate, check, best and found steps', () => {
    const { steps } = run(1, unsplit);
    const lines = steps.map((s) => s.line);
    expect(lines[0]).toBe('start');
    expect(lines.at(-1)).toBe('found');
    expect(new Set(lines)).toEqual(new Set(['start', 'size', 'candidate', 'check', 'best', 'found']));
    expect(steps.filter((s) => s.line === 'size').map((s) => s.vars['size'])).toEqual([1, 2, 3]);
    expect(steps.filter((s) => s.line === 'check').some((s) => s.vars['splits'] === 'no')).toBe(true);
    expect(steps.at(-1)!.view.bestProduct).toBe('810');
  });

  it('yields impossible and none steps', () => {
    expect(run(1, '1\n2\n4').steps.map((s) => s.line)).toEqual(['start', 'impossible']);
    expect(run(1, '1\n2\n9').steps.map((s) => s.line)).toEqual(['start', 'impossible']);
    expect(run(1, '1\n9\n11\n7\n6\n2').steps.at(-1)!.line).toBe('none');
  });

  it('does not check a candidate that cannot beat the best', () => {
    const { steps } = run(2, example);
    expect(steps.filter((s) => s.line === 'candidate').length).toBe(2);
    expect(steps.filter((s) => s.line === 'check').length).toBe(1);
  });

  it('keeps the steps bounded on many candidates', () => {
    // Four packages over half a group cannot go into three groups, so every candidate fails its check.
    const weights = [101, 102, 103, 105, ...Array.from({ length: 18 }, (_, i) => i + 1)];
    const { steps } = run(1, weights.join('\n'));
    expect(steps.at(-1)!.view.candidates).toBeGreaterThan(MAX_CANDIDATE_STEPS);
    expect(steps.filter((s) => s.line === 'candidate').length).toBe(MAX_CANDIDATE_STEPS);
  });

  it('keeps the steps bounded when no candidate splits the rest', () => {
    // Four packages over half a group cannot go into three groups.
    const weights = [111, 112, 113, 114, ...Array.from({ length: 20 }, (_, i) => i + 1)];
    const { steps, answer } = run(1, weights.join('\n'));
    expect(answer).toBeNull();
    expect(steps.at(-1)!.view.checks).toBeGreaterThan(MAX_CANDIDATE_STEPS);
    expect(steps.length).toBeLessThan(2 * MAX_CANDIDATE_STEPS + 100);
  });

  it('is deterministic', () => {
    expect(run(1, example).steps).toEqual(run(1, example).steps);
  });

  it('reads blank lines and Windows line ends', () => {
    expect(parse('\n 3\r\n\n 4 \n')).toEqual([3, 4]);
  });

  it.each([
    ['', 'no packages'],
    ['3\nx', '"x" is not a whole weight'],
    ['3\n-4', 'is not a whole weight'],
    ['3\n0', 'must be from 1'],
    ['3\n10001', 'must be from 1'],
    ['2.5', 'is not a whole weight'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });

  it('rejects too many packages', () => {
    expect(() => parse('1\n'.repeat(MAX_PACKAGES))).not.toThrow();
    expect(() => parse('1\n'.repeat(MAX_PACKAGES + 1))).toThrow('at most');
  });
});
