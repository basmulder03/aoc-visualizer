import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_SALT, oneTimePad } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...oneTimePad(part)(input)].map(({ line, view }) => ({ line, view, text: draw(view, input).panels[0].text }));

describe('2016 day 14 view', () => {
  it.each([1, 2] as const)('part %i keeps the same height and at most 28 columns', (part) => {
    const frames = [draw(undefined, example).panels[0].text, ...play(part, example).map((f) => f.text)];
    const rows = frames.map((t) => t.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
  }, 120_000); // Part 2 is over 30 million hashes.

  it('marks the triple and the five, and says when there is no five', () => {
    const frames = play(1, example);
    const { view, text } = frames.find((f) => f.line === 'key')!;
    expect(text).toContain('^^^');
    expect(text).toContain(`latest five: j = ${view.confirm!.index}`);
    expect(text).toContain('key 1!');
    expect(text).toMatch(/^keys \[#*\.+\] 1$/m);
    expect(frames.find((f) => f.line === 'reject')!.text).toContain('not a key');
    expect(frames.at(-1)!.text).toContain('key 64 is at index');
  }, 30_000);

  it('clips a long salt', () => {
    const rows = draw(undefined, 'a'.repeat(MAX_SALT)).panels[0].text.split('\n');
    expect(Math.max(...rows.map((r) => r.length))).toBe(28);
  });
});
