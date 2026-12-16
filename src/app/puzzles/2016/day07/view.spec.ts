import { Part } from '../../puzzle';
import { addresses } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...addresses(part)(input)].map((step) => draw(step.view, input));

describe('2016 day 7 view', () => {
  it('marks the window and shows what was found and the count', () => {
    const texts = frames(2, 'lol[olo]').map(({ panels }) => panels[0].text);
    expect(texts[2]).toMatch(/^lol\[olo\]\n\^\^\^\n/);
    expect(texts.at(-1)).toContain('outside: lol\ninside:  olo\n\n=> counts\ncount so far: 1');
  });

  it('stays small and scrolls along a long address', () => {
    const input = 'ab'.repeat(90) + '[' + 'cd'.repeat(20) + ']zq';
    const all = frames(2, input);
    for (const { panels } of all) {
      const rows = panels[0].text.split('\n');
      expect(rows.length).toBeLessThanOrEqual(16);
      expect(Math.max(...rows.map((row) => row.length))).toBeLessThanOrEqual(36);
    }
    expect(all.at(-3)!.panels[0].text).toContain(']zq');
  });

  it.each([1, 2] as const)('keeps every row within 30 characters for part %i on a long address', (part) => {
    const input = (part === 1 ? 'abba[cddc]' : 'aba[bab]').repeat(part === 1 ? 20 : 25);
    expect(input).toHaveLength(200);
    for (const { panels } of frames(part, input)) {
      for (const row of panels[0].text.split('\n')) {
        expect(row.length).toBeLessThanOrEqual(30);
      }
    }
  });

  it.each([
    [1, ['', 'abba', 'abba', 'abba', 'abba', 'abba', '']],
    [2, ['', 'abba', 'abb', 'bba', 'abba', '']],
  ] as const)('highlights the address or the window in part %i', (part, expected) => {
    const input = '\n  abba \n';
    const seen = [...addresses(part)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(seen).toEqual(expected);
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
