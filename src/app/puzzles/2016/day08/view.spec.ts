import { display } from './solver';
import { draw } from './view';

const frames = (input: string) => [...display(1)(input)].map((step) => draw(step.view, input));

describe('2016 day 8 view', () => {
  it('marks the rotated row or column and shows the instruction', () => {
    const [, , row, column] = frames('rect 1x1\nrotate row y=0 by 2\nrotate column x=2 by 1');
    expect(row.panels[0].text.split('\n')[1]).toBe(`> ..#${'.'.repeat(47)}`);
    expect(column.panels[0].text).toMatch(/^ {4}v\n/);
    expect(column.input).toBe('rotate column x=2 by 1');
  });

  it('says how wide the screen is, to fit it', () => {
    for (const { panels } of frames('rect 50x6\nrotate column x=49 by 1')) {
      const widths = panels[0].text.split('\n').map((line) => line.length);
      expect(Math.max(...widths)).toBeLessThanOrEqual(panels[0].columns!);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
