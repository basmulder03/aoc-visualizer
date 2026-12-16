import { Part } from '../../puzzle';
import { example } from './example';
import { clockSignal } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...clockSignal(part)(input)].map(({ line, view }) => ({ line, text: draw(view, input).panels[0].text.split('\n') }));

describe('2016 day 25 view', () => {
  const all = frames(1, example);

  it('marks the value that broke the pattern', () => {
    const { text } = all.find(({ line }) => line === 'wrong')!;
    expect(text).toContain('1 |  ##');
    expect(text).toContain('0 |##  ##XX');
    expect(text).toContain('sent 0, not 1:');
  });

  it('ends on the answer, with the last values as a square wave', () => {
    const { text } = all.at(-1)!;
    expect(text.slice(0, 2)).toEqual(['try a = 9   ← the answer', 'a = 1 to 8 failed']);
    // Nine values sent: 0 1 0 1 0 1 0 1 0.
    expect(text).toContain('1 |  ##  ##  ##  ##');
    expect(text).toContain('0 |##  ##  ##  ##  ##');
    expect(text).toContain('same state as 8 values ago:');
  });

  it('marks all eight lines of a division loop, and six of a multiply loop', () => {
    for (const [name, length] of [['divide', 8], ['multiply', 6]] as const) {
      const { text } = all.find(({ line }) => line === name)!;
      expect(text.filter((line) => line.startsWith('>'))).toHaveLength(length);
    }
  });

  it('says when a start halts', () => {
    const halt = frames(1, 'dec a\njnz a 2\njnz 1 4\nout 0\nout 1\njnz 1 -2').find(({ line }) => line === 'halt')!;
    expect(halt.text).toContain('halted: the signal ends,');
  });

  it('keeps the same height and at most 28 columns', () => {
    const big = 'cpy 999999999999999 b\ncpy 999999999999999 c\nout 0\nout 1\njnz 0 -123456789012345\njnz 1 -3';
    for (const input of [example, big, 'out 0\nout 1\njnz 1 -2', 'dec a\njnz a 2\nout 123456\nout 0\nout 1\njnz 1 -2']) {
      const rows = frames(1, input).map(({ text }) => text);
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
    }
  });

  it('says there is no part 2', () => {
    expect(frames(2, example)[0].text).toContain('There is no part 2.');
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, '').panels).toHaveLength(1);
  });

  it('highlights the line just run', () => {
    const input = '\n  out 0\n\n out 1 \njnz 1 -2\n';
    const seen = [...clockSignal(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : [];
    });
    expect(seen.slice(0, 4)).toEqual([[], ['  out 0'], [' out 1 '], ['jnz 1 -2']]);
  });
});
