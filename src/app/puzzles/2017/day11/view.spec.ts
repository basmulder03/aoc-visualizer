import { Part } from '../../puzzle';
import { example } from './example';
import { HEIGHT, walk, WIDTH } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...walk(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

const map = (frame: string) => frame.split('\n').slice(3, 3 + HEIGHT);

describe('2017 day 11 view', () => {
  it('marks the start, the furthest hex and the position, north up', () => {
    const last = map(frames(2, 'n,n,se,s').at(-1)!).filter((row) => row.trim());
    expect(last.map((row) => row.trimEnd().slice(12))).toEqual(['F', '    .', '.', '    @', 'S']);
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow enough', (part) => {
    const loop = ['n', 'ne', 'se', 's', 'sw', 'nw'].flatMap((d) => Array<string>(300).fill(d));
    for (const input of [example, 'n', loop.join(), Array(2000).fill('se').join()]) {
      const rows = frames(part, input).map((text) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(WIDTH);
      // Start and position stay on the map at any scale.
      expect(map(rows.at(-1)!.join('\n')).join('')).toContain('@');
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });

  it('highlights the step being taken', () => {
    const input = 'ne, s,\nsw';
    const seen = [...walk(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : (focus ?? '');
    });
    expect(seen).toEqual(['', 'ne', 's', 'sw', '']);
  });
});
