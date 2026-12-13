import { example } from './example';
import { MAX_WIDTH, traps } from './solver';
import { draw } from './view';

const play = (input: string) => [...traps(1)(input)].map(({ view }) => draw(view, input).panels[0]);

describe('2016 day 18 view', () => {
  it('draws each row below the one before', () => {
    const rows = play('..^..')[3].text.split('\n');
    expect(rows.slice(0, 3)).toEqual(['..^..', '.^.^.', '']);
  });

  it('keeps the same height and fits wide rows across', () => {
    for (const width of [1, 40, 41, MAX_WIDTH]) {
      const panels = play('^'.padEnd(width, '.'));
      expect(new Set(panels.map((p) => p.text.split('\n').length))).toEqual(new Set([16]));
      expect(Math.max(...panels.flatMap((p) => p.text.split('\n')).map((r) => r.length))).toBeLessThanOrEqual(
        Math.min(width, 100),
      );
      expect(panels[0].columns).toBe(width > 40 ? Math.min(width, 100) : undefined);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, example).panels).toHaveLength(1);
  });
});
