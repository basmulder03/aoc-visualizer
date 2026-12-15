import { Frame, Part } from '../../puzzle';
import { example } from './example';
import { disk, SIDE } from './solver';
import { CELL, COLOURS, draw, REGIONS } from './view';

const steps = (part: Part) => [...disk(part)(example)];

/** The red, green and blue of square `square`. */
function colour({ image }: Frame, square: number): number[] {
  const [x, y] = [(square % SIDE) * CELL, Math.floor(square / SIDE) * CELL];
  const p = (y * image!.width + x) * 4;
  return [...image!.pixels.slice(p, p + 3)];
}

describe('2017 day 14 view', () => {
  it('fills in a row for each hash', () => {
    const view = steps(1)[1].view;
    const frame = draw(view);
    expect([frame.image!.width, frame.image!.height]).toEqual([SIDE * CELL, SIDE * CELL]);
    expect(colour(frame, view.rows[0].indexOf('1'))).toEqual(COLOURS.used);
    expect(colour(frame, view.rows[0].indexOf('0'))).toEqual(COLOURS.free);
    expect(colour(frame, SIDE)).toEqual(COLOURS.unknown);
    expect(frame.input).toBe(`row 0: hash of "${example}-0"`);
  });

  it('shows the newest region in white and the ones before in colours', () => {
    const all = steps(2);
    const { order, starts } = all.at(-1)!.view;
    const early = all.find(({ line, view }) => line === 'take' && view.seen === 1)!;
    expect(colour(draw(early.view), order[0])).toEqual(COLOURS.current);
    const last = draw(all.at(-1)!.view);
    expect(colour(last, order[0])).toEqual(REGIONS[0]);
    expect(colour(last, order[starts[1]])).toEqual(REGIONS[1]);
    expect(colour(last, order.at(-1)!)).toEqual(COLOURS.current);
    // An earlier step draws as before, although the lists have grown since.
    expect(colour(draw(early.view), order[starts[1]])).toEqual(COLOURS.used);
  });

  it('draws nothing before the first step', () => {
    expect(draw(undefined)).toEqual({ panels: [] });
  });
});
