import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_INGREDIENTS, recipe } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...recipe(part)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2015 day 15 view', () => {
  it('shows teaspoons as bars, the totals and the best score', () => {
    const text = play(1, example).at(-1)!;
    expect(text).toContain('split 5151 of 5151');
    expect(text).toMatch(/Oat +#+ +\d+/);
    expect(text).toContain('best so far  63395514');
  });

  it('shows the first split as all in the last ingredient', () => {
    const text = play(1, example)[1];
    expect(text).toContain('Oat                 0');
    expect(text).toContain('Nut    ########## 100');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    const big = Array.from({ length: MAX_INGREDIENTS }, (_, i) =>
      `${'n'.repeat(60)}${i}: capacity 90, durability 90, flavor 90, texture 90, calories 999`).join('\n');
    for (const input of [example, big]) {
      const rows = play(part, input).map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  }, 30_000);
});
