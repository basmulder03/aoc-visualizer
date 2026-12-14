import { Part } from '../../puzzle';
import { example } from './example';
import { matching } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...matching(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2017 day 1 view', () => {
  it('marks both digits, the wrap and the verdict', () => {
    const text = play(1, '80028')[1];
    expect(text).toContain('here   2 8|8 0 0\n           ^\n');
    expect(text).toContain('there  8|8 0 0 2\n           ^\n');
    expect(text).toContain('8 ≠ 0   skip');
    expect(play(1, '80028').at(-2)).toContain('8 = 8   add 8\n \nsum 8');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    for (const input of [example, '95'.repeat(1000)]) {
      const rows = play(part, input).map((text) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });
});
