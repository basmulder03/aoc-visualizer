import { Part } from '../../puzzle';
import { example } from './example';
import { spinlock } from './solver';
import { around, draw, WIDTH } from './view';

const frames = (part: Part, input: string, rounds?: number) =>
  [...spinlock(part, rounds)(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 17 view', () => {
  it('shows the ring around the current value in brackets', () => {
    expect(around([0, 2, 1], 1, 1).replace(/ +/g, ' ').trim()).toBe('0 (2) 1');
    expect(around([0], 0, 1).replace(/ +/g, ' ').trim()).toBe('(0)');
    expect(around([5, 6, 7, 8, 9, 1], 0, 1).replace(/ +/g, ' ').trim()).toBe('9 1 (5) 6 7');
  });

  it('draws the first inserts one by one', () => {
    const rows = frames(1, '11');
    expect(rows[1][2]).toContain('(1)');
    expect(rows[2][2]).toContain('(2)');
  });

  it('shows the answer at the end of part 1', () => {
    expect(frames(1, '11').at(-1)).toContain('value after 2017: 297');
  });

  it('highlights a new value after 0 in part 2', () => {
    const rows = frames(2, '11', 20);
    expect(rows.filter((r) => r[5].startsWith('***')).map((r) => r[5])).toEqual(
      [1, 2, 3, 4, 7, 16].map((v) => `*** new value after 0: ${v}`),
    );
    expect(rows.at(-1)![4]).toBe('value after 0: 16');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow enough', (part) => {
    for (const input of [example, '0', '1', '1000000']) {
      const rows = frames(part, input, 100_000);
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(WIDTH);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
