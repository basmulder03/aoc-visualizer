import { Part } from '../../puzzle';
import { example } from './example';
import { lookAndSay } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...lookAndSay(part)(input)].map(({ line, view }) => ({ line, text: draw(view, input).panels[0].text }));

describe('2015 day 10 view', () => {
  it('marks the run being read and shows what is written', () => {
    const steps = play(1, '1');
    expect(steps[1].line).toBe('read');
    expect(steps[1].text).toContain('reading  1\n         ^\nwriting  -');
    expect(steps[2].text).toContain('writing  11');
  });

  it('shows the growth at the end of a round', () => {
    const next = play(1, '1').find(({ line }) => line === 'next')!;
    expect(next.text).toContain('next   2  (x2.000)');
  });

  it('highlights the run read in round 1, then the whole input', () => {
    const input = ' 112\n';
    const seen = [...lookAndSay(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : focus;
    });
    expect(seen.slice(0, 6)).toEqual([undefined, '11', '11', '2', '2', 'all']);
    expect(seen.slice(6, -1).every((focus) => focus === 'all')).toBe(true);
    expect(seen.at(-1)).toBeUndefined();
  });

  it.each([1, 2] as const)('keeps part %i the same height', (part) => {
    const rows = play(part, example).map(({ text }) => text.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(rows.every((r) => r.at(-1))).toBe(true);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(45);
  });
});
