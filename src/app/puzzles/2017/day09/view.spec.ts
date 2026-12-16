import { Part } from '../../puzzle';
import { stream } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...stream(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2017 day 9 view', () => {
  it('marks what was read and points at what is being read', () => {
    const all = frames(2, '{<a!>>}');
    expect(all[4].split('\n').slice(0, 2)).toEqual(['{<a!>>}', '1-#^^']);
    expect(all[4]).toContain('depth 1, in garbage\ngarbage counted: 1');
    expect(all.at(-1)).toContain('1-#xx-1\n');
  });

  it('scrolls a long stream, keeping its height and at most 30 columns', () => {
    const input = `{<${'ab\t'.repeat(200)}>}`;
    const all = frames(1, input);
    for (const text of all) {
      const rows = text.split('\n');
      expect(rows.length).toBe(14);
      expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(30);
    }
    expect(all.at(-1)).toContain('>}\n##############-1\n');
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });

  it('highlights the characters being read', () => {
    const input = '\n {<!>>}\n';
    const seen = [...stream(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : (focus ?? '');
    });
    expect(seen).toEqual(['', '{', '<', '!>', '>', '}', '']);
  });
});
