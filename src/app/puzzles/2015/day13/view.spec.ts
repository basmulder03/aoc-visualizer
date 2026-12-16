import { Part } from '../../puzzle';
import { example } from './example';
import { seating } from './solver';
import { draw } from './view';

/** The picture after each step of a run. */
const play = (part: Part, input: string) =>
  [...seating(part)(input)].map(({ line, view }) => ({ line, frame: draw(view, input) }));

const text = (frame: { panels: readonly { text: string }[] }) => frame.panels[0].text;

describe('2015 day 13 view', () => {
  it('shows the guest being seated next to the one before, and whether it is kept', () => {
    const steps = play(1, example);
    const [first, kept] = [steps[1], steps[2]];
    expect(text(first.frame)).toContain('C, then B');
    expect(text(first.frame)).toContain('C to B  -1');
    expect(text(first.frame)).toContain('pair   +7');
    expect(text(first.frame)).toContain('first one');
    expect(first.frame.input).toBe('Cora and Bram: -1, +8');
    expect(text(kept.frame)).toContain('kept');
  });

  it('highlights both feelings of the pair, and nothing for Me', () => {
    const input = `\n${example.replace('\n', '\n\n  ')}`;
    const seen = play(2, input).map(({ frame: { focus } }) =>
      focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r).trim()) : focus,
    );
    expect(seen.slice(0, 2)).toEqual([undefined, undefined]);
    const pair = seen.find((focus) => Array.isArray(focus))!;
    expect(pair).toHaveLength(2);
    const [a, b] = pair.map((text) => text.split(' '));
    expect([a[0], a.at(-1)]).toEqual([b.at(-1)!.slice(0, -1), `${b[0]}.`]);
    expect(seen.at(-1)).toBeUndefined();
  });

  it('ends with the seating in order and the total', () => {
    const { frame } = play(1, example).at(-1)!;
    expect(text(frame)).toContain('best seating:');
    expect(text(frame)).toContain('ADCB');
    expect(text(frame)).toContain('total 40');
  });

  it.each([1, 2] as const)('keeps part %i the same height, narrow and short', (part) => {
    const long = 'A'.repeat(500);
    const names = [...'abcdefghijk'].map((c) => c.repeat(40));
    const wide = names
      .flatMap((a) => names.filter((b) => b !== a).map((b) => `${a} would gain 999999 happiness units by sitting next to ${b}.`))
      .slice(0, 40)
      .join('\n');
    const small = `${long} would lose 5 happiness units by sitting next to B.`;
    for (const input of [example, small, wide]) {
      const rows = play(part, input).map(({ frame }) => text(frame).split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(rows[0].length).toBeLessThanOrEqual(20);
      expect(rows.every((r) => r.at(-1))).toBe(true);
      expect(rows.flat().reduce((most, r) => Math.max(most, r.length), 0)).toBeLessThanOrEqual(30);
    }
  });

  it('draws every guest of a full table', () => {
    const names = [...'abcdefghijkl'];
    const full = names
      .flatMap((a) => names.filter((b) => b !== a).map((b) => `${a} would gain 1 happiness units by sitting next to ${b}.`))
      .join('\n');
    const { frame } = play(1, full).at(-1)!;
    const picture = text(frame).split('\n').slice(1, 8).join('\n');
    for (const c of 'ABCDEFGHIJKL') expect(picture).toContain(c);
  });
});
