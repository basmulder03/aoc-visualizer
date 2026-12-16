import { Part } from '../../puzzle';
import { example } from './example';
import { toggling } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...toggling(part)(input)].map(({ line, view }) => ({ line, text: draw(view, input).panels[0].text.split('\n') }));

describe('2016 day 23 view', () => {
  it('shows where a starts and how to set it', () => {
    expect(frames(1, 'inc b')[0].text.slice(0, 2)).toEqual(["a starts at 7 (puzzle's)", 'set by "part 1 a: <n>"']);
    expect(frames(2, 'part 2 a: 31\ninc b')[0].text.slice(0, 2)).toEqual([
      'a starts at 31 (input)',
      'set by "part 2 a: <n>"',
    ]);
  });

  it('says what a toggle changed, and keeps the line marked', () => {
    const all = frames(1, example);
    const toggle = all.find(({ line }) => line === 'tgl')!.text.join('\n');
    expect(toggle).toContain('toggled line 16:\n  inc c → dec c');
    expect(toggle).toContain(' * 16  dec c');
  });

  it('marks all six lines of a multiply loop', () => {
    const { text } = frames(1, example).find(({ line }) => line === 'multiply')!;
    expect(text.filter((line) => line.startsWith('>'))).toHaveLength(6);
    expect(text).toContain('a += 6 × 6');
  });

  it('shows a count of up to 10 billion in full', () => {
    const { view } = [...toggling(1)(example)].find(({ line }) => line === 'multiply')!;
    const big = draw({ ...view!, multiplied: { to: 'a', count: 1, times: 10_000_000_000 } }, example).panels[0].text.split('\n');
    expect(big).toContain('  60000000000 instrs at once');
    expect(big.every((line) => line.length <= 28)).toBe(true);
  });

  it('keeps the same height and at most 28 columns', () => {
    const long = 'part 1 a: 999999999999999\ncpy a b\ninc b\ndec a\njnz a -2\njnz 123456789012345 -123456789012345';
    for (const input of [example, long, 'inc a', 'tgl 1\njnz 1 1']) {
      const rows = frames(1, input).map(({ text }) => text);
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, '').panels).toHaveLength(1);
  });

  it('highlights the lines just run, passing over blank lines and starting values', () => {
    const input = '\npart 1 a: 2\n  cpy a b\n\n part 2 a: 3\ninc c \n dec b\njnz b -2\n';
    const seen = [...toggling(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : [];
    });
    expect(seen).toEqual([[], ['  cpy a b'], ['inc c ', ' dec b', 'jnz b -2'], []]);
  });
});
