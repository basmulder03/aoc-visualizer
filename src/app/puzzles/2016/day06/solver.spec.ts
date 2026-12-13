import { Part } from '../../puzzle';
import { example } from './example';
import { columns } from './solver';

function run(part: Part, input: string) {
  const solver = columns(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2016 day 6', () => {
  it('solves both parts of the example', () => {
    expect(run(1, example).answer).toBe('walrus');
    expect(run(2, example).answer).toBe('pickle');
  });

  it('ignores blank lines, CRLF and a trailing newline', () => {
    expect(run(1, '\r\nab\r\nab\r\ncd\r\n').answer).toBe('ab');
    expect(run(2, '\r\nab\r\nab\r\ncd\r\n').answer).toBe('cd');
  });

  it.each([
    ['', 'no letters'],
    ['abc\nab', 'Line 2 is not as long'],
    ['abc\naBc', 'Line 2 is not all lowercase'],
    ['a'.repeat(33), 'longer than 32'],
    ['a'.repeat(100_001), 'More than 100000'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('reports each line read, then each column picked', () => {
    const { steps } = run(1, 'ab\ncd');
    expect(steps.map(({ line }) => line)).toEqual([
      'start', 'tally', 'tally', 'pick', 'pick', 'done',
    ]);
    expect(steps[1].view.counts[0].slice(0, 3)).toEqual([1, 0, 0]);
    expect(steps[2].view.counts[0].slice(0, 3)).toEqual([1, 0, 1]);
  });
});
