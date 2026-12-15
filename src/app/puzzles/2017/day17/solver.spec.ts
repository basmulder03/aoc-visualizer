import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_STEP, spinlock } from './solver';

function run(part: Part, input: string, rounds?: number) {
  const solver = spinlock(part, rounds)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The plain way for part 1: a real array, with splice. */
function plain1(size: number): number {
  const ring = [0];
  let pos = 0;
  for (let i = 1; i <= 2017; i++) {
    pos = ((pos + size) % ring.length) + 1;
    ring.splice(pos, 0, i);
  }
  return ring[(ring.indexOf(2017) + 1) % ring.length];
}

/** The plain way for part 2: every insert, remembering only what lands at place 1. */
function plain2(size: number, rounds: number): number {
  let pos = 0;
  let after = 0;
  for (let i = 1; i <= rounds; i++) {
    pos = ((pos + size) % i) + 1;
    if (pos === 1) after = i;
  }
  return after;
}

describe('2017 day 17', () => {
  /** Made-up step sizes, answers from an independent Python solution. */
  it.each([
    [0, 0, null],
    [1, 504, null],
    [7, 208, null],
    [11, 297, 4548585],
    [54, 1061, null],
    [293, 133, 43391945],
    [1_000_000, 573, 29209200],
  ])('agrees with the other solution on %i', { timeout: 15_000 }, (size, one, two) => {
    expect(run(1, String(size)).answer).toBe(one);
    if (two !== null) expect(run(2, String(size)).answer).toBe(two);
  });

  it('solves the example', () => {
    expect(run(1, example).answer).toBe(297);
    expect(run(2, example).answer).toBe(4548585);
  });

  it('agrees with an array and splice in part 1', () => {
    for (const size of [0, 1, 2, 3, 11, 50, 99, 300, 2016, 2017, 5000]) {
      expect(run(1, String(size)).answer).toBe(plain1(size));
    }
  });

  it('agrees with inserting every value in part 2', () => {
    for (const size of [0, 1, 2, 3, 4, 5, 7, 11, 12, 29, 100, 333, 2000]) {
      for (const rounds of [1, 2, 3, 10, 57, 500, 1234, 3000]) {
        expect(run(2, String(size), rounds).answer).toBe(plain2(size, rounds));
      }
    }
    expect(run(2, '11', 0).answer).toBe(-1);
  });

  it('reads spaces and a newline round the number', () => {
    expect(run(1, ' 11\n').answer).toBe(297);
  });

  it('jumps over inserts, so a wrap is visited for many inserts', () => {
    const { steps } = run(2, '11', 100_000);
    const skip = steps.find((s) => s.line === 'skip')!;
    expect(skip.view.skipped).toBeGreaterThan(0);
    expect(steps.at(-1)!.view.skipped).toBeGreaterThan(50_000);
  });

  it('handles the real number of inserts quickly, with a modest number of steps', { timeout: 10_000 }, () => {
    for (const size of ['11', '293', String(MAX_STEP)]) {
      const start = performance.now();
      const part2 = run(2, size);
      expect(performance.now() - start).toBeLessThan(3000);
      expect(part2.answer).toBe(plain2(Number(size), 50_000_000));
      expect(part2.steps.length).toBeLessThan(3000);
    }
    expect(run(1, '11').steps.length).toBeLessThan(250);
  });

  it('refers to lines of the pseudocode that exist', () => {
    const lines = (part: Part) => new Set(run(part, example).steps.map((s) => s.line));
    expect(lines(1)).toEqual(new Set(['start', 'insert', 'done']));
    expect(lines(2)).toEqual(new Set(['start', 'skip', 'insert', 'found', 'done']));
  });

  it('says what is wrong with the input', () => {
    expect(() => run(1, '')).toThrow('empty');
    expect(() => run(1, ' \n')).toThrow('empty');
    expect(() => run(1, 'abc')).toThrow('whole number, not "abc"');
    expect(() => run(2, '-3')).toThrow('whole number');
    expect(() => run(1, '1.5')).toThrow('whole number');
    expect(() => run(1, '3 4')).toThrow('whole number');
    expect(() => run(1, String(MAX_STEP + 1))).toThrow('at most 1000000');
    expect(run(1, String(MAX_STEP)).answer).toBe(573);
  });
});
