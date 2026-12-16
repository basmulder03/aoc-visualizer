import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_LINES, MAX_OFFSET, jumpList } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...jumpList(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2017 day 5 view', () => {
  it('marks the pointer and says what happens', () => {
    const frames = play(1, '1\n-1');
    expect(frames[1]).toContain('>    0:         1\n     1:        -1\n');
    expect(frames[1]).toContain('read 1\njumps 0');
    expect(frames[2]).toContain('changed, now jump by 1');
    expect(frames.at(-1)).toContain('out past the end\njumps 3');
    expect(play(2, '-1').at(-1)).toContain('out before the start');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    // The widest numbers allowed: the first jump goes to the last line, the second leaves.
    const wide = [MAX_LINES - 1, ...Array(MAX_LINES - 2).fill(-MAX_OFFSET), MAX_OFFSET];
    for (const input of [example, wide.join('\n')]) {
      const rows = play(part, input).map((text) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length))).toEqual(new Set([12]));
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });

  it('highlights the offset at the pointer', () => {
    const input = '\n 1\n\n\t-1 \n';
    const seen = (part: Part) =>
      [...jumpList(part)(input)].map(({ view }) => {
        const { focus } = draw(view, input);
        return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
      });
    expect(seen(1)).toEqual(['', '1', '1', '-1', '-1', '-1', '1', '1', '1', '', '']);
    expect(seen(2)).toEqual(['', '1', '1', '-1', '-1', '-1', '1', '1', '1', '', '']);
  });
});
