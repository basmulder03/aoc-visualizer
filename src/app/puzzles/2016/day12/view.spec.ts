import { Part } from '../../puzzle';
import { example } from './example';
import { bunny } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...bunny(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2016 day 12 view', () => {
  it('shows the registers, and c = 1 at the start of part 2', () => {
    expect(play(1, example)[0]).toMatch(/c \[ +0\]/);
    expect(play(2, example)[0]).toMatch(/c \[ +1\]/);
    expect(play(1, example).at(-1)).toContain('halted');
  });

  it('marks all three lines of an add loop', () => {
    const frame = play(2, example).find((t) => t.includes('b += d'))!;
    expect(frame.split('\n').filter((line) => line.startsWith('>'))).toHaveLength(3);
    expect(frame).toContain('12 instructions at once');
  });

  it('keeps the same height and at most 28 columns', () => {
    const long = `cpy 999999999999999 a\ncpy a b\ninc b\ndec a\njnz a -2\njnz 123456789012345 -123456789012345`;
    for (const input of [example, long, 'inc a']) {
      const rows = play(2, input).map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, '').panels).toHaveLength(1);
  });

  it('highlights the line just run, or all of an add loop', () => {
    const input = '\n  cpy 2 b\n\ninc a \n dec b\njnz b -2\n';
    const seen = [...bunny(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : [];
    });
    expect(seen).toEqual([[], ['  cpy 2 b'], ['inc a ', ' dec b', 'jnz b -2'], []]);
  });
});
