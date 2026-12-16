import { Frame } from '../../puzzle';
import { deliver } from './solver';
import { draw } from './view';

const art = (frame: Frame) => frame.panels[0].text;
const count = (frame: Frame, mark: string) => art(frame).split(mark).length - 1;

/** Draws every step of a run, one after the other. */
function play(input: string, couriers: 1 | 2 = 1): Frame[] {
  const frames: Frame[] = [];
  for (const { view } of deliver(couriers)(input)) frames.push(draw(view, input, frames.at(-1)));
  return frames;
}

describe('2015 day 3 view', () => {
  it('marks delivered houses and the courier', () => {
    const frame = play('>>>').at(-1)!;
    expect(art(frame)).toContain('###@');
  });

  it('tells the two couriers apart, and shows when they share a house', () => {
    expect(art(play('', 2)[0])).toContain('&');
    const frame = play('><>', 2).at(-1)!;
    expect(art(frame)).toContain('B##A');
    expect(frame.panels[0].label).toContain('following A');
  });

  it('forgets later deliveries after seeking backwards', () => {
    const input = '>>>>>';
    const steps = [...deliver(1)(input)];
    const end = draw(steps.at(-1)!.view, input);
    const early = steps.find(({ view }) => view.delivered === 1)!;
    const back = draw(early.view, input, end);
    expect(count(back, '#')).toBe(1);
    expect(count(back, '@')).toBe(1);
  });

  it('rebuilds the route when the input or the number of couriers changes', () => {
    const one = play('>>').at(-1)!;
    const view = [...deliver(1)('^^')].at(-1)!.view;
    expect(art(draw(view, '^^', one))).toBe(art(draw(view, '^^', { ...one, memo: undefined })));
    const two = [...deliver(2)('>>')].at(-1)!.view;
    expect(art(draw(two, '>>', one))).toContain('&');
  });

  it.each([1, 2] as const)('keeps the active courier of %i in the viewport', (couriers) => {
    const input = '>'.repeat(60) + '^'.repeat(30) + '<'.repeat(90) + 'v'.repeat(50);
    for (const frame of play(input, couriers)) {
      expect(art(frame)).toMatch(couriers === 1 ? /@/ : /[AB&]/);
      expect(new Set(art(frame).split('\n').map((row) => row.length))).toEqual(new Set([29]));
    }
  });

  it('highlights the current move, skipping other characters', () => {
    const input = '>x^\n<';
    const seen = [...deliver(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : (focus ?? '');
    });
    expect(seen.filter((text, i) => text !== seen[i - 1])).toEqual(['', '>', '^', '<', '']);
  });
});
