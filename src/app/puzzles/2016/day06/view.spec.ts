import { Part } from '../../puzzle';
import { columns } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...columns(part)(input)].map((step) => draw(step.view, input));

describe('2016 day 6 view', () => {
  it('shows the lines read, the rankings and the picked letters', () => {
    const text = frames(1, 'ab\nab\ncb').at(-1)!.panels[0].text;
    expect(text).toContain('  ab\n  ab\n> cb\n');
    expect(text).toContain('\n 1 [a2] c1\n 2 [b3]\n');
    expect(text).toMatch(/message\n  ab$/);
  });

  it('ranks the leaders and the least frequent letter, ties alphabetical', () => {
    const input = [...'wwwwwcccttteepq'].join('\n');
    const row = (part: Part) => frames(part, input).at(-1)!.panels[0].text.split('\n')[4];
    expect(row(1)).toBe(' 1 [w5] c3  t3 … p1');
    expect(row(2)).toBe(' 1  w5  c3  t3 …[p1]');
  });

  it('scrolls to the column being picked', () => {
    const texts = frames(1, 'abcdefghijkl').map(({ panels }) => panels[0].text);
    expect(texts[1]).toContain('\n 1  a1\n');
    expect(texts[1]).not.toContain('\n 9 ');
    expect(texts.at(-1)).toContain('\n12 [l1]\n');
    expect(texts.at(-1)).not.toContain('\n 4 ');
  });

  it('stays small with many lines and columns', () => {
    for (const input of [Array(600).fill('abcdefgh').join('\n'), 'z'.repeat(32)]) {
      for (const { panels } of frames(2, input)) {
        const rows = panels[0].text.split('\n');
        expect(rows.length).toBeLessThanOrEqual(16);
        const widths = rows.map((row) => row.length);
        expect(Math.max(...widths)).toBeLessThanOrEqual(36);
      }
    }
  });

  it.each([
    [1, ['', ' ab', 'cb ', 'all', 'all', '']],
    [2, ['', ' ab', 'cb ', 'all', 'all', '']],
  ] as const)('highlights the line tallied, then everything in part %i', (part, expected) => {
    const input = '\n ab\n\ncb \n';
    const seen = [...columns(part)(input)].map(({ view }) => {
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
