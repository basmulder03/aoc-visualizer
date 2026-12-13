import { example } from './example';
import { MAX_INPUT, dragon } from './solver';
import { draw } from './view';

const play = (input: string) => [...dragon(2)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2016 day 16 view', () => {
  it('ends with the whole checksum', () => {
    expect(play(example).at(-1)!.split('\n').at(-1)).toHaveLength(17);
  });

  it('keeps the same height and at most 28 columns', () => {
    for (const input of [example, '1', '10'.repeat(MAX_INPUT / 2)]) {
      const rows = play(input).map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, example).panels).toHaveLength(1);
  });
});
