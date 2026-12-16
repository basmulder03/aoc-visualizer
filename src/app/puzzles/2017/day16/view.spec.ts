import { Part } from '../../puzzle';
import { example } from './example';
import { promenade, PromenadeView } from './solver';
import { draw, WIDTH } from './view';

const frames = (part: Part, input: string, dances?: number) =>
  [...promenade(part, dances)(input)].map(({ view }) => draw(view).panels[0].text.split('\n'));

describe('2017 day 16 view', () => {
  it('marks the positions a move touched', () => {
    const rows = frames(1, 'x1/3,s2');
    expect(rows[1].slice(2, 5)).toEqual(['  adcbefghijklmnop', `   ^ ^${' '.repeat(12)}`, '  0123456789012345']);
    expect(rows[1]).toContain('swap positions 1 and 3');
    expect(rows[2][3]).toBe(`  ^^${' '.repeat(14)}`);
    expect(rows[2]).toContain('spin: last 2 to the front');
  });

  it('describes a partner move', () => {
    expect(frames(1, 'pa/c').at(-1)).toContain('swap programs a and c');
  });

  it('shows what part 2 compares and the cycle found', () => {
    const last = frames(2, 's0').at(-2)!;
    expect(last).toContain('same as after dance 0');
    expect(last).toContain('cycle length: 1 dances');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow enough', (part) => {
    for (const input of [example, 's16', 'x0/15,pa/p,s1']) {
      const rows = frames(part, input);
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(WIDTH);
    }
  });

  const used = (part: Part, input: string, dances?: number) =>
    [...promenade(part, dances)(input)].map(({ line, view }) => {
      const { focus } = draw(view);
      if (!focus || focus === 'all') return `${line} ${focus ?? ''}`;
      return `${line} ${focus.ranges.map((r) => input.slice(...r)).join('+')}`;
    });

  it('highlights the move being made', () => {
    expect(used(1, ' s1, x0/1\n')).toEqual(['start ', 'spin s1', 'exchange x0/1', 'done ']);
  });

  it('highlights a batch of moves from the first to the last', () => {
    const input = Array(1000).fill('s1').join(',');
    // The first 24 moves go one at a time, the rest in fives.
    expect(used(1, input)[25]).toBe('spin s1,s1,s1,s1,s1');
  });

  it('highlights all the moves for a whole dance, and nothing for the lines seen', () => {
    const steps = used(2, 's1', 100);
    expect(steps.slice(0, 4)).toEqual(['start ', 'check ', 'remember ', 'dance all']);
    expect(steps).toContain('finish all');
    expect(steps.at(-1)).toBe('done ');
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(1);
  });
});
