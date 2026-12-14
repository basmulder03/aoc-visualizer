import { Part } from '../../puzzle';
import { example } from './example';
import { checksum, MAX_NUMBERS, MAX_VALUE } from './solver';

function run(part: Part, input: string) {
  const solver = checksum(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2017 day 2', () => {
  it('solves the example', () => {
    expect(run(1, example).answer).toBe(156);
    expect(run(2, example).answer).toBe(15);
  });

  it('accepts any whitespace and skips blank lines', () => {
    expect(run(1, '\n 3\t10 \r\n\n8 8\r\n').answer).toBe(7);
    expect(run(2, '\n 3\t12 \r\n\n8 8\r\n').answer).toBe(5);
  });

  it('tries only larger numbers as multiples, once each', () => {
    const { steps } = run(2, '21 5 7 11');
    expect(steps.filter((s) => s.line === 'try').map((s) => [s.vars['a'], s.vars['b']])).toEqual([
      [5, 7],
      [5, 11],
      [5, 21],
      [7, 11],
      [7, 21],
      [11, 21],
    ]);
    expect(steps.filter((s) => s.line === 'found')).toHaveLength(1);
  });

  it('rejects what it cannot use', () => {
    for (const bad of ['1 x', '1 -2', '1 2.5', '0 4', `${MAX_VALUE + 1}`])
      expect(() => run(1, bad)).toThrow('whole number');
    expect(() => run(1, ' \n')).toThrow('rows');
    expect(() => run(1, '1 '.repeat(MAX_NUMBERS + 1))).toThrow('too long');
    expect(() => run(2, '2 4\n3 5')).toThrow('Row 2 has no pair');
    expect(() => run(2, '7')).toThrow('no pair');
    expect(() => run(2, '2 4 8')).toThrow('more than one');
  });
});
