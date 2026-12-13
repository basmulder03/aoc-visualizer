import { example } from './example';
import { MAX_PASSCODE, vault } from './solver';
import { draw } from './view';

const play = (part: 1 | 2, input: string) => [...vault(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2016 day 17 view', () => {
  it('keeps the same height and at most 28 columns, however long the path', () => {
    for (const input of [example, 'vault23', 'teapot', 'x'.repeat(MAX_PASSCODE)]) {
      const rows = [...play(1, input), ...play(2, input)].map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
    }
  });

  it('draws the doors of the current room only', () => {
    // Stopped at the first room, where the digest is known.
    const text = play(2, example)[1].split('\n');
    expect(text.slice(2, 6)).toEqual([
      expect.stringMatching(/^#{25}$/),
      expect.stringMatching(/^# {2}@ {2}[ #] {5}\| {5}\| {5}#$/),
      expect.stringMatching(/^#( {5}|#{5})\+ --- \+ --- \+ --- #$/),
      expect.stringContaining('#'),
    ]);
  });

  it('shows the end of a long path', () => {
    const end = play(2, example).at(-1)!;
    expect(end).toContain('path: 258 moves, from 169');
    expect(end).toContain('longest: 258');
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, example).panels).toHaveLength(1);
  });
});
