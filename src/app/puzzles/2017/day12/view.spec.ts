import { Part } from '../../puzzle';
import { example } from './example';
import { groups, ROWS, WIDTH } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...groups(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

const map = (frame: string) => frame.split('\n').slice(4, 4 + ROWS);

describe('2017 day 12 view', () => {
  it('shows one cell per program, in order, and the current one', () => {
    const all = frames(1, '0 <-> 1\n2 <-> 3\n4 <-> 1');
    expect(map(all[0])[0]).toBe('#....'.padEnd(WIDTH));
    expect(map(all[1])[0]).toBe('@....'.padEnd(WIDTH));
    expect(map(all.at(-1)!)[0]).toBe('##..#'.padEnd(WIDTH));
  });

  it('marks finished groups and the current group apart in part 2', () => {
    const all = frames(2, '0 <-> 1\n2 <-> 3\n4 <-> 4');
    expect(map(all.at(-1)!)[0]).toBe('#####'.padEnd(WIDTH));
    // Mid-way: the first group is done, the second is being walked.
    expect(all.some((f) => map(f)[0] === '##*@.'.padEnd(WIDTH))).toBe(true);
  });

  it('lets a cell stand for several programs when there are many', () => {
    const lines = Array.from({ length: 1000 }, (_, i) => `${i} <-> ${i + 1}`);
    const all = frames(1, lines.join('\n'));
    expect(map(all.at(-1)!).join('')).toMatch(/^#+ *$/);
    expect(all.some((f) => map(f).join('').includes('o'))).toBe(true);
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow enough', (part) => {
    const big = Array.from({ length: 3000 }, (_, i) => `${i} <-> ${i % 7 ? i + 1 : 0}, 99999999${i % 10}`);
    for (const input of [example, '0 <-> 0', big.join('\n')]) {
      const rows = frames(part, input).map((text) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(WIDTH);
      expect(map(rows[0].join('\n'))).toHaveLength(ROWS);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });

  it('highlights the line of the program visited', () => {
    const input = '\n2 <-> 2\n\n  0 <-> 1\n1 <-> 0 \n';
    const seen = (part: Part) =>
      [...groups(part)(input)].map(({ view }) => {
        const { focus } = draw(view, input);
        return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
      });
    expect(seen(1)).toEqual(['', '  0 <-> 1', '  0 <-> 1', '1 <-> 0 ', '']);
    expect(seen(2)).toEqual(['', '  0 <-> 1', '  0 <-> 1', '1 <-> 0 ', '', '2 <-> 2', '']);
  });
});
