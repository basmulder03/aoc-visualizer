import { Part } from '../../puzzle';
import { MAX_BANKS, MAX_BLOCKS, reallocation } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...reallocation(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2017 day 6 view', () => {
  it('marks the banks and says what happens', () => {
    const frames = play(1, '2 0 0');
    expect(frames[2]).toContain('>  0        2 ################\n');
    expect(frames[4]).toContain('+  1        1');
    expect(frames[4]).toContain('each +0, 2 get 1 more');
    expect(frames.at(-1)).toContain('seen before: 6 cycles');
    expect(play(2, '2 0 0').at(-1)).toContain('from 1: loop of 5');
  });

  it('stays at most 30 columns with the widest numbers', () => {
    // Every bank full: the run is long, so only its first frames are drawn.
    const input = Array(MAX_BANKS).fill(MAX_BLOCKS).join(' ');
    let drawn = 0;
    for (const { view } of reallocation(1)(input)) {
      const rows = draw(view, input).panels[0].text.split('\n');
      expect(rows.length).toBe(MAX_BANKS + 2);
      expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(30);
      if (++drawn === 80) break;
    }
  });

  it('highlights the picked count, or all while recording', () => {
    const input = '0 12\t3\n';
    const seen = [...reallocation(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : (focus ?? '');
    });
    expect(seen.slice(0, 5)).toEqual(['', 'all', '12', '12', '12']);
    expect(seen.at(-1)).toBe('');
  });
});
