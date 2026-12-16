import { Part, Solver, Step } from '../../puzzle';

export const SIZE = 1000;
/** A rectangle is applied in at most this many bands of rows, one step each. */
const BANDS = 10;

export interface Instruction {
  action: 'on' | 'off' | 'toggle';
  /** Corners, both inclusive, `left <= right` and `top <= bottom`. */
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** Which line of the input it is on, counted from 0 without the blank ones. */
  line: number;
}

export interface LightsView {
  part: Part;
  /** The current instruction: -1 before the first, the number of instructions at the end. */
  index: number;
  /** Rows of its rectangle applied so far. */
  rows: number;
}

const LINE = /^(turn on|turn off|toggle) (-?\d+),(-?\d+) through (-?\d+),(-?\d+)$/;

/** Lines that are not instructions are skipped, coordinates are clamped to the grid. */
export function parse(input: string): Instruction[] {
  const lines = input.split('\n').filter((line) => line.trim());
  return lines.flatMap((line, n) => {
    const text = line.trim();
    const match = LINE.exec(text);
    if (!match) return [];
    const [x1, y1, x2, y2] = match.slice(2).map((n) => Math.max(0, Math.min(+n, SIZE - 1)));
    return {
      action: match[1] === 'toggle' ? 'toggle' : match[1] === 'turn on' ? 'on' : 'off',
      left: Math.min(x1, x2),
      top: Math.min(y1, y2),
      right: Math.max(x1, x2),
      bottom: Math.max(y1, y2),
      text,
      line: n,
    };
  });
}

/**
 * Applies rows `from` up to but not including `to` of the rectangle, counted from its top, and
 * returns by how much the sum of all lights changed.
 */
export function apply(
  grid: Int32Array,
  part: Part,
  { action, left, top, right }: Instruction,
  from: number,
  to: number,
): number {
  let change = 0;
  for (let y = top + from; y < top + to; y++) {
    for (let i = y * SIZE + left; i <= y * SIZE + right; i++) {
      const old = grid[i];
      let light: number;
      if (part === 1) light = action === 'on' ? 1 : action === 'off' ? 0 : 1 - old;
      else light = action === 'on' ? old + 1 : action === 'off' ? Math.max(old - 1, 0) : old + 2;
      grid[i] = light;
      change += light - old;
    }
  }
  return change;
}

export function lights(part: Part): Solver<LightsView> {
  return function* (input) {
    const instructions = parse(input);
    const grid = new Int32Array(SIZE * SIZE);
    let total = 0;
    let index = -1;
    let rows = 0;
    const at = (line: string, weight?: number): Step<LightsView> => {
      const vars: Step['vars'] = { [part === 1 ? 'lights on' : 'total brightness']: total };
      const current = instructions[index];
      if (current) {
        const { left, top, right, bottom } = current;
        vars['instruction'] = `${index + 1} of ${instructions.length}`;
        vars['rectangle'] = `(${left}, ${top}) to (${right}, ${bottom})`;
        vars['rows done'] = `${rows} of ${bottom - top + 1}`;
      }
      return { line, weight, vars, view: { part, index, rows } };
    };

    yield at('start');
    for (const [i, instruction] of instructions.entries()) {
      index = i;
      rows = 0;
      yield at('read', 1.5);
      const height = instruction.bottom - instruction.top + 1;
      const band = Math.ceil(height / BANDS);
      while (rows < height) {
        const next = Math.min(rows + band, height);
        total += apply(grid, part, instruction, rows, next);
        rows = next;
        yield at(instruction.action, 0.5);
      }
    }
    index = instructions.length;
    rows = 0;
    yield at('done');
    return total;
  };
}
