import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_WEIGHT, tower } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...tower(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2017 day 7 view', () => {
  it('marks the program and says what it finds', () => {
    expect(play(1, example).at(-1)).toContain('>  oak (30) -> elm, fir, ash');
    expect(play(1, example).at(-1)).toContain('bottom: oak');
    const last = play(2, example).at(-1)!;
    expect(last).toContain('> sage          12          12');
    expect(last).toContain('should weigh 12');
  });

  it('keeps the same height and at most 30 columns with long names and many held', () => {
    const names = Array.from(
      { length: 40 },
      (_, i) => 'long'.repeat(8) + 'abcdefgh'[i >> 3] + 'abcdefgh'[i % 8],
    );
    const input = [
      `root (${MAX_WEIGHT}) -> ${names.join(', ')}`,
      ...names.map((n, i) => `${n} (${i === 30 ? MAX_WEIGHT - 1 : MAX_WEIGHT})`),
    ].join('\n');
    for (const part of [1, 2] as const) {
      const rows = play(part, input).map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
    // The wrong one is in view although it is far down the list.
    expect(play(2, input).at(-1)).toContain('> longlon…');
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, '').panels).toHaveLength(1);
  });

  it('highlights the line of the current program', () => {
    const input = '\nb (2)\n\n  a (1) -> b, c, d\nc (2)\nd (3)\n';
    const seen = (part: Part) =>
      [...tower(part)(input)].map(({ view }) => {
        const { focus } = draw(view, input);
        return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
      });
    expect(seen(1)).toEqual(['', 'b (2)', '  a (1) -> b, c, d', 'c (2)', 'd (3)', 'b (2)', '  a (1) -> b, c, d', '']);
    expect(seen(2)).toEqual(['', 'd (3)', 'c (2)', 'b (2)', '  a (1) -> b, c, d', '  a (1) -> b, c, d', 'd (3)', 'd (3)', '']);
  });
});
