import { Frame, Part } from '../../puzzle';
import { example } from './example';
import { lights } from './solver';
import { draw } from './view';

const OFF = [24, 28, 44];
const ON = [255, 214, 74];
const CORNER = [255, 64, 160];

/** The red, green and blue of the pixel at (x, y). */
function colour(frame: Frame, x: number, y: number): number[] {
  const { pixels, width } = frame.image!;
  const p = (y * width + x) * 4;
  return [...pixels.slice(p, p + 3)];
}

const steps = (part: Part, input: string) => [...lights(part)(input)];

describe('2015 day 18 view', () => {
  it('enlarges a small grid and draws on lights with an edge', () => {
    const frame = draw(steps(1, '#.\n.#')[0].view);
    expect(frame.image!.width).toBe(300);
    expect(frame.image!.height).toBe(300);
    expect(colour(frame, 75, 75)).toEqual(ON);
    expect(colour(frame, 225, 75)).toEqual(OFF);
    expect(colour(frame, 0, 0)).toEqual(OFF);
    expect(frame.image!.pixels[3]).toBe(255);
  });

  it('draws a 100 × 100 grid at 3 pixels per light', () => {
    const input = Array.from({ length: 100 }, (_, y) => '.'.repeat(y) + '#' + '.'.repeat(99 - y)).join('\n');
    const frame = draw(steps(1, input)[0].view);
    expect([frame.image!.width, frame.image!.height]).toEqual([300, 300]);
    expect(colour(frame, 31 * 3 + 1, 31 * 3 + 1)).toEqual(ON);
    expect(colour(frame, 30 * 3, 31 * 3)).toEqual(OFF);
  });

  it('shows stuck corners in pink in part 2 only', () => {
    const view = steps(2, '...\n...\n...')[1].view;
    expect(colour(draw(view), 5, 5)).toEqual(CORNER);
    expect(colour(draw(view), 295, 295)).toEqual(CORNER);
    expect(colour(draw({ ...view, part: 1 }), 150, 150)).toEqual(OFF);
    const lit = draw(steps(1, '#..\n...\n...')[0].view);
    expect(colour(lit, 50, 50)).toEqual(ON);
  });

  it('names the generation, and draws what the step carries (so stepping back works)', () => {
    const all = steps(1, example);
    const first = draw(all[0].view);
    draw(all[40].view);
    const again = draw(all[0].view);
    expect(again.image!.pixels).toEqual(first.image!.pixels);
    expect(draw(all[40].view).input).toBe('12 × 12 lights, generation 40');
    expect(draw(all[40].view).image!.pixels).not.toEqual(first.image!.pixels);
  });

  it('draws nothing for no lights, or before the first step', () => {
    expect(draw(undefined)).toEqual({ panels: [] });
    expect(draw(steps(1, '')[0].view)).toEqual({ panels: [] });
  });

  it.each([1, 2] as const)('highlights all of the input while part %i runs', (part) => {
    const seen = steps(part, example).map(({ view }) => draw(view).focus);
    expect(seen.at(0)).toBeUndefined();
    expect(seen.at(-1)).toBeUndefined();
    expect(new Set(seen.slice(1, -1))).toEqual(new Set(['all']));
  });
});
