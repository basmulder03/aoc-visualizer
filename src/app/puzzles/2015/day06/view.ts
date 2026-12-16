import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { apply, Instruction, LightsView, parse, SIZE } from './solver';

/** The picture is half the grid's size: each pixel averages 2 × 2 lights. */
const PIXELS = SIZE / 2;
const OFF = [24, 28, 44];
const ON = [255, 214, 74];
const OUTLINE = [255, 64, 160];
const OUTLINE_WIDTH = 3;
/** Brightness from which a light is drawn fully lit in part 2. */
const FULL = 30;
/** At least this many instructions between saved grids, and at most this many saved. */
const SPACING = 25;
const CHECKPOINTS = 12;

/** The grid as last drawn: all of the first `done` instructions and `rows` rows of the next. */
interface Memo {
  input: string;
  part: number;
  instructions: Instruction[];
  grid: Int32Array;
  done: number;
  rows: number;
  /** Copies of the grid after every `spacing` instructions, to go back without starting over. */
  spacing: number;
  checkpoints: Map<number, Int32Array>;
}

function start(input: string, part: number): Memo {
  const instructions = parse(input);
  return {
    input,
    part,
    instructions,
    grid: new Int32Array(SIZE * SIZE),
    done: 0,
    rows: 0,
    spacing: Math.max(SPACING, Math.ceil(instructions.length / CHECKPOINTS)),
    checkpoints: new Map(),
  };
}

/** Brings the grid to `done` instructions and `rows` rows, applying only what is missing. */
function seek(memo: Memo, part: 1 | 2, done: number, rows: number): void {
  const { instructions, grid, spacing, checkpoints } = memo;
  if (done < memo.done || (done === memo.done && rows < memo.rows)) {
    let from = done - (done % spacing);
    while (from && !checkpoints.has(from)) from -= spacing;
    if (from) grid.set(checkpoints.get(from)!);
    else grid.fill(0);
    memo.done = from;
    memo.rows = 0;
  }
  while (memo.done < done) {
    const next = instructions[memo.done];
    apply(grid, part, next, memo.rows, next.bottom - next.top + 1);
    memo.done++;
    memo.rows = 0;
    if (memo.done % spacing === 0 && !checkpoints.has(memo.done)) {
      checkpoints.set(memo.done, grid.slice());
    }
  }
  if (rows > memo.rows) apply(grid, part, instructions[done], memo.rows, rows);
  memo.rows = rows;
}

function paint(grid: Int32Array, part: number, current?: Instruction): Uint8ClampedArray<ArrayBuffer> {
  // How lit a light of each brightness looks, from 0 to 1.
  const level = (light: number) =>
    part === 1 || !light ? light : 0.2 + 0.8 * Math.sqrt(Math.min(light, FULL) / FULL);
  const levels = Array.from({ length: FULL + 1 }, (_, light) => level(light));
  const pixels = new Uint8ClampedArray(PIXELS * PIXELS * 4);
  for (let y = 0; y < PIXELS; y++) {
    for (let x = 0; x < PIXELS; x++) {
      const i = 2 * (y * SIZE + x);
      const lit =
        (levels[Math.min(grid[i], FULL)] +
          levels[Math.min(grid[i + 1], FULL)] +
          levels[Math.min(grid[i + SIZE], FULL)] +
          levels[Math.min(grid[i + SIZE + 1], FULL)]) /
        4;
      const p = (y * PIXELS + x) * 4;
      for (let c = 0; c < 3; c++) pixels[p + c] = OFF[c] + (ON[c] - OFF[c]) * lit;
      pixels[p + 3] = 255;
    }
  }
  if (current) outline(pixels, current);
  return pixels;
}

/** A border just inside the rectangle; a very small one is filled. */
function outline(pixels: Uint8ClampedArray, { left, top, right, bottom }: Instruction): void {
  const [x1, y1, x2, y2] = [left, top, right, bottom].map((n) => Math.floor(n / 2));
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      if (Math.min(x - x1, x2 - x, y - y1, y2 - y) < OUTLINE_WIDTH) {
        pixels.set(OUTLINE, (y * PIXELS + x) * 4);
      }
    }
  }
}

export function draw(view: LightsView | undefined, input: string, previous?: Frame): Frame {
  const part = view?.part ?? 1;
  let memo = previous?.memo as Memo | undefined;
  // A memo of another run (or another day) is of no use.
  if (memo?.input !== input || memo.part !== part || !memo.grid) memo = start(input, part);
  const { instructions } = memo;
  const index = view?.index ?? -1;
  const current = instructions[index];
  seek(memo, part, Math.max(0, index), view?.rows ?? 0);

  const lit = part === 1 ? 'yellow: on' : 'brighter: more brightness';
  return {
    panels: [],
    image: {
      label: `${lit}, pink: current rectangle`,
      width: PIXELS,
      height: PIXELS,
      pixels: paint(memo.grid, part, current),
    },
    input: current ? undefined : `${instructions.length} instructions`,
    focus: current && { ranges: [line(input, current.line)] },
    memo,
  };
}
