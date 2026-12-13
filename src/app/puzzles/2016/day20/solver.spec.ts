import { example } from './example';
import { ADDRESSES, blocklist, parse } from './solver';

function run(part: 1 | 2, input: string) {
  const solver = blocklist(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** Independent: every address of a small space, the rest above it blocked. */
function naive(ranges: [number, number][], size: number) {
  const open = Array.from({ length: size }, (_, i) => i).filter(
    (i) => !ranges.some(([lo, hi]) => lo <= i && i <= hi),
  );
  return [open[0] ?? null, open.length];
}

describe('2016 day 20', () => {
  it('knows the example', () => {
    expect(run(1, example).answer).toBe(800_000_000);
    expect(run(2, example).answer).toBe(1_299_999_999);
  });

  it('agrees with testing every address of a small space', () => {
    let seed = 1;
    const random = (below: number) => (seed = (seed * 48271) % 2147483647) % below;
    for (let round = 0; round < 500; round++) {
      const ranges = Array.from({ length: 1 + random(12) }, (): [number, number] => {
        const lo = random(64);
        return [lo, Math.min(63, lo + random(16))];
      });
      const input = [...ranges, [64, ADDRESSES - 1]].map((r) => r.join('-')).join('\n');
      expect([input, run(1, input).answer, run(2, input).answer]).toEqual([input, ...naive(ranges, 64)]);
    }
  });

  it('handles the ends of the address line', () => {
    const all = `0-${ADDRESSES - 1}`;
    expect([run(1, all).answer, run(2, all).answer]).toEqual([null, 0]);
    expect(run(1, all).steps.at(-1)!.line).toBe('none');
    expect([run(1, '1-1').answer, run(2, '1-1').answer]).toEqual([0, ADDRESSES - 1]);
  });

  it.each([
    ['1-2\nx', 'Line 2'],
    ['-1-2', 'Line 1'],
    ['5-4', 'Line 1'],
    [`\n0-${ADDRESSES}`, 'Line 2'],
    ['', 'no ranges'],
    ['1-2\n'.repeat(30_000), 'characters'],
  ])('rejects bad input %#', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });
});
