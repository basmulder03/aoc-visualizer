import { Part } from '../../puzzle';
import { example } from './example';
import { capsule } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...capsule(part)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2016 day 15 view', () => {
  it('ends with every disc at the slot, the extra one too', () => {
    const rows = play(2, example).at(-1)!.split('\n').filter((row) => row.includes('|O'));
    expect(rows).toHaveLength(6);
    expect(rows.every((row) => row.endsWith('ok'))).toBe(true);
  });

  it('keeps the same height and at most 28 columns', () => {
    const large = Array.from({ length: 20 }, (_, i) => `Disc #${i + 1} has 1000 positions; at time=0, it is at position ${999 - i - (i ? 0 : 500)}.`);
    for (const input of [example, large.slice(0, 1).join('\n')]) {
      const rows = play(2, input).map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(1);
  });
});
