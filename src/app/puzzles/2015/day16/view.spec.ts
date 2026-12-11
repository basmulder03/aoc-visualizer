import { Part } from '../../puzzle';
import { example } from './example';
import { whichSue } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...whichSue(part)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2015 day 16 view', () => {
  it('marks matches and mismatches against the target', () => {
    const text = play(1, example)[5];
    expect(text).toContain('Sue 2');
    expect(text).toMatch(/akitas +0 = +0 +ok/);
    expect(text).toMatch(/goldfish +5 = +5 +ok/);
    expect(text).toMatch(/perfumes +6 = +1 +\?/);
    expect(play(1, example)[6]).toMatch(/perfumes +6 = +1 +XX/);
  });

  it('shows how many Sues are ruled out, and the match at the end', () => {
    const texts = play(1, example);
    expect(texts[0]).toContain('ruled out  0 of 8');
    expect(texts.at(-1)).toContain('Sue 6  <- the one');
    expect(texts.at(-1)).toContain('ruled out  5 of 8');
  });

  it('shows the part 2 relations', () => {
    const text = play(2, example).at(-1)!;
    expect(text).toMatch(/cats +- > +7/);
    expect(text).toMatch(/goldfish +2 < +5 +ok/);
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    const rows = play(part, example).map((t) => t.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
  });
});
