import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { GridView } from './solver';

/** The most columns and rows of the grid drawn. A bigger grid shows a window that follows the action. */
const ACROSS = 50;
const DOWN = 10;
/** Up to this many lines fit beside the pseudocode at full size, so 32 columns will do. */
const LINES = 12;
/** The sorted free sizes shown around the one the binary search looks at. */
const AROUND = 7;

/** Where a window of `shown` out of `all` starts, to have `focus` near its middle. */
const origin = (focus: number, shown: number, all: number) =>
  Math.min(Math.max(focus - (shown >> 1), 0), all - shown);

/** The marks of the nodes that are not plain data, most important last. */
function marks(view: GridView): Map<number, string> {
  const { part, width, node, room, empty, goal, walk, trail } = view;
  const at = new Map<number, string>();
  if (part === 1) {
    for (const i of room ?? []) at.set(i, 'o');
    if (node !== undefined) at.set(node, '@');
  } else {
    at.set(0, 'S');
    for (const i of walk ?? []) at.set(i, '+');
    for (const i of trail ?? []) at.set(i, '*');
    at.set(goal ?? width - 1, 'G');
    if (empty !== undefined) at.set(empty, '_');
  }
  return at;
}

/** A line of the sorted free sizes, the one looked at in brackets. */
function sorted(avail: number[], index: number): string {
  const first = origin(Math.min(index, avail.length - 1), Math.min(AROUND, avail.length), avail.length);
  const shown = avail.slice(first, first + AROUND).map((a, i) => (first + i === index ? `[${a}]` : `${a}`));
  if (index === avail.length) shown.push('[]');
  return `${first ? '… ' : ''}${shown.join(' ')}${first + AROUND < avail.length ? ' …' : ''}`;
}

let cached: { input: string; lines: Map<string, number> } | undefined;

/** The line of the input describing the node at `x`, `y`. */
function nodeLine(input: string, x: number, y: number) {
  if (cached?.input !== input) {
    const texts = input.split('\n').filter((text) => text.trim());
    const lines = new Map(texts.map((text, n) => [/node-x(\d+)-y(\d+)/.exec(text)?.slice(1).map(Number).join(), n]));
    cached = { input, lines: lines as Map<string, number> };
  }
  return line(input, cached.lines.get(`${x},${y}`)!);
}

/**
 * The grid, x across and y down, with a few lines on what is being looked at. 32 wide, more for a big
 * grid: the more columns, the smaller the text, so that the lines of a tall window fit too.
 */
export function draw(view: GridView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, width, height, walls, node, avail, index, count, steps, done } = view;
  const at = marks(view);
  const across = Math.min(width, ACROSS);
  const down = Math.min(height, DOWN);
  const focus = (part === 1 ? node : view.empty) ?? width - 1;
  const left = origin(focus % width, across, width);
  const top = origin(Math.floor(focus / width), down, height);
  // Small grids get a space between nodes.
  const gap = across <= 16 ? ' ' : '';
  const rows = Array.from({ length: down }, (_, y) =>
    Array.from({ length: across }, (_, x) => {
      const i = (top + y) * width + left + x;
      return at.get(i) ?? (walls?.[i] === '#' ? '#' : '.');
    }).join(gap),
  );
  const lines =
    part === 1
      ? [
          '@ node a   o has room for it',
          '',
          ...rows,
          '',
          index === undefined ? '' : 'avail, sorted:',
          index === undefined ? '' : sorted(avail!, index),
          done ? `result: ${count} pairs` : `count = ${count}`,
        ]
      : [
          '_ empty  G goal data  # wall',
          `S target  ${view.trail ? '* goal went' : '+ empty walks'}`,
          '',
          ...rows,
          '',
          done ? `result: ${view.trail ? steps : 0} moves` : `moves: ${steps}`,
        ];
  const window = across < width || down < height;
  const columns = Math.max(32, across, lines.length > LINES ? Math.ceil(3.3 * lines.length) : 0);
  return {
    panels: [
      {
        label: window ? `x ${left}–${left + across - 1}, y ${top}–${top + down - 1} of the grid` : 'the grid',
        text: lines.join('\n'),
        columns,
      },
    ],
    input: `${width} × ${height} nodes`,
    // The nodes are counted in grid order, not as listed, so no lines are dimmed.
    focus:
      done || view.start
        ? undefined
        : node === undefined
          ? 'all'
          : { ranges: [nodeLine(input, node % width, Math.floor(node / width))], dim: false },
  };
}
