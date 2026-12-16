import { example } from './example';
import { lift, LiftView, MAX_PAIRS } from './solver';
import { draw } from './view';

const text = (view: LiftView) => draw(view).panels[0].text;

describe('2016 day 11 view', () => {
  it('numbers the columns while searching and names them on the path', () => {
    const views = [...lift(1)(example)].map((step) => step.view);
    expect(text(views[0]).split('\n').slice(0, 5)).toEqual([
      '    p1 p2 p3',
      '4   .. .. ..',
      '3   .. .M .M',
      '2   .. .. G.',
      '1 E GM G. ..',
    ]);
    const last = views.at(-1)!;
    expect(text(last)).toMatch(/^ {4}ne ti ar\n4 E GM GM GM\n/);
    expect(text(views.at(-2)!)).toContain('lift took ');
  });

  it('keeps every line within 28 columns for the largest input', () => {
    const view: LiftView = {
      names: Array.from({ length: MAX_PAIRS }, () => 'same'),
      floors: Array(2 * MAX_PAIRS).fill(0),
      lift: 0,
      carried: [2 * MAX_PAIRS - 2, 2 * MAX_PAIRS - 1],
      replay: true,
      moves: 999_999,
      seen: 99_999_999,
      queued: 99_999_999,
    };
    for (const replay of [true, false]) {
      for (const line of text({ ...view, replay }).split('\n')) {
        expect(line.length).toBeLessThanOrEqual(28);
      }
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(1);
  });

  it.each([1, 2] as const)('highlights all of the input while part %i searches', (part) => {
    const seen = [...lift(part)(example)].map(({ view }) => draw(view).focus);
    expect(seen.at(0)).toBeUndefined();
    expect(seen.at(-1)).toBeUndefined();
    expect(new Set(seen.slice(1, -1))).toEqual(new Set(['all']));
  });
});
