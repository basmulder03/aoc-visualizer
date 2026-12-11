import { Part } from '../../puzzle';
import { example } from './example';
import { lookAndSay } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...lookAndSay(part)(input)].map(({ line, view }) => ({ line, text: draw(view).panels[0].text }));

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

  it.each([1, 2] as const)('keeps part %i the same height', (part) => {
    const rows = play(part, example).map(({ text }) => text.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(rows.every((r) => r.at(-1))).toBe(true);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(45);
  });
});
