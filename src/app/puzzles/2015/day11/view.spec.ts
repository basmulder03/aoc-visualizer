import { Part } from '../../puzzle';
import { example } from './example';
import { rotate } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...rotate(part)(input)].map(({ line, view }) => ({ line, text: draw(view).panels[0].text }));

describe('2015 day 11 view', () => {
  it('shows the candidate and marks a jump past a forbidden letter', () => {
    const steps = play(1, 'abchzzzz');
    expect(steps[1].text).toContain('candidate  abcjaaaa\n' + ' '.repeat(14) + '^ bumped');
  });

  it('ends on the answer', () => {
    const last = play(1, example).at(-1)!;
    expect(last.line).toBe('done');
    expect(last.text).toContain('candidate  abcdffaa');
    expect(last.text).toContain('valid');
  });

  it.each([1, 2] as const)('highlights all of the input while part %i searches', (part) => {
    const seen = [...rotate(part)(example)].map(({ view }) => draw(view).focus);
    expect(seen.at(0)).toBeUndefined();
    expect(seen.at(-1)).toBeUndefined();
    expect(new Set(seen.slice(1, -1))).toEqual(new Set(['all']));
  });

  it.each([1, 2] as const)('keeps part %i the same height', (part) => {
    const rows = play(part, 'zzzzzzzz').map(({ text }) => text.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(45);
  });
});
