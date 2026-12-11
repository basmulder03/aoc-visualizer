import { Part } from '../../puzzle';
import { example } from './example';
import { medicine } from './solver';
import { draw, wrap } from './view';

const play = (part: Part, input: string) => [...medicine(part)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2015 day 19 view', () => {
  it('marks the match under the molecule in part 1', () => {
    const text = play(1, example)[1];
    expect(text).toContain('rule   b => bq  at 5  (new)');
    expect(text.split('\n').slice(3, 5)).toEqual(['Fzxqbq', '    ^']);
    expect(text).toContain('distinct molecules  1');
  });

  it('says when a result was seen before, and marks the end', () => {
    const texts = play(1, example);
    expect(texts[3]).toContain('(seen before)');
    expect(texts.at(-1)).toContain('distinct molecules  3  (all)');
  });

  it('marks the replacement and counts in part 2', () => {
    const texts = play(2, example);
    expect(texts[2].split('\n').slice(3, 5)).toEqual(['Dxqb', '^']);
    expect(texts[2]).toContain('undo   D => Fz  at 1');
    expect(texts.at(-1)).toContain('replacements  5  (reached e)');
  });

  it('says so when part 2 is stuck', () => {
    expect(play(2, 'a => b\n\nccc').at(-1)).toContain('(stuck, no answer)');
  });

  it('wraps at 40 and marks a match that crosses rows', () => {
    const lines = wrap('x'.repeat(100), 38, 5, 3);
    expect(lines).toEqual(['x'.repeat(40), `${' '.repeat(38)}^^`, 'x'.repeat(40), '^^^', 'x'.repeat(20), '']);
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 60 columns', (part) => {
    const input = `a => bc\nb => a\ne => a\n\n${'abcab'.repeat(60)}`;
    const rows = play(part, input).map((t) => t.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(60);
  });
});
