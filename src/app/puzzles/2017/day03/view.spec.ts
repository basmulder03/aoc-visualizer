import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_N, spiral } from './solver';
import { draw, square } from './view';

const play = (part: Part, input: string) =>
  [...spiral(part)(input)].map(({ view }) => draw(view, input).panels[0]);

describe('2017 day 3 view', () => {
  it('numbers the squares along the spiral', () => {
    expect([square(0, 0), square(1, 0), square(1, 1), square(-1, 1)]).toEqual([1, 2, 3, 5]);
    expect([square(-1, -1), square(1, -1), square(2, -1), square(-2, 0)]).toEqual([7, 9, 10, 19]);
  });

  it('marks the square, the middle of its side and the sums', () => {
    expect(play(1, example).at(-1)!.text).toContain('[200]');
    expect(play(1, example).at(-1)!.text).toContain('distance 7 + 4 = 11');
    expect(play(1, '38').at(-1)!.text).toContain('<40>');
    expect(play(1, '1').at(-1)!.text).toContain('[1]');
    expect(play(2, example).at(-1)!.text).toContain('[304]');
    expect(play(2, example).some(({ text }) => text.includes('*'))).toBe(true);
  });

  it.each([1, 2] as const)('keeps part %i one height and within 30 columns', (part) => {
    for (const input of ['1', example, `${MAX_N}`]) {
      const panels = play(part, input);
      const rows = panels.map(({ text }) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length))).toEqual(new Set([panels[0].fit]));
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });
});
