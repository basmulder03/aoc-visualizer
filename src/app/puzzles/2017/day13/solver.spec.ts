import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_DEPTH, MAX_LINES, MAX_RANGE, scanners } from './solver';

function run(part: Part, input: string) {
  const solver = scanners(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const both = (input: string) => [run(1, input).answer, run(2, input).answer];
const lines = (input: string) => new Set(run(2, input).steps.map((s) => s.line));

/** Random small inputs, answers from an independent Python solution. */
const CASES: [string, number, number | null][] = [
  ['1: 2\n4: 3\n6: 4\n9: 5', 36, 2],
  ['5: 2\n2: 6\n0: 5', 0, 2],
  ['1: 1', 1, null],
  ['0: 1', 0, null],
  ['7: 3\n3: 3', 0, 0],
  ['0: 2\n1: 2', 0, null],
  ['0: 2\n1: 3\n3: 3', 0, null],
  ['10: 6\n90: 10', 960, 1],
  ['0: 4\n2: 2\n3: 3\n4: 4\n8: 3\n9: 5', 28, 3],
];

/** Coprime periods too many to list: 202, 206, 214 and 218. */
const WIDE = '0: 102\n1: 104\n2: 108\n3: 110\n4: 2';

describe('2017 day 13', () => {
  it('solves the example', () => {
    expect(both(example)).toEqual([72, 22]);
    expect(both(`${example.replaceAll('\n', '\r\n')}\r\n\r\n`)).toEqual([72, 22]);
  });

  it.each(CASES)('agrees with the other solution on %j', (input, one, two) => {
    expect(both(input)).toEqual([one, two]);
  });

  it('tries delays one by one when there are too many to list', () => {
    expect(both(WIDE)).toEqual([8, 1]);
    expect(lines(WIDE)).toContain('try');
  });

  it('refers to lines of the pseudocode that exist', () => {
    expect(new Set(run(1, example).steps.map((s) => s.line))).toEqual(
      new Set(['start', 'layer', 'caught', 'done']),
    );
    expect(lines(example)).toEqual(new Set(['start', 'period', 'copy', 'keep', 'done']));
    expect(lines('0: 1')).toEqual(new Set(['start', 'full']));
    expect(lines('0: 2\n1: 3\n3: 3')).toContain('never');
  });

  it('says what is wrong with the input', () => {
    expect(() => both('')).toThrow('one line per layer');
    expect(() => both('0: 3\n\n1 - 2')).toThrow('Line 3 is not');
    expect(() => both('0: 0')).toThrow('Line 1');
    expect(() => both(`0: ${MAX_RANGE + 1}`)).toThrow('Line 1');
    expect(() => both(`${MAX_DEPTH + 1}: 2`)).toThrow('Line 1');
    expect(() => both('4: 2\n4: 3')).toThrow('Line 2 repeats depth 4');
    const many = Array.from({ length: MAX_LINES + 1 }, (_, i) => `${i}: 2`).join('\n');
    expect(() => both(many)).toThrow(`More than ${MAX_LINES} lines`);
  });

  it('finds a delay in the millions on an input of real size', () => {
    // Each layer blocks the delays just after 3000000's, so that many get through late and none soon.
    const ranges = [2, 3, 4, 5, 6, 7, 9, 11, 12, 13, 14, 16, 18];
    const input = Array.from({ length: 45 }, (_, i) => {
      const range = ranges[i % ranges.length];
      const period = 2 * range - 2;
      // One further down if this layer would catch the delay 3000000.
      const depth = i * 100 + ((3_000_000 + i * 100) % period === 0 ? 1 : 0);
      return `${depth}: ${range}`;
    }).join('\n');
    const answer = run(2, input).answer as number;
    expect(answer).toBeGreaterThanOrEqual(0);
    expect(answer).toBeLessThanOrEqual(3_000_000);
  });
});
