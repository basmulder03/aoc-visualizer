import { Part } from '../../puzzle';
import { example } from './example';
import { walk } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...walk(part)(input)].map(({ line, view }) => ({ line, text: draw(view).panels[0].text }));

describe('2015 day 12 view', () => {
  it('marks the current node and a skipped object', () => {
    const steps = play(2, '[1,{"a":"red","b":5}]');
    expect(steps.some(({ text }) => text.includes('> ') && text.includes('+1'))).toBe(true);
    expect(steps.find(({ line }) => line === 'skip')!.text).toContain('skipped');
  });

  it('shows negative numbers with a minus sign', () => {
    const steps = play(1, '[3,-1]');
    expect(steps.some(({ text }) => text.includes('+3'))).toBe(true);
    expect(steps.some(({ text }) => text.includes('-1') && !text.includes('+-'))).toBe(true);
  });

  it('ends on the total', () => {
    const last = play(1, example).at(-1)!;
    expect(last.line).toBe('done');
    expect(last.text).toContain('total  96');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow', (part) => {
    const deep = JSON.stringify(Array.from({ length: 80 }, (_, i) => ({ ['key' + i]: [i, 'a long string value here'] })));
    const rows = play(part, deep).map(({ text }) => text.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(45);
  });

  it('highlights all of the input while walking', () => {
    const seen = [...walk(1)('[1]')].map(({ view }) => draw(view).focus);
    expect(seen.slice(0, -1).every((focus) => focus === 'all')).toBe(true);
    expect(seen.at(-1)).toBeUndefined();
  });
});
