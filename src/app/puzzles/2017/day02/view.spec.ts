import { Part } from '../../puzzle';
import { example } from './example';
import { checksum, MAX_VALUE } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...checksum(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

/** The widest numbers allowed, in a row longer than one page: only the last two divide. */
const wide = [...Array.from({ length: 18 }, (_, i) => MAX_VALUE - 2 - i), 499_999, 999_998].join(' ');

describe('2017 day 2 view', () => {
  it('marks the numbers and says what was found', () => {
    expect(play(1, '5 30 12').at(-3)).toContain('     5<    30>    12*\n');
    expect(play(1, '5 30 12').at(-2)).toContain('low 5  high 30\ndifference 25\ntotal 25');
    expect(play(2, '30 7 5').at(-2)).toContain('30 / 7: no\npair 30 / 5 = 6\ntotal 6');
  });

  it.each([
    [1, ['', '  5 030\t12', '5', '030', '12', '12', ' 8 4', '8', '4', '4', '']],
    [2, ['', '  5 030\t12', '  5 030\t12', '12+5', '030+5', '030+5', '030+12', '030+12',
      ' 8 4', ' 8 4', '8+4', '8+4', '8+4', '']],
  ] as const)('highlights the numbers or the row in part %i', (part, expected) => {
    const input = '\n  5 030\t12\n   \n\n 8 4\n';
    const seen = [...checksum(part)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(seen).toEqual(expected);
  });

  it.each([1, 2] as const)('fits every line of part %i in the panel', (part) => {
    for (const { view } of checksum(part)(example)) {
      const panel = draw(view, example).panels[0];
      expect(panel.fit).toBe(panel.text.split('\n').length);
    }
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    for (const input of [example, wide]) {
      const rows = play(part, input).map((text) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });
});
