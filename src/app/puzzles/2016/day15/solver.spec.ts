import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_DISCS, capsule, parse } from './solver';

function run(part: Part, input: string) {
  const solver = capsule(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const lines = (discs: number[][]) =>
  discs.map(([n, p], i) => `Disc #${i + 1} has ${n} positions; at time=0, it is at position ${p}.`).join('\n');

/** Independent: every time in turn, up to the product of the sizes, after which all repeats. */
function reference(discs: number[][]) {
  const period = discs.reduce((all, [n]) => all * n, 1);
  for (let t = 0; t < period; t++) if (discs.every(([n, p], i) => (p + t + i + 1) % n === 0)) return t;
  return undefined;
}

describe('2016 day 15', () => {
  it('knows the example', () => {
    expect(run(1, example).answer).toBe(16566);
    expect(run(2, example).answer).toBe(248616);
  });

  it('moves the time by the lcm of the discs lined up', () => {
    const { steps, answer } = run(1, lines([[4, 0], [6, 3]]));
    expect(answer).toBe(7);
    expect(steps.map((s) => s.line)).toEqual(['start', 'wait', 'wait', 'wait', 'align', 'wait', 'align', 'done']);
    expect(steps.at(-1)!.view.step).toBe(12);
  });

  it('agrees with trying every time, also when sizes share factors', () => {
    let seed = 15;
    const random = (n: number) => (seed = (seed * 1664525 + 1013904223) >>> 0) % 65536 % n;
    let solved = 0;
    let impossible = 0;
    for (let k = 0; k < 1000; k++) {
      const discs = Array.from({ length: 1 + random(4) }, () => {
        const n = 1 + random(12);
        return [n, random(n)];
      });
      for (const part of [1, 2] as const) {
        const expected = reference(part === 1 ? discs : [...discs, [11, 0]]);
        if (expected === undefined) {
          expect(() => run(part, lines(discs))).toThrow('No time lines up');
          impossible++;
        } else {
          expect([discs, run(part, lines(discs)).answer]).toEqual([discs, expected]);
          solved++;
        }
      }
    }
    expect(Math.min(solved, impossible)).toBeGreaterThan(200);
  });

  it('stops times that outgrow exactness', () => {
    const primes = [997, 991, 983, 977, 971, 967];
    expect(() => run(1, lines(primes.map((n) => [n, 0])))).toThrow('2^53');
  });

  it.each([
    ['', 'no discs'],
    ['Disc 1', 'Line 1 does not describe a disc'],
    [lines([[5, 1]]).replace('#1', '#2'), 'about disc #1'],
    [lines([[0, 0]]), '1 to 1000 positions'],
    [lines([[1e15, 0]]), '1 to 1000 positions'],
    [lines([[5, 5]]), 'outside'],
    [lines(Array(MAX_DISCS + 1).fill([2, 0])), 'at most'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });
});
