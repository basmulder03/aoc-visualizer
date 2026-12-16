import { Part } from '../../puzzle';
import { example } from './example';
import { routes } from './solver';
import { draw } from './view';

/** The picture after each step of a run. */
const play = (part: Part, input: string) =>
  [...routes(part)(input)].map(({ line, view }) => ({ line, text: draw(view, input).panels[0].text }));

describe('2015 day 9 view', () => {
  it('shows the route being extended and whether it is kept', () => {
    const steps = play(1, 'Ash to Birch = 5\nAsh to Cedar = 1\nBirch to Cedar = 2');
    expect(steps[1].text).toContain('to   A Ash                   ?\nfrom B Birch                 ?');
    expect(steps[1].text).toContain('B, then B to A\n0 + 5 = 5\nfirst one');
    expect(steps[2].text).toContain('0 + 5 = 5\nkept');
  });

  it('highlights the line with the distance being read', () => {
    const input = '\n  Ash to Birch = 5\n\nAsh   to Cedar = 1\n  \n  Birch to Cedar = 2\n';
    const seen = [...routes(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus && focus !== 'all') expect(focus.dim).toBe(false);
      return focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : undefined;
    });
    expect(seen[0]).toBeUndefined();
    expect(seen.at(-1)).toBeUndefined();
    expect(new Set(seen.slice(1, -1))).toEqual(
      new Set(['  Ash to Birch = 5', 'Ash   to Cedar = 1', '  Birch to Cedar = 2']),
    );
  });

  it('ends with the route in visiting order', () => {
    const { text } = play(2, 'Ash to Birch = 5').at(-1)!;
    expect(text).toContain('2.   A Ash ');
    expect(text).toContain('1.   B Birch ');
    expect(text).toContain('longest route:\nB-A\nlength 5');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow', (part) => {
    const long = 'A'.repeat(500);
    const wide = `${long} to B = 999999\n${long} to C = 999999\nB to C = 999999`;
    for (const input of [example, wide]) {
      const rows = play(part, input).map(({ text }) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(rows.every((r) => r.at(-1))).toBe(true);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });
});
