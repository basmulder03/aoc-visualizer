import { Frame } from '../../puzzle';
import { ride } from './solver';
import { draw } from './view';

const arrow = (frame: Frame) => frame.panels[0].text.match(/[\^v]/)?.[0] ?? '';

/** Draws every `stride`th step of a run, as playing at `rate` steps per second would. */
function play(input: string, rate: number, stride = 1, part: 1 | 2 = 1): Frame[] {
  const frames: Frame[] = [];
  [...ride(part === 2)(input)].forEach((step, i) => {
    if (i % stride === 0) frames.push(draw(step.view, input, frames.at(-1), rate));
  });
  return frames;
}

describe('2015 day 1 lift arrows', () => {
  it.each([1, 2] as const)('in part %i shows an arrow only on the step that moves', (part) => {
    const input = '()) ';
    const steps = [...ride(part === 2)(input)];
    const expected = steps.map(({ line }) => ({ up: '^', down: 'v' })[line] ?? '');
    expect(play(input, 0, 1, part).map(arrow)).toEqual(expected);
    expect(expected).toContain('v');
  });

  it('shows the movement of the instruction when stepping backward', () => {
    const input = '(()';
    let frame: Frame | undefined;
    const seen = [...ride(false)(input)]
      .reverse()
      .map(({ view }) => arrow((frame = draw(view, input, frame))));
    expect(seen.filter(Boolean)).toEqual(['v', '^', '^']);
  });

  it('puts the arrow on the side of the lift it is heading to', () => {
    const rows = (input: string) => play(input, 100).at(-1)!.panels[0].text.split('\n');
    const up = rows('(((');
    expect(up.findIndex((r) => r.includes('^'))).toBe(up.findIndex((r) => r.includes('[@]')) - 1);
    const down = rows(')))');
    expect(down.findIndex((r) => r.includes('v'))).toBe(
      down.findIndex((r) => r.includes('[@]')) + 1,
    );
  });

  it('keeps one arrow through small reversals at high speed', () => {
    const frames = play('((((()'.repeat(100), 100, 3);
    expect(new Set(frames.slice(1).map(arrow))).toEqual(new Set(['^']));
  });

  it('turns once the overall direction changes', () => {
    const frames = play('('.repeat(200) + ')'.repeat(200), 100, 7);
    const changes = frames.slice(1).map(arrow).filter((a, i, all) => a !== all[i - 1]);
    expect(changes).toEqual(['^', 'v']);
  });

  it('highlights the current instruction in the input', () => {
    const input = '\n  ( x\n\n )\n';
    const frames = play(input, 0);
    const seen = frames.map(({ focus }) =>
      focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : '',
    );
    expect(seen).toEqual(['', '(', '(', '(', ')', ')', ')', '']);
    expect(frames.at(-1)!.panels).toHaveLength(1);
    expect(frames.at(-1)!.input).toBeUndefined();
  });

  it('keeps every row of the shaft equally wide', () => {
    const frames = play('((((((((((' + '))))))))))))))))))))', 0);
    const widths = frames.flatMap((f) => f.panels[0].text.split('\n').map((r) => r.length));
    expect(new Set(widths).size).toBe(1);
  });
});
