import { Part } from '../../puzzle';
import { press } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...press(part)(input)].map((step) => draw(step.view, input));

describe('2016 day 2 view', () => {
  it('highlights the key under the finger on the diamond', () => {
    expect(frames(2, 'R')[0].panels[0].text.split('\n')[2]).toBe('[5] 6  7  8  9 ');
    expect(frames(2, 'R').at(-1)!.panels[0].text).toContain(' 5 [6] 7 ');
  });

  it('shows the current line, move and code', () => {
    const frame = frames(1, 'U\nLL').at(-2)!;
    expect(frame.panels[0].label).toBe('line 2 of 2, move 2');
    expect(frame.panels[1].text).toBe('21');
    expect(frame.focus).toEqual({ ranges: [[2, 4]] });
  });

  it('keeps a long code narrow and short', () => {
    const rows = frames(1, 'U\n'.repeat(500)).at(-1)!.panels[1].text.split('\n');
    expect(rows).toHaveLength(4);
    expect(Math.max(...rows.map((row) => row.length))).toBe(20);
  });

  it.each([
    [1, ['', '  UL ', 'U', 'L', '  UL ', 'R', 'R', 'R', '']],
    [2, ['', '  UL ', 'U', 'L', '  UL ', 'R', 'R', 'R', '']],
  ] as const)('highlights the line or the move in part %i', (part, expected) => {
    const input = '\n  UL \n\nR\n';
    const seen = [...press(part)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(seen).toEqual(expected);
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels[0].text).toContain('[5]');
  });
});
