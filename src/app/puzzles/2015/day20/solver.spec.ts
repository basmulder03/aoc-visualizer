import { Part } from '../../puzzle';
import { example } from './example';
import { BATCHES, MAX_TARGET, parse, presents } from './solver';

function run(part: Part, input: string) {
  const solver = presents(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
const answer = (part: Part, target: number) => run(part, String(target)).answer;

/** Presents at a house by its divisors: elf d visits it when house / d is within the elf's reach. */
function brute(part: Part, house: number): number {
  let total = 0;
  const add = (d: number) => {
    if (part === 1 || house / d <= 50) total += (part === 1 ? 10 : 11) * d;
  };
  for (let d = 1; d * d <= house; d++) {
    if (house % d) continue;
    add(d);
    if (d * d !== house) add(house / d);
  }
  return total;
}
/** The lowest house reaching the target, counting from house 1 with no upper bound. */
const first = (part: Part, target: number) => {
  let house = 1;
  while (brute(part, house) < target) house++;
  return house;
};

/** An independent full sieve over `size` houses, all elves, and then a scan from house 1. */
function fullSieve(part: Part, target: number, size: number) {
  const totals = new Float64Array(size + 1);
  for (let elf = 1; elf <= size; elf++) {
    const last = part === 1 ? size : Math.min(size, 50 * elf);
    for (let house = elf; house <= last; house += elf) totals[house] += (part === 1 ? 10 : 11) * elf;
  }
  return totals.findIndex((total, house) => house > 0 && total >= target);
}

describe('2015 day 20', () => {
  // Made-up targets with the numbers of the reference solution (the user's Python, run on them).
  it.each([
    [1234, 48, 48],
    [100_000, 3120, 2880],
    [1_500_000, 40320, 37800],
  ])('agrees with the reference on %i', (target, one, two) => {
    expect(answer(1, target)).toBe(one);
    expect(answer(2, target)).toBe(two);
  });

  it('knows the example', () => {
    expect(run(1, example).answer).toBe(20);
    expect(run(2, example).answer).toBe(18);
  });

  it.each([1, 2] as const)('matches the divisor sums for every target from 1 to 2000, part %i', (part) => {
    for (let target = 1; target <= 2000; target++) expect(answer(part, target)).toBe(first(part, target));
  });

  it.each([1, 2] as const)('matches the divisor sums on larger targets, part %i', (part) => {
    for (const target of [2_001, 9_999, 10_000, 12_345, 54_321, 99_999, 100_001, 654_321, 999_999]) {
      expect(answer(part, target)).toBe(first(part, target));
    }
  });

  it.each([1, 2] as const)('matches a full sieve on a mid-size target, part %i', (part) => {
    const target = 7_654_321;
    expect(answer(part, target)).toBe(fullSieve(part, target, Math.ceil(target / 10)));
  });

  it('handles the smallest targets and the edges of a house', () => {
    expect(answer(1, 1)).toBe(1);
    expect(answer(2, 1)).toBe(1);
    expect(answer(1, 10)).toBe(1); // house 1 gets 10 from elf 1
    expect(answer(1, 11)).toBe(2); // house 2 gets 10 + 20
    expect(answer(2, 11)).toBe(1);
    expect(answer(2, 12)).toBe(2);
  });

  it('parts differ once an elf stops after 50 houses', () => {
    expect(answer(1, 100_000)).not.toBe(answer(2, 100_000));
  });

  it('finishes a real-size target in a few steps and a few seconds', () => {
    for (const part of [1, 2] as const) {
      const start = performance.now();
      const { steps, answer: house } = run(part, '36000000');
      expect(performance.now() - start).toBeLessThan(5000);
      expect(steps.length).toBeLessThanOrEqual(2 * BATCHES + 2);
      expect(steps.length).toBeGreaterThan(5);
      expect(house).toBe(part === 1 ? 831600 : 884520);
      expect(steps.at(-1)!.line).toBe('found');
    }
  });

  it('steps by pseudocode line name and only carries small views', () => {
    const { steps } = run(1, example);
    expect(steps[0]).toMatchObject({ line: 'start', vars: { target: 400, limit: 40 } });
    expect(steps.map((s) => s.line).slice(1, 5)).toEqual(['sieve', 'check', 'sieve', 'check']);
    expect(steps[1].view).toMatchObject({ lo: 1, hi: 1, checked: 0, window: [10] });
    expect(steps[2].view).toMatchObject({ checked: 1, best: 10, bestHouse: 1 });
    const last = steps.at(-1)!;
    expect(last.view).toMatchObject({ found: 20, best: 420, bestHouse: 20 });
    expect(last.view.window).toHaveLength(10);
    expect(last.vars).toEqual({ house: 20, presents: 420 });
    for (const { view } of steps) expect(view.window.length).toBeLessThanOrEqual(10);
  });

  it('is deterministic', () => {
    expect(run(2, '5000')).toEqual(run(2, '5000'));
  });

  it('tolerates spaces and a newline', () => {
    expect(parse(' 400\r\n')).toBe(400);
  });

  it.each([
    ['', 'The input has no target'],
    ['abc', 'The input is not a whole number: "abc"'],
    ['12.5', 'The input is not a whole number'],
    ['-5', 'The input is not a whole number'],
    ['1e6', 'The input is not a whole number'],
    ['0', 'The target must be from 1 to 200000000'],
    [String(MAX_TARGET + 1), 'The target must be from 1 to 200000000'],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
