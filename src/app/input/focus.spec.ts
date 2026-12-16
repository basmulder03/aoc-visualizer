import { char, line } from './focus';

describe('focus', () => {
  it('finds lines, skipping blank ones', () => {
    const input = 'ab\n\n  \ncde\n';
    const text = (n: number) => input.slice(...line(input, n));
    expect([text(0), text(1), text(2)]).toEqual(['ab', 'cde', '']);
    expect(line(input, 1)).toEqual([7, 10]);
    expect(line('x', 0)).toEqual([0, 1]);
  });

  it('finds a character', () => {
    expect(char('abc', 1)).toEqual([1, 2]);
  });
});
