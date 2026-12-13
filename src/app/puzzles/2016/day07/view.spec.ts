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

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
