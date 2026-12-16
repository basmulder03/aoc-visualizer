import { Part } from '../../puzzle';
import { example } from './example';
import { literals } from './solver';
import { draw } from './view';

/** The picture after each step of a run. */
const play = (part: Part, input: string) =>
  [...literals(part)(input)].map(({ line, view }) => ({
    line,
    text: draw(view, input).panels[0].text,
  }));

describe('2015 day 8 view', () => {
  it('marks the characters of an escape and shows what they stand for', () => {
    const { text } = play(1, String.raw`"a\x41"`).find((s) => s.line === 'hex')!;
    expect(text).toContain(' "a\\x41"\n   ^^^^\n\\x41  is  A\nin memory:\n aA\n');
  });

  it('shows how a quote is encoded', () => {
    const { text } = play(2, '""').find((s) => s.line === 'escape')!;
    expect(text).toContain(' ""\n ^\n"  becomes  \\"\nencoded:\n "\\"\n');
  });

  it('highlights the literal, then the characters being read', () => {
    const input = String.raw`
  "a\x41" `;
    const seen = [...literals(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : '';
    });
    expect(seen).toEqual(['', '"a\\x41"', 'a', '\\x41', '']);
  });

  it('shows a dot for a byte that cannot be printed', () => {
    const { text } = play(1, String.raw`"\x07"`).find((s) => s.line === 'hex')!;
    expect(text).toContain('\\x07  is  ·');
  });

  it('shows the start of a long line when opening it, and its end when closing', () => {
    const steps = play(2, `"${'a'.repeat(40)}"`);
    const open = steps.find((s) => s.line === 'open')!;
    expect(open.text).toContain(` "${'a'.repeat(23)}…`);
    const close = steps.find((s) => s.line === 'close')!;
    expect(close.text).toContain(`…${'a'.repeat(23)}"`);
  });

  it.each([1, 2] as const)('ends part %i with the answer and no current line', (part) => {
    const { text } = play(part, '"abc"').at(-1)!;
    expect(text).toContain(part === 1 ? 'code − memory = 2' : 'encoded − code = 4');
    expect(text).not.toContain('abc');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow', (part) => {
    const long = `"${String.raw`abc\\\"\x41`.repeat(20)}"`;
    for (const input of [example, long, `""\n${long}\n""`, '']) {
      const rows = play(part, input).map(({ text }) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
    }
  });
});
