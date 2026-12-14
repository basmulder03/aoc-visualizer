import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_LETTERS, MAX_LINES, MAX_WORDS, passphrases } from './solver';

function run(part: Part, input: string) {
  const solver = passphrases(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2017 day 4', () => {
  it('solves the example', () => {
    expect(run(1, example).answer).toBe(5);
    expect(run(2, example).answer).toBe(2);
  });

  it('accepts any whitespace and skips blank lines', () => {
    expect(run(1, '\n ab\tba \r\n\ncd cd\r\n').answer).toBe(1);
    expect(run(2, '\n ab\tabb \r\n\ncd dc\r\n').answer).toBe(1);
  });

  it('counts letters, not just which ones occur', () => {
    expect(run(2, 'aab abb ab').answer).toBe(1);
  });

  it('leaves a line at its first repeat', () => {
    const { steps } = run(1, 'ox ox yak yak');
    expect(steps.map((s) => s.line)).toEqual([
      'start',
      'line',
      'check',
      'add',
      'check',
      'repeat',
      'done',
    ]);
  });

  it('rejects what it cannot use', () => {
    for (const bad of ['Ab', 'a1', 'a-b', 'a'.repeat(MAX_LETTERS + 1)])
      expect(() => run(1, bad)).toThrow('letters');
    expect(() => run(1, ' \n')).toThrow('lines of words');
    expect(() => run(1, 'a '.repeat(MAX_WORDS + 1))).toThrow('words');
    expect(() => run(1, 'a\n'.repeat(MAX_LINES + 1))).toThrow('too long');
  });
});
