import { Part } from '../../puzzle';
import { example } from './example';
import { gridData } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...gridData(part)(input)].map(({ line, view }) => ({ line, panel: draw(view, input).panels[0] }));

/** A grid of data with the empty node in the bottom left corner. */
const open = (width: number, height: number) =>
  Array.from({ length: width * height }, (_, i) => {
    const [x, y] = [i % width, Math.floor(i / width)];
    const used = x === 0 && y === height - 1 ? 0 : 30;
    return `/dev/grid/node-x${x}-y${y} 45T ${used}T ${45 - used}T 0%`;
  }).join('\n');

describe('2016 day 22 view', () => {
  it('shows the empty node, the walls, the goal data and the way it went', () => {
    const all = frames(2, example);
    expect(all[0].panel.text.split('\n').slice(3, 8)).toEqual([
      'S . . . . . G',
      '. . . . . . .',
      '. . # # # # #',
      '. . . . . . .',
      '. . . . . _ .',
    ]);
    expect(all.at(-1)!.panel.text).toContain('G _ * * * * *');
    expect(all.at(-1)!.panel.text).toContain('result: 38 moves');
  });

  it('marks the node counted and the nodes with room for it', () => {
    const [, , taken, ...rest] = frames(1, open(3, 2));
    expect(taken.panel.text).toContain('@ . .\n. . .');
    const counted = rest.find(({ line }) => line === 'count')!.panel.text;
    expect(counted).toContain('@ . .\no . .');
    expect(counted).toContain('15 15 15 15 15 [45]');
  });

  it('stays narrow and keeps the same height', () => {
    for (const part of [1, 2] as const) {
      const all = frames(part, example).map(({ panel }) => panel.text.split('\n'));
      expect(new Set(all.map((lines) => lines.length)).size).toBe(1);
      expect(Math.max(...all.flat().map((line) => line.length))).toBeLessThanOrEqual(32);
    }
  });

  it('shows a window of a grid too big to draw whole', () => {
    for (const part of [1, 2] as const) {
      for (const { panel } of frames(part, open(100, 50))) {
        const lines = panel.text.split('\n');
        expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(panel.columns!);
        // Few enough lines for the text size: the columns set it, and the height follows.
        expect(lines.length * 3.3).toBeLessThanOrEqual(panel.columns!);
        expect(panel.label).toMatch(/of the grid$/);
      }
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, '').panels).toHaveLength(1);
  });

  it('highlights the node being counted in part 1, and in part 2 all of them', () => {
    const [head, ...nodes] = open(3, 2).split('\n');
    const input = 'root@ebhq-gridcenter# df -h\n' + [...nodes.reverse(), '', head].join('\n');
    const seen = (part: Part) =>
      [...gridData(part)(input)].map(({ line, view }) => {
        const { focus } = draw(view, input);
        return { line, focus: focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : focus };
      });
    const one = seen(1);
    expect(one.slice(0, 2).map(({ focus }) => focus)).toEqual(['all', undefined]);
    expect(one[2].focus).toMatch(/node-x0-y0 /);
    expect(one.at(-1)!.focus).toBeUndefined();
    const two = seen(2).map(({ focus }) => focus);
    expect([two[0], two.at(-1)]).toEqual([undefined, undefined]);
    expect(new Set(two.slice(1, -1))).toEqual(new Set(['all']));
  });
});
