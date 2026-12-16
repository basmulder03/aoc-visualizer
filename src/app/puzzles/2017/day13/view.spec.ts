import { Part } from '../../puzzle';
import { example } from './example';
import { ScanView, scanners } from './solver';
import { draw, WIDTH } from './view';

const frames = (part: Part, input: string) =>
  [...scanners(part)(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 13 view', () => {
  it('marks the layers that catch the packet', () => {
    const last = frames(1, '0: 3\n1: 2\n6: 40').at(-1)!;
    expect(last).toContain('       0 [S..] !');
    expect(last).toContain('       1 [.S]');
    expect(last).toContain('>      6 [..S.............]');
  });

  it('shows each copy of the sieve', () => {
    const all = frames(2, '0: 2\n1: 3');
    expect(all.at(-1)).toContain('      +2 .');
    expect(all.at(-1)).toContain('smallest: 1');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow enough', (part) => {
    const big = '0: 10000\n999999: 9999\n3: 1\n4: 2';
    const wide = '0: 102\n1: 104\n2: 108\n3: 110\n4: 2';
    for (const input of [example, big, wide]) {
      const rows = frames(part, input);
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(WIDTH);
    }
  });

  it('fits two seven-digit repeats on the repeat line', () => {
    const view: ScanView = {
      part: 2,
      sieving: null,
      from: 110880,
      to: 1441440,
      open: 1,
      smallest: [],
      log: [],
      index: 0,
    };
    const line = draw(view, '').panels[0].text.split('\n').find((l) => l.includes('repeats'))!;
    expect(line).toBe('repeats 110880 -> 1441440');
    expect(line.length).toBeLessThanOrEqual(WIDTH);
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });

  it('highlights the layer, or the layers with the period sieved', () => {
    const input = '\n 1: 3\n\n  0: 2\n6: 3 \n';
    const one = [...scanners(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    const two = [...scanners(2)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(one).toEqual(['', '  0: 2', '  0: 2', ' 1: 3', '6: 3 ', '']);
    expect(two).toEqual(['', '  0: 2', '  0: 2', '  0: 2', '  0: 2', ' 1: 3+6: 3 ', ' 1: 3+6: 3 ', ' 1: 3+6: 3 ', ' 1: 3+6: 3 ', '']);
  });
});
