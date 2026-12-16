import { Part } from '../../puzzle';
import { example } from './example';
import { knot, MAX_CHARACTERS, MAX_SIZE } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...knot(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2017 day 10 view', () => {
  it('marks a span that goes around the end, then the new position', () => {
    const all = frames(1, 'size: 6\n4,4');
    expect(all[3]).toContain('  *5  *4   1   0  >2  *3');
    expect(all[4]).toContain('> position');
    expect(all.at(-1)).toContain('5 × 4 = 20');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    for (const input of [example, `size: ${MAX_SIZE}\n${'9,'.repeat(MAX_CHARACTERS / 2 - 1)}9`]) {
      const rows = frames(part, input).map((text) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });

  it.each([
    [1, ['', '12', '3', '']],
    [2, ['all', '', '1', '2', ',', ' ', '3', '', 'all', '']],
  ] as const)('highlights the length being used in part %i', (part, expected) => {
    const input = 'size: 64\n  12, 3\nsuffix: 1';
    const seen = [...knot(part)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : (focus ?? '');
    });
    expect(seen.filter((text, i) => text !== seen[i - 1])).toEqual(expected);
  });
});
