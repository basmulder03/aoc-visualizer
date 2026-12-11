import { Part } from '../../puzzle';
import { example } from './example';
import { race, RACE, MAX_REINDEER } from './solver';
import { draw } from './view';

const play = (part: Part, input: string, seconds?: number) =>
  [...race(part, seconds)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2015 day 14 view', () => {
  it('shows the leader with a full bar, the resting and the points', () => {
    const text = play(2, example, 10).at(-1)!;
    expect(text).toContain('second 10 of 10');
    expect(text).toContain('Das ########## z      16    9');
    expect(text).toContain('Pip =========  z      15    1');
  });

  it('shows part 1 distances as they are measured', () => {
    const steps = play(1, example, 10);
    expect(steps[1]).toMatch(/Bol +\?/);
    expect(steps.at(-1)).toContain('farthest so far  16 km');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    const names = Array.from({ length: MAX_REINDEER }, (_, i) => `${'n'.repeat(60)}${i}`);
    const big = names.map((n) => `${n} can fly 999 km/s for 9999 seconds, but then must rest for 0 seconds.`).join('\n');
    for (const input of [example, big]) {
      const rows = play(part, input, part === 2 ? 40 : RACE).map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(rows[0].length).toBeLessThanOrEqual(20);
      expect(rows.every((r) => r.at(-1))).toBe(true);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });
});
