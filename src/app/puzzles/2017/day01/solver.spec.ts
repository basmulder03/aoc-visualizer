import { Part } from '../../puzzle';
import { example } from './example';
import { matching, MAX_DIGITS } from './solver';

function run(part: Part, input: string) {
  const solver = matching(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2017 day 1', () => {
  it('solves the example', () => {
    expect(run(1, example).answer).toBe(10);
    expect(run(2, example).answer).toBe(6);
  });

  it('compares the last digit with the first', () => {
    expect(run(1, '80028').answer).toBe(8);
    expect(run(1, '4').answer).toBe(4);
  });

  it('compares with the digit halfway round', () => {
    expect(run(2, '590590').answer).toBe(28);
    expect(run(2, '5566').answer).toBe(0);
  });

  it('looks at every digit and adds only on a match', () => {
    const { steps } = run(1, example);
    expect(steps.filter((s) => s.line === 'check')).toHaveLength(example.length);
    expect(steps.filter((s) => s.line === 'add')).toHaveLength(2);
    expect(steps.at(-1)!.line).toBe('done');
  });

  it('ignores whitespace around the input and rejects what it cannot use', () => {
    expect(run(1, ` ${example}\n`).answer).toBe(10);
    expect(() => run(1, '12a')).toThrow('digits');
    expect(() => run(1, '12 34')).toThrow('digits');
    expect(() => run(1, '\n')).toThrow('digits');
    expect(() => run(1, '1'.repeat(MAX_DIGITS + 1))).toThrow('too long');
    expect(() => run(2, '123')).toThrow('even');
  });
});
