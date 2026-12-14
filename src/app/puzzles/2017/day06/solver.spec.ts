import { Part } from '../../puzzle';
import { example } from './example';
import {
  DETAIL_CYCLES,
  MAX_BANKS,
  MAX_BLOCKS,
  SAMPLE,
  reallocation,
} from './solver';

function run(part: Part, input: string) {
  const solver = reallocation(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** Deals block by block and searches a list: slow, but obviously right. */
function naive(start: number[]) {
  const banks = [...start];
  const seen: string[] = [];
  while (!seen.includes(banks.join())) {
    seen.push(banks.join());
    let i = banks.indexOf(Math.max(...banks));
    let blocks = banks[i];
    banks[i] = 0;
    while (blocks--) banks[(i = (i + 1) % banks.length)]++;
  }
  return { cycles: seen.length, loop: seen.length - seen.indexOf(banks.join()) };
}

/** Small made-up counts, the same for the same seed. */
function generated(seed: number, length: number): number[] {
  return Array.from({ length }, () => {
    seed = (seed * 48271) % 2147483647;
    return seed % 12;
  });
}

describe('2017 day 6', () => {
  it('counts the cycles and the loop', () => {
    // 300, 111, 021, 102, 210, 021 again.
    const { steps, answer } = run(1, '3 0 0');
    expect(answer).toBe(5);
    expect(run(2, '3 0 0').answer).toBe(3);
    const cycle = ['record', 'pick', 'take', 'deal'];
    expect(steps.map((s) => s.line)).toEqual([
      'start',
      ...Array(5).fill(cycle).flat(),
      'done',
    ]);
  });

  it('picks the lowest of the fullest banks', () => {
    const { steps } = run(1, '0 2 2');
    expect(steps[2].view.picked).toBe(1);
    expect(steps[4].view.banks).toEqual([1, 0, 3]);
  });

  it('agrees with dealing block by block, sampled or not', () => {
    let longest = 0;
    for (const [seed, length] of [[1, 1], [2, 3], [3, 5], [4, 7], [5, 8], [3, 12]]) {
      const banks = generated(seed, length);
      const { cycles, loop } = naive(banks);
      const { steps, answer } = run(1, banks.join('\t'));
      expect(answer).toBe(cycles);
      expect(run(2, banks.join(' ')).answer).toBe(loop);
      // Start and end, four steps per early cycle, one per sample and one for the last deal.
      let sampled = cycles > DETAIL_CYCLES ? 1 : 0;
      for (let c = DETAIL_CYCLES; c < cycles; c++) if (c % SAMPLE === 0) sampled++;
      expect(steps.length).toBe(4 * Math.min(cycles, DETAIL_CYCLES) + sampled + 2);
      expect(steps.slice(-2).map((s) => s.line)).toEqual(['deal', 'done']);
      longest = Math.max(longest, cycles);
    }
    expect(longest).toBeGreaterThan(2 * SAMPLE);
    expect(run(1, example).answer).toBeGreaterThan(0);
  });

  it('rejects what it cannot use', () => {
    for (const bad of ['a', '1.5', '-1', String(MAX_BLOCKS + 1)])
      expect(() => run(1, bad)).toThrow('whole number');
    expect(() => run(1, ' \n')).toThrow('block counts');
    expect(() => run(1, '1 '.repeat(MAX_BANKS + 1))).toThrow('Too many banks');
    // 3 0 0 takes 5 cycles.
    expect(() => [...reallocation(1, 4)('3 0 0')]).toThrow('after 4 cycles');
  });
});
