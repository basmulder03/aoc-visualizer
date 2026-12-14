import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_LINES, MAX_NAME, MAX_NUMBER, registers } from './solver';

function run(part: Part, input: string) {
  const solver = registers(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2017 day 8', () => {
  it('finds the largest value at the end and at any time', () => {
    expect(run(1, example).answer).toBe(5);
    expect(run(2, example.replaceAll('\n', '\r\n')).answer).toBe(14);
  });

  it('tests each of the six comparisons', () => {
    // Against a register holding 0: below, equal and above.
    const expected = {
      '>': '100',
      '<': '001',
      '>=': '110',
      '<=': '011',
      '==': '010',
      '!=': '101',
    };
    for (const [op, met] of Object.entries(expected))
      for (const [k, value] of [-1, 0, 1].entries())
        expect(run(1, `a inc 7 if b ${op} ${value}`).answer).toBe(met[k] === '1' ? 7 : 0);
  });

  it('can end with every register below zero, though 0 was held at the start', () => {
    const input = 'a dec 3 if a == 0\nb inc -2 if a < 0\nc dec -1 if c > 5\nc dec 9 if b != 0';
    expect(run(1, input).answer).toBe(-2);
    expect(run(2, input).answer).toBe(0);
  });

  it('counts a register that only a condition names as 0', () => {
    expect(run(1, 'a dec 3 if z == 0').answer).toBe(0);
  });

  it('steps through the lines, then the registers', () => {
    const input = 'a inc 1 if b > 0\nb inc 2 if a == 0';
    expect(run(1, input).steps.map((s) => s.line)).toEqual([
      'start',
      'check',
      'check',
      'apply',
      'scan',
      'look',
      'look',
      'done',
    ]);
    expect(run(2, input).steps.map((s) => s.line)).toEqual([
      'start',
      'check',
      'check',
      'apply',
      'record',
      'done',
    ]);
  });

  it('rejects what it cannot use', () => {
    for (const bad of [
      'a inc 1',
      'a add 1 if b > 0',
      'a inc x if b > 0',
      'a inc 1.5 if b > 0',
      'a inc 1 when b > 0',
      'a inc 1 if b = 0',
      'a inc 1 if b > 0 0',
      'a1 inc 1 if b > 0',
      `${'a'.repeat(MAX_NAME + 1)} inc 1 if b > 0`,
      `a inc ${MAX_NUMBER + 1} if b > 0`,
      `a inc 1 if b > -${MAX_NUMBER + 1}`,
    ])
      expect(() => run(1, `c inc 1 if c == 0\n${bad}`)).toThrow('Not "name');
    expect(() => run(2, ' \n\n')).toThrow('one instruction per line');
    expect(() => run(1, 'a inc 1 if a > 0\n'.repeat(MAX_LINES + 1))).toThrow('too long');
  });
});
