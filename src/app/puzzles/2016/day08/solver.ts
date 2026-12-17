import { Part, Solver, Step } from '../../puzzle';

export const WIDTH = 50;
export const HEIGHT = 6;
/** Limit on pasted input, so that the playback stays a sensible size. */
const MAX_CHARACTERS = 100_000;

export interface Instruction {
  op: 'rect' | 'row' | 'column';
  /** The width and height of a `rect`; else the row or column and how far it moves. */
  a: number;
  b: number;
  /** Where the instruction is in the input, and its length. */
  at: number;
  length: number;
}

export interface ScreenView {
  kind: 'screen';
  part: Part;
  /** The rows from the top, `#` for a lit pixel. */
  screen: readonly string[];
  /** The instruction just carried out, and its number (0 before the first). */
  instruction?: Instruction;
  number: number;
  instructions: number;
}

/** The letters of the screen's font, rows from the top; each stands in a cell 5 pixels wide. */
export const FONT = {
  A: '.##. #..# #..# #### #..# #..#',
  B: '###. #..# ###. #..# #..# ###.',
  C: '.##. #..# #... #... #..# .##.',
  E: '#### #... ###. #... #... ####',
  F: '#### #... ###. #... #... #...',
  G: '.##. #..# #... #.## #..# .###',
  H: '#..# #..# #### #..# #..# #..#',
  I: '.### ..#. ..#. ..#. ..#. .###',
  J: '..## ...# ...# ...# #..# .##.',
  K: '#..# #.#. ##.. #.#. #.#. #..#',
  L: '#... #... #... #... #... ####',
  O: '.##. #..# #..# #..# #..# .##.',
  P: '###. #..# #..# ###. #... #...',
  R: '###. #..# #..# ###. #.#. #..#',
  S: '.### #... #... .##. ...# ###.',
  U: '#..# #..# #..# #..# #..# .##.',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#..',
  Z: '#### ...# ..#. .#.. #... ####',
};
export const CELL = 5;
const LETTERS = new Map(
  Object.entries(FONT).map(([letter, rows]) => [
    rows
      .split(' ')
      .map((row) => row.padEnd(CELL, '.'))
      .join(' '),
    letter,
  ]),
);

const SYNTAX = /^(?:rect (\d+)x(\d+)|rotate (row y|column x)=(\d+) by (\d+))$/;

/** The instructions, blank lines left out. */
export function parse(input: string): Instruction[] {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const instructions: Instruction[] = [];
  let at = 0;
  input.split('\n').forEach((text, i) => {
    const line = text.trim();
    if (line) {
      const match = SYNTAX.exec(line);
      if (!match) throw new Error(`Line ${i + 1} is not a rect or rotate instruction`);
      const [, width, height, what, index, by] = match;
      const op = !what ? 'rect' : what === 'row y' ? 'row' : 'column';
      const a = Number(width ?? index);
      const b = Number(height ?? by);
      const fits =
        op === 'rect' ? a <= WIDTH && b <= HEIGHT : a < (op === 'row' ? HEIGHT : WIDTH);
      if (!fits) throw new Error(`Line ${i + 1} is outside the ${WIDTH} by ${HEIGHT} screen`);
      instructions.push({ op, a, b, at: at + text.indexOf(line), length: line.length });
    }
    at += text.length + 1;
  });
  if (!instructions.length) throw new Error('There are no instructions: give one on each line');
  return instructions;
}

/** `pixels` moved `by` places on, those falling off the end coming back at the start. */
function rotate(pixels: string, by: number): string {
  const cut = pixels.length - (by % pixels.length);
  return pixels.slice(cut) + pixels.slice(0, cut);
}

function apply(screen: readonly string[], { op, a, b }: Instruction): string[] {
  if (op === 'rect') {
    return screen.map((row, y) => (y < b ? '#'.repeat(a) + row.slice(a) : row));
  }
  if (op === 'row') return screen.map((row, y) => (y === a ? rotate(row, b) : row));
  const column = rotate(screen.map((row) => row[a]).join(''), b);
  return screen.map((row, y) => row.slice(0, a) + column[y] + row.slice(a + 1));
}

/** The letters on the screen, if every cell holds one that is known; blank cells are spaces, none at the end. */
function read(screen: readonly string[]): string | undefined {
  let word = '';
  for (let x = 0; x < WIDTH; x += CELL) {
    const cell = screen.map((row) => row.slice(x, x + CELL));
    const letter = cell.some((row) => row.includes('#')) ? LETTERS.get(cell.join(' ')) : ' ';
    if (!letter) return undefined;
    word += letter;
  }
  return word.trimEnd() || undefined;
}

export function display(part: Part): Solver<ScreenView> {
  return function* (input) {
    const all = parse(input);
    let screen: readonly string[] = Array<string>(HEIGHT).fill('.'.repeat(WIDTH));
    let number = 0;
    let lit = 0;
    const at = (line: string, instruction?: Instruction): Step<ScreenView> => {
      const vars: Step['vars'] = { lit };
      if (instruction) {
        const { op, a, b } = instruction;
        if (op === 'rect') Object.assign(vars, { a, b });
        else Object.assign(vars, { [op === 'row' ? 'y' : 'x']: a, n: b });
      }
      const view: ScreenView = {
        kind: 'screen', part, screen, instruction, number, instructions: all.length,
      };
      return { line, vars, view };
    };

    yield at('start');
    for (const instruction of all) {
      number++;
      screen = apply(screen, instruction);
      lit = screen.join('').split('#').length - 1;
      yield at(instruction.op, instruction);
    }
    yield at('done');
    // Part 2 is the letters drawn on the screen, or the picture itself where they cannot be read.
    return part === 1 ? lit : (read(screen) ?? screen.join('\n'));
  };
}
