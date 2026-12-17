import { Part } from '../../puzzle';
import { example } from './example';
import { duel, FACTOR_A, FACTOR_B, MODULUS } from './solver';

function run(part: Part, input: string, pairs?: number) {
  const solver = duel(part, pairs)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The example at full size, run once per part: it is tens of millions of pairs. */
const fullRuns = new Map<Part, ReturnType<typeof run>>();
const full = (part: Part) => fullRuns.get(part) ?? (fullRuns.set(part, run(part, example)), fullRuns.get(part)!);

const text = (a: number, b: number) => `Generator A starts at ${a}\nGenerator B starts at ${b}`;

/** The plain way, with BigInt so that nothing depends on the size of the products. */
function reference(part: Part, a: number, b: number, pairs: number): number {
  let [x, y, matches] = [BigInt(a), BigInt(b), 0];
  const m = BigInt(MODULUS);
  for (let i = 0; i < pairs; i++) {
    do x = (x * BigInt(FACTOR_A)) % m; while (part === 2 && x % 4n !== 0n);
    do y = (y * BigInt(FACTOR_B)) % m; while (part === 2 && y % 8n !== 0n);
    if ((x & 0xffffn) === (y & 0xffffn)) matches++;
  }
  return matches;
}

describe('2017 day 15', () => {
  /** Made-up start numbers and pair counts, answers from an independent Python solution. */
  it.each([
    [512, 877, 1_000_000, 12, 200_000, 8],
    [1, 1, 300_000, 3, 60_000, 3],
    [2147483646, 12345, 500_000, 3, 100_000, 5],
    [777, 31337, 1_000_000, 12, 200_000, 5],
    [65536, 99, 200_000, 4, 40_000, 2],
  ])('agrees with the other solution on %i and %i', (a, b, n1, one, n2, two) => {
    expect(run(1, text(a, b), n1).answer).toBe(one);
    expect(run(2, text(a, b), n2).answer).toBe(two);
  });

  it.each([1, 2] as const)('agrees with a plain BigInt loop in part %i', (part) => {
    for (const [a, b, pairs] of [[9, 4, 70_000], [123456, 654321, 50_000], [20, 30, 7]] as const) {
      expect(run(part, text(a, b), pairs).answer).toBe(reference(part, a, b, pairs));
    }
  });

  it('solves the example at full size in good time', { timeout: 15_000 }, () => {
    const start = performance.now();
    expect(full(1).answer).toBe(601);
    expect(full(2).answer).toBe(285);
    expect(performance.now() - start).toBeLessThan(5000);
  });

  it('reads the last number of each line and ignores blank lines', () => {
    expect(run(1, `\n  start A: 512 \r\n\r\n B begins with 877\n`, 1000).answer).toBe(
      run(1, example, 1000).answer,
    );
  });

  it('keeps the number of steps modest', () => {
    expect(full(1).steps.length).toBeLessThan(400);
    expect(full(2).steps.length).toBeLessThan(400);
  });

  it('refers to lines of the pseudocode that exist', () => {
    const lines = (part: Part) => new Set(run(part, example, 100_000).steps.map((s) => s.line));
    expect(lines(1)).toEqual(new Set(['start', 'genA', 'genB', 'compare', 'done']));
    expect(lines(2)).toEqual(
      new Set(['start', 'genA', 'skipA', 'genB', 'skipB', 'compare', 'done']),
    );
  });

  it('says what is wrong with the input', () => {
    expect(() => run(1, '')).toThrow('two lines');
    expect(() => run(1, 'Generator A starts at 5')).toThrow('two lines');
    expect(() => run(1, 'a 5\nb x')).toThrow('Line 2 has no start number');
    expect(() => run(1, 'a 0\nb 7')).toThrow('from 1 to');
    expect(() => run(2, `a 5\nb ${MODULUS}`)).toThrow('from 1 to');
  });
});
