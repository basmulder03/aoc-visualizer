import { Part } from '../../puzzle';
import { example } from './example';
import { presents } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...presents(part)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2015 day 20 view', () => {
  it('shows the target, the batch, and the houses with a mark at the target', () => {
    const texts = play(1, example);
    expect(texts[0]).toContain('target  400\nhouses  1 to 40\nelves   -');
    expect(texts[1]).toContain('elves   1 to 1');
    const last = texts.at(-1)!;
    expect(last).toContain('       20        420 *');
    expect(last).toContain('best  420 presents\n      at house 20');
    expect(last).toContain('answer  house 20');
  });

  it('mentions the 50 house limit in part 2 only', () => {
    expect(play(1, example)[0]).not.toContain('50');
    expect(play(2, example)[0]).toContain('50 houses');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    const rows = play(part, '123456').map((t) => t.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
  });

  it('fits 30 columns with the biggest numbers', () => {
    const view = { part: 2, target: 200_000_000, limit: 20_000_000, lo: 19_999_801, hi: 20_000_000, checked: 20_000_000, from: 19_999_991, window: Array(10).fill(4_000_000_000), best: 4_000_000_000, bestHouse: 19_999_999, found: 19_999_999 } as const;
    const text = draw(view).panels[0].text;
    expect(Math.max(...text.split('\n').map((r) => r.length))).toBeLessThanOrEqual(30);
  });
});
