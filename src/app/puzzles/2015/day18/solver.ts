import { Part, Solver, Step } from '../../puzzle';

export const GENERATIONS = 100;

export interface LightsView {
  part: Part;
  generation: number;
  width: number;
  height: number;
  /** A copy of the grid at this moment, row by row: 1 is on, 0 is off. */
  grid: Uint8Array;
  /** False at the start and the end. */
  working: boolean;
}

export interface Grid {
  width: number;
  height: number;
  cells: Uint8Array;
}

/** '#' is on, anything else is off. Blank lines are skipped and short lines count as off. */
export function parse(input: string): Grid {
  const rows = input.split('\n').map((line) => line.trim()).filter(Boolean);
  const width = Math.max(0, ...rows.map((row) => row.length));
  const cells = new Uint8Array(width * rows.length);
  for (const [y, row] of rows.entries()) {
    for (let x = 0; x < row.length; x++) cells[y * width + x] = row[x] === '#' ? 1 : 0;
  }
  return { width, height: rows.length, cells };
}

export function stickCorners({ width, height, cells }: Grid): void {
  if (!cells.length) return;
  const [right, bottom] = [width - 1, (height - 1) * width];
  cells[0] = cells[right] = cells[bottom] = cells[bottom + right] = 1;
}

/** Writes the next generation of `from` into `to`; both have the size of `grid`. */
export function advance({ width, height }: Grid, from: Uint8Array, to: Uint8Array): void {
  for (let y = 0; y < height; y++) {
    const [top, bottom] = [Math.max(y - 1, 0), Math.min(y + 1, height - 1)];
    for (let x = 0; x < width; x++) {
      const [left, right] = [Math.max(x - 1, 0), Math.min(x + 1, width - 1)];
      let around = -from[y * width + x];
      for (let ny = top; ny <= bottom; ny++) {
        for (let nx = left; nx <= right; nx++) around += from[ny * width + nx];
      }
      to[y * width + x] = around === 3 || (around === 2 && from[y * width + x]) ? 1 : 0;
    }
  }
}

const count = (cells: Uint8Array) => cells.reduce((sum, light) => sum + light, 0);

export function lights(part: Part): Solver<LightsView> {
  return function* (input) {
    const grid = parse(input);
    let { cells } = grid;
    let next: Uint8Array = new Uint8Array(cells.length);
    let generation = 0;
    const at = (line: string, weight?: number): Step<LightsView> => ({
      line,
      weight,
      vars: { generation, 'lights on': count(cells) },
      view: { part, generation, width: grid.width, height: grid.height, grid: cells.slice(), working: line !== 'start' && line !== 'done' },
    });

    yield at('start');
    if (part === 2) {
      stickCorners(grid);
      yield at('corners');
    }
    while (generation < GENERATIONS) {
      advance(grid, cells, next);
      [cells, next] = [next, cells];
      grid.cells = cells;
      if (part === 2) stickCorners(grid);
      generation++;
      yield at(part === 2 ? 'stick' : 'generation');
    }
    yield at('done');
    return count(cells);
  };
}
