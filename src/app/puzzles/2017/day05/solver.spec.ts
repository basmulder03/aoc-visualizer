import { Part } from '../../puzzle';
import { example } from './example';
import { DETAIL_JUMPS, MAX_LINES, MAX_OFFSET, SAMPLE, jumpList } from './solver';

function run(part: Part, input: string) {
  const solver = jumpList(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

function naive(part: Part, list: number[]): number {
  let jumps = 0;
  for (let i = 0; i >= 0 && i < list.length; jumps++) {
    const offset = list[i];
    list[i] += part === 2 && offset >= 3 ? -1 : 1;
    i += offset;
  }
  return jumps;
}

/** A small made-up list, the same for the same seed. */
function generated(seed: number, length: number): number[] {
  return Array.from({ length }, () => {
    seed = (seed * 48271) % 2147483647;
    return (seed % 9) - 6;
  });
}

/** A list of 200 offsets, mostly negative, with a seeded generator, so that a run reaches sampled steps. */
function sawtooth(): number[] {
  let seed = 1;
  return Array.from({ length: 200 }, (_, i) => {
    seed = (seed * 48271) % 2147483647;
    return i % 7 ? -(seed % (i + 1)) : seed % 3;
  });
}

describe('2017 day 5', () => {
  it('follows the jumps and changes each offset used', () => {
    // 1 -> index 1 (now 2), -1 -> index 0, 2 -> out.
    const { steps, answer } = run(1, '1\n-1');
    expect(answer).toBe(3);
    expect(steps.map((s) => s.line)).toEqual([
      'start',
      ...['read', 'raise', 'jump', 'read', 'raise', 'jump', 'read', 'raise', 'jump'],
      'done',
    ]);
  });

  it('lowers an offset of 3 or more in part 2 only', () => {
    expect(run(1, '3\n0\n0\n-3').answer).toBe(3);
    expect(run(2, '3\n0\n0\n-3').steps.map((s) => s.line)).toContain('lower');
    expect(run(2, '3\n0\n0\n-3').answer).toBe(naive(2, [3, 0, 0, -3]));
  });

  it('leaves before the start and skips blank lines', () => {
    const { steps, answer } = run(1, '\r\n -1 \r\n\r\n');
    expect(answer).toBe(1);
    expect(steps.at(-1)!.view.at).toBe(-1);
  });

  it.each([1, 2] as const)('agrees with a plain loop in part %i, sampled or not', (part) => {
    const lists = [
      ...[[1, 5], [2, 12], [3, 40], [4, 200]].map(([seed, length]) => generated(seed, length)),
      sawtooth(),
    ];
    for (const list of lists) {
      const input = list.join('\n');
      const { steps, answer } = run(part, input);
      const jumps = naive(part, list);
      expect(answer).toBe(jumps);
      // Three steps for each of the first jumps, one for each sample taken before the pointer leaves, start and done.
      const sampled = Math.max(0, Math.floor((jumps - 1) / SAMPLE[part]));
      expect(steps.length).toBe(3 * Math.min(jumps, DETAIL_JUMPS) + sampled + 2);
    }
    expect(run(part, example).answer).toBeGreaterThan(0);
  });

  it('rejects what it cannot use', () => {
    for (const bad of ['a', '1.5', '1 2', '+1', String(MAX_OFFSET + 1)])
      expect(() => run(1, bad)).toThrow('whole number');
    expect(() => run(1, ' \n')).toThrow('one number per line');
    expect(() => run(1, '0\n'.repeat(MAX_LINES + 1))).toThrow('too long');
  });
});
