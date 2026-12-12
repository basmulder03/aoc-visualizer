import { Part } from '../../puzzle';
import { example } from './example';
import { codeGrid } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...codeGrid(part)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2015 day 25 view', () => {
  it('fills the grid along the diagonals', () => {
    const [, first, second, third] = play(1, example);
    expect(first).toMatch(/^1 +20151125 +\.( +\.){2}$/m);
    expect(second).toMatch(/^2 +31916031/m);
    expect(third).toMatch(/^1 +20151125 +18749137 /m);
  });

  it('shows the index, the bit in use and the code', () => {
    const texts = play(1, example);
    expect(texts.at(-1)).toContain('index     51');
    expect(texts.at(-1)).toContain('n-1 110010');
    expect(texts.at(-1)).toMatch(/code {2}\d+/);
    expect(texts.find((t) => t.includes('^'))).toContain('n-1 110010\n         ^');
  });

  it('keeps the same height and at most 40 columns', () => {
    const rows = play(1, 'row 100000, column 100000').map((t) => t.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(40);
  });

  it('says there is no part 2', () => {
    expect(play(2, example)[0]).toContain('There is no part 2.');
  });
});
