import { Frame, Part } from '../../puzzle';
import { example } from './example';
import { lights } from './solver';
import { draw } from './view';

/** The red, green and blue of the pixel showing light (x, y). */
function colour(frame: Frame, x: number, y: number): number[] {
  const { pixels, width } = frame.image!;
  const p = (Math.floor(y / 2) * width + Math.floor(x / 2)) * 4;
  return [...pixels.slice(p, p + 3)];
}
const OFF = [24, 28, 44];
const ON = [255, 214, 74];
const PINK = [255, 64, 160];

describe('2015 day 6 view', () => {
  it('shows lit and dark lights, and outlines the current rectangle', () => {
    const input = 'turn on 100,100 through 299,299';
    const steps = [...lights(1)(input)];
    const reading = draw(steps[1].view, input);
    expect(colour(reading, 100, 100)).toEqual(PINK);
    expect(colour(reading, 200, 200)).toEqual(OFF);
    expect(reading.input).toBeUndefined();
    const done = draw(steps.at(-1)!.view, input, reading);
    expect(colour(done, 100, 100)).toEqual(ON);
    expect(colour(done, 300, 300)).toEqual(OFF);
  });

  it('highlights the line of the current instruction', () => {
    const input = '\n  turn on 0,0 through 1,1\n\nnot one\n  \n toggle 2,2 through 3,3\n';
    const seen = [...lights(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : undefined;
    });
    expect(seen[0]).toBeUndefined();
    expect(seen.at(-1)).toBeUndefined();
    expect([...new Set(seen.slice(1, -1))]).toEqual([
      '  turn on 0,0 through 1,1',
      ' toggle 2,2 through 3,3',
    ]);
  });

  // Enough instructions to go back past several saved grids.
  const long = Array.from({ length: 90 }, (_, i) => {
    const action = ['turn on', 'toggle', 'turn off'][i % 3];
    return `${action} ${i * 7},${i * 5} through ${i * 7 + 300},${i * 5 + 40}`;
  }).join('\n');

  it.each([1, 2] as const)('draws the same after seeking backwards in part %i', (part: Part) => {
    for (const input of [example, long]) {
      const steps = [...lights(part)(input)];
      let frame = draw(steps.at(-1)!.view, input);
      for (const at of [0.9, 0.6, 0.59, 0.1, 0.8, 0]) {
        const { view } = steps[Math.floor(at * (steps.length - 1))];
        frame = draw(view, input, frame);
        expect(frame.image!.pixels).toEqual(draw(view, input).image!.pixels);
      }
    }
  }, 30_000);

  it('starts over when the part changes', () => {
    const end = (part: Part) => [...lights(part)(example)].at(-1)!.view;
    const one = draw(end(1), example);
    expect(draw(end(2), example, one).image!.pixels).toEqual(draw(end(2), example).image!.pixels);
  });
});
