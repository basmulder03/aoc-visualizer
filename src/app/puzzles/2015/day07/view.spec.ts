import { Part } from '../../puzzle';
import { example } from './example';
import { circuit } from './solver';
import { draw } from './view';

/** The picture after each step of a run. */
const play = (part: Part, input: string) =>
  [...circuit(part)(input)].map(({ line, view }) => ({ line, text: draw(view, input).panels[0].text }));

describe('2015 day 7 view', () => {
  it('shows the signals going into and out of a gate in binary', () => {
    const { text } = play(1, 'b AND c -> a\n6 -> b\n3 -> c').findLast((s) => s.line === 'compute')!;
    expect(text).toContain('b    00000000 00000110     6');
    expect(text).toContain('c    00000000 00000011     3');
    expect(text).toContain('     ------ AND ------');
    expect(text).toContain('a    00000000 00000010     2');
  });

  it('shows unknown signals and the stack while a wire is missing', () => {
    const { text } = play(1, 'b LSHIFT 2 -> a\n1 -> b').find((s) => s.line === 'need')!;
    expect(text).toContain('b    ???????? ????????     ?');
    expect(text).toContain('LSHIFT 2');
    expect(text).toContain('stack, 2 deep, top first:\nb  a');
  });

  it('highlights the line of the gate, except for the one replacing b', () => {
    const input = '\n  b -> a\n\n 1   -> b \n';
    const seen = [...circuit(2)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : '';
    });
    const [a, b] = ['  b -> a', ' 1   -> b '];
    expect(seen).toEqual(['', a, a, b, b, a, a, '', '', a, a, '', '', a, a, '']);
  });

  it('clips a long wire name used as a shift distance', () => {
    const { text } = play(1, '1 LSHIFT abcdefghi -> a\n1 -> abcdefghi').at(-1)!;
    expect(text).toContain('      LSHIFT abcdefg… \n');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow', (part) => {
    const chain = 'abcdefghij';
    const long = [...chain.slice(1)].map((wire, i) => `NOT ${wire} -> ${chain[i]}`);
    for (const input of [example, [...long, '65535 -> j'].join('\n')]) {
      const rows = play(part, input).map(({ text }) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
    }
  });
});
