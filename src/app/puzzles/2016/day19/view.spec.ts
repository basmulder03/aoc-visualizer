import { example } from './example';
import { circle, MAX_ELVES } from './solver';
import { draw } from './view';

const play = (part: 1 | 2, input: string) =>
  [...circle(part)(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2016 day 19 view', () => {
  it('marks the winner of each small circle', () => {
    expect(play(1, '4').at(-1)!.slice(0, 4)).toEqual([' 1*W', ' 2*W.', ' 3 ..W', ' 4*W...']);
  });

  it('keeps the same height and stays narrow', () => {
    for (const part of [1, 2] as const)
      for (const n of [1, 2, 27, Number(example), MAX_ELVES]) {
        const frames = play(part, String(n));
        expect(new Set(frames.map((f) => f.length))).toEqual(new Set([26]));
        expect(Math.max(...frames.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
      }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, example).panels).toHaveLength(1);
  });
});
