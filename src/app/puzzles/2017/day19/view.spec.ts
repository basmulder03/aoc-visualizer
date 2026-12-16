import { Part } from '../../puzzle';
import { example } from './example';
import { follow, WINDOW } from './solver';
import { part1, part2 } from './pseudocode';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...follow(part)(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 19 view', () => {
  it('shows the walker, the trail and the letters', () => {
    const all = frames(1, example);
    expect(all[0].join('\n')).toContain('@');
    expect(all[0]).toContain('letters: -');
    expect(all.some((rows) => rows.join('\n').includes('*'))).toBe(true);
    expect(all.at(-1)).toContain('letters: ABCDE');
    expect(frames(2, example).at(-1)).toContain('cells: 49');
  });

  it.each([1, 2] as const)('keeps part %i the same height, narrow, and in a window on a big diagram', (part) => {
    const big = Array.from({ length: 150 }, (_, i) => (i < 149 ? '|'.padStart(120) : 'Z'.padStart(120))).join('\n');
    for (const input of [example, big]) {
      const all = frames(part, input);
      expect(new Set(all.map((r) => r.length)).size).toBe(1);
      for (const rows of all) expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(WINDOW.columns + 2);
    }
  });

  it('highlights the character under the walker', () => {
    const input = '  |\r\n  A\n\n';
    const seen = [...follow(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : (focus ?? '');
    });
    expect(seen).toEqual(['', 'A', 'A', '']);
  });

  it('refers to lines of the pseudocode that exist', () => {
    for (const [part, code] of [[1, part1], [2, part2]] as const) {
      const names = new Set(code.map((l) => l.name));
      for (const { line } of follow(part)(example)) expect(names).toContain(line);
    }
  });
});
