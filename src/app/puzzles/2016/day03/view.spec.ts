import { Part } from '../../puzzle';
import { triangles } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...triangles(part)(input)].map((step) => draw(step.view, input));

const input = '3 4 5\n1 2 9\n6 6 6';

describe('2016 day 3 view', () => {
  it('marks a row in part 1 and a column in part 2', () => {
    expect(frames(1, input)[1].panels[0].text.split('\n')[0]).toBe('[   3][   4][   5]');
    expect(frames(2, input)[2].panels[0].text.split('\n')).toEqual([
      '[   3]    4     5 ',
      '[   1]    2     9 ',
      '[   6]    6     6 ',
    ]);
  });

  it('shows the comparison, the verdict and the running count', () => {
    const frame = frames(1, input).at(-1)!;
    expect(frame.panels[0].label).toBe('lines 1-3 of 3');
    expect(frame.panels[1].label).toBe('2 of 3 checked can be triangles');
    expect(frame.panels[1].text).toContain('6 + 6 = 12 > 6\ncan be a triangle');
    expect(frames(1, '1 2 9')[1].panels[1].text).toContain('1 + 2 = 3 <= 9\ncannot');
  });

  it('stays narrow with four-digit sides', () => {
    for (const frame of frames(1, '9999 9999 9999')) {
      for (const { text } of frame.panels) {
        expect(Math.max(...text.split('\n').map((row) => row.length))).toBeLessThanOrEqual(30);
      }
    }
  });

  it.each([
    [1, ['', ' 3  4 5', ' 3  4 5', '1 2 9', '6 6 6', '6 6 6', '']],
    [2, ['', ' 3  4 5+1 2 9+6 6 6', '3+1+6', '4+2+6', '5+9+6', '5+9+6', '']],
  ] as const)('highlights the numbers being checked in part %i', (part, expected) => {
    const input = '\n 3  4 5\n\n1 2 9\n6 6 6';
    const seen = [...triangles(part)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(seen).toEqual(expected);
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
