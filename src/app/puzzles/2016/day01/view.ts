import { Focus, Frame } from '../../puzzle';
import { HEADINGS, parse, Point, turned, WalkView } from './solver';

const WIDTH = 29;
const HEIGHT = 17;

/** The corners of the whole walk, and the map that fits them, worked out once per input. */
interface Memo {
  input: string;
  /** Where each instruction ends; entry 0 is the start. */
  path: Point[];
  /** Blocks along each side of the square that one character shows. */
  scale: number;
  left: number;
  bottom: number;
}

function survey(input: string): Memo {
  const path: Point[] = [[0, 0]];
  let [x, y, heading] = [0, 0, 0];
  let [minX, maxX, minY, maxY] = [0, 0, 0, 0];
  for (const { turn, blocks } of parse(input).instructions) {
    heading = turned(heading, turn);
    x += HEADINGS[heading][0] * blocks;
    y += HEADINGS[heading][1] * blocks;
    path.push([x, y]);
    [minX, maxX] = [Math.min(minX, x), Math.max(maxX, x)];
    [minY, maxY] = [Math.min(minY, y), Math.max(maxY, y)];
  }
  const [across, up] = [maxX - minX + 1, maxY - minY + 1];
  const scale = Math.max(1, Math.ceil(across / WIDTH), Math.ceil(up / HEIGHT));
  // The walk is centred on the map.
  const left = minX - Math.floor((WIDTH * scale - across) / 2);
  const bottom = minY - Math.floor((HEIGHT * scale - up) / 2);
  return { input, path, scale, left, bottom };
}

/** The instruction being walked. */
function focus(view: WalkView | undefined, input: string): Focus | undefined {
  if (!view || view.index < 0 || view.done) return undefined;
  const instruction = /[^,\s]+/y;
  instruction.lastIndex = view.index;
  instruction.test(input);
  return { ranges: [[view.index, instruction.lastIndex]] };
}

export function draw(view: WalkView | undefined, input: string, previous?: Frame): Frame {
  let memo = previous?.memo as Memo | undefined;
  // A memo of another input (or another day) is of no use.
  if (memo?.input !== input || !memo.scale) memo = survey(input);
  const { path, scale, left, bottom } = memo;

  const rows = Array.from({ length: HEIGHT }, () => Array<string>(WIDTH).fill('.'));
  const cell = ([x, y]: Point): Point => [
    Math.floor((x - left) / scale),
    HEIGHT - 1 - Math.floor((y - bottom) / scale),
  ];
  const mark = (point: Point, char: string) => {
    const [column, row] = cell(point);
    rows[row][column] = char;
  };
  const here: Point = [view?.x ?? 0, view?.y ?? 0];
  const walked = view?.walked ?? 0;
  for (let i = 0; i < walked; i++) {
    const [column, row] = cell(path[i]);
    const [toColumn, toRow] = cell(i === walked - 1 ? here : path[i + 1]);
    for (let r = Math.min(row, toRow); r <= Math.max(row, toRow); r++) {
      for (let c = Math.min(column, toColumn); c <= Math.max(column, toColumn); c++) {
        rows[r][c] = '#';
      }
    }
  }
  mark([0, 0], 'S');
  mark(here, view?.found ? 'X' : '@');

  const size = scale === 1 ? '1 block' : `${scale} × ${scale} blocks`;
  const label = `S start  @ you  X twice  (1 char = ${size})`;
  return {
    panels: [{ label, text: rows.map((row) => row.join('')).join('\n'), fit: HEIGHT }],
    focus: focus(view, input),
    memo,
  };
}
