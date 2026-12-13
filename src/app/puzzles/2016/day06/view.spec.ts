import { Part } from '../../puzzle';
import { columns } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...columns(part)(input)].map((step) => draw(step.view, input));

describe('2016 day 6 view', () => {
  it('shows the lines read, the tallies and the picked letters', () => {
    const text = frames(1, 'ab\nab\ncb').at(-1)!.panels[0].text;
    expect(text).toContain('  ab\n  ab\n> cb\n');
    expect(text).toContain('\na [2] . \nb  . [3]\nc  1  . \n');
    expect(text).toMatch(/message\n  ab$/);
  });

  it('stays narrow with many lines and columns', () => {
    for (const input of [Array(600).fill('abcdefgh').join('\n'), 'z'.repeat(32)]) {
      for (const { panels } of frames(2, input)) {
        const widths = panels[0].text.split('\n').map((row) => row.length);
        expect(Math.max(...widths)).toBeLessThanOrEqual(36);
      }
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
