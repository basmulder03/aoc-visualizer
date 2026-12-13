import { Part } from '../../puzzle';
import { example } from './example';
import { decompress } from './solver';

function run(part: Part, input: string) {
  const solver = decompress(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const both = (input: string) => [run(1, input).answer, run(2, input).answer];

describe('2016 day 9', () => {
  it('measures the example', () => {
    expect(both(example)).toEqual([79, 637]);
  });

  it('ignores all whitespace', () => {
    expect(both(' ab (2x\n3) c\td\r\n')).toEqual([8, 8]);
  });

  it('cuts a marker short where its data ends', () => {
    expect(both('(9x3)ab')).toEqual([6, 6]);
    // The inner marker asks for more than the outer one gives it.
    expect(both('(6x2)(4x5)abc')).toEqual([14, 12]);
  });

  it('counts a marker cut in half, or no marker at all, as text', () => {
    expect(both('(3x2)(1x5)a')).toEqual([9, 9]);
    expect(both('(x)2(')).toEqual([5, 5]);
  });

  it('allows empty data and no repeats', () => {
    expect(both('(0x7)a(2x0)bcd')).toEqual([2, 2]);
  });

  it('counts exactly past 2^32 and refuses what it cannot', () => {
    expect(run(2, '(16x100000)(7x100000)(1x7)a').answer).toBe(70_000_000_000);
    expect(() => run(2, '(28x1000000)(17x1000000)(7x100000)(1x7)a')).toThrow('too big');
  });

  it('copes with very deep nesting', () => {
    let text = 'a';
    for (let i = 0; i < 9_000; i++) text = `(${text.length}x1)${text}`;
    expect(run(2, text).answer).toBe(1);
  });

  it.each([
    [' \n', 'nothing to decompress'],
    ['a'.repeat(100_001), 'More than 100000'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('takes one step for each marker or character read', () => {
    const lines = (part: Part) => run(part, 'a(6x2)(1x3)b').steps.map(({ line }) => line);
    expect(lines(1)).toEqual(['start', 'plain', 'repeat', 'done']);
    expect(lines(2)).toEqual(['start', 'plain', 'open', 'open', 'plain', 'done']);
  });

  it('gives an open step the multiplier of the marker it is inside', () => {
    // The nested (4x5) is inside the (6x2) marker's data, so its t is that marker's r, not 2 * 5.
    const opens = run(2, '(6x2)(4x5)abc').steps.filter(({ line }) => line === 'open');
    expect(opens.map(({ vars }) => vars['t'])).toEqual([1, 2]);
  });
});
