import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_CHARACTERS, stream } from './solver';

function run(part: Part, input: string) {
  const solver = stream(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const both = (input: string) => [run(1, input).answer, run(2, input).answer];

describe('2017 day 9', () => {
  it('scores the groups and counts the garbage of the example', () => {
    expect(both(`${example}\r\n`)).toEqual([20, 12]);
  });

  it('adds up the depths of nested and neighbouring groups', () => {
    expect(both('{{{}},{}}{}')).toEqual([9, 0]);
  });

  it('takes brackets and < inside garbage as plain characters', () => {
    expect(both('{<{}}<{>}')).toEqual([1, 5]);
  });

  it('lets ! cancel a >, another ! or anything else', () => {
    expect(both('<a!>b>')).toEqual([0, 2]);
    expect(both('{<!!>}')).toEqual([1, 0]);
    expect(both('<!!!!!>x>')).toEqual([0, 1]);
  });

  it('counts spaces and line breaks within garbage', () => {
    expect(both(' <a \nb> ')).toEqual([0, 4]);
  });

  it('names each kind of character it reads, taking ! with the next', () => {
    expect(run(1, '{,<a!b>}').steps.map(({ line }) => line)).toEqual([
      'start',
      'open',
      'other',
      'enter',
      'junk',
      'cancel',
      'leave',
      'close',
      'done',
    ]);
  });

  it.each([
    [' \n', 'no stream'],
    ['{}}', 'position 3 closes no group'],
    ['{{}', '1 unclosed'],
    ['{<}', 'inside garbage'],
    ['<!', 'inside garbage'],
    ['a'.repeat(MAX_CHARACTERS + 1), 'More than'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('copes with very deep nesting', () => {
    const n = MAX_CHARACTERS / 2;
    expect(run(1, '{'.repeat(n) + '}'.repeat(n)).answer).toBe((n * (n + 1)) / 2);
  });
});
