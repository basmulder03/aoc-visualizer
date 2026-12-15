import { Part } from '../../puzzle';
import { example } from './example';
import { duel, DuelView } from './solver';
import { draw, WIDTH } from './view';

const frames = (part: Part, input: string, pairs: number) =>
  [...duel(part, pairs)(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 15 view', () => {
  it('puts the lowest 16 bits side by side with a bar where they agree', () => {
    const last = frames(1, 'A 1\nB 1', 1).at(-1)!;
    expect(last).toContain('A  16807');
    expect(last).toContain('B  48271');
    expect(last).toContain('   0100000110100111');
    expect(last).toContain('   1011110010001111');
    expect(last).toContain('   they differ: no match');
  });

  it('says so when the pair matches', () => {
    const view: DuelView = {
      part: 1, pairs: 5, judged: 1, a: 0x7_0123, b: 0x3_0123, compared: true, matches: 1,
      passedA: [], passedB: [], skippedA: 0, skippedB: 0,
    };
    const text = draw(view, '').panels[0].text;
    expect(text).toContain('   ||||||||||||||||');
    expect(text).toContain('   16 bits agree: a match');
  });

  it('shows the values part 2 passes over', () => {
    const all = frames(2, example, 5);
    expect(all.some((f) => /^A skipped [1-9]/.test(f[10]))).toBe(true);
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow enough', (part) => {
    for (const input of [example, 'A 2147483646\nB 2147483646']) {
      const rows = frames(part, input, 1000);
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(WIDTH);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
