import { Part, Solver, Step } from '../../puzzle';

/** The part of the diagram shown around the walker: small enough for a phone, however big the diagram. */
export const WINDOW = { columns: 25, rows: 11 } as const;

export interface TubesView {
  part: Part;
  /** The diagram around the walker, `@` on the walker and `*` on the cells passed. */
  rows: readonly string[];
  letters: string;
  steps: number;
  heading: string;
  /** Row and column of the walker, absent at the start and the end. */
  at?: readonly [row: number, column: number];
}

const HEADINGS = ['up', 'right', 'down', 'left'];
const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];

/** The diagram as equal-width rows (ragged lines padded with spaces, CRLF and a final newline ignored). */
export function parse(input: string): string[] {
  const lines = input.split(/\r?\n/);
  while (lines.length && !lines.at(-1)!.trim()) lines.pop();
  const width = Math.max(0, ...lines.map((l) => l.length));
  if (!lines.length || !lines[0].includes('|')) throw new Error('The top row of the diagram must hold a |');
  return lines.map((l) => l.padEnd(width));
}

/** Follows the tubes from the | in the top row: part 1 collects the letters, part 2 counts the cells. */
export function follow(part: Part): Solver<TubesView> {
  return function* (input) {
    const grid = parse(input);
    const height = grid.length;
    const width = grid[0].length;
    const seen = new Uint8Array(height * width);
    const open = (r: number, c: number) => r >= 0 && r < height && c >= 0 && c < width && grid[r][c] !== ' ';

    let r = 0;
    let c = grid[0].indexOf('|');
    let dir = 2;
    let letters = '';
    let steps = 1;
    const limit = 4 * height * width;

    const step = (line: string): Step<TubesView> => {
      const top = Math.max(0, Math.min(r - (WINDOW.rows >> 1), height - WINDOW.rows));
      const left = Math.max(0, Math.min(c - (WINDOW.columns >> 1), width - WINDOW.columns));
      const rows: string[] = [];
      for (let y = top; y < Math.min(height, top + WINDOW.rows); y++) {
        let text = '';
        for (let x = left; x < Math.min(width, left + WINDOW.columns); x++) {
          const ch = grid[y][x];
          text += y === r && x === c ? '@' : seen[y * width + x] && !/[A-Za-z]/.test(ch) && ch !== ' ' ? '*' : ch;
        }
        rows.push(text);
      }
      return {
        line,
        vars: { row: r, column: c, dir: HEADINGS[dir], steps, ...(part === 1 ? { letters } : {}) },
        view: {
          part, rows, letters, steps, heading: HEADINGS[dir],
          at: line === 'start' || line === 'end' ? undefined : [r, c],
        },
      };
    };

    yield step('start');
    for (;;) {
      seen[r * width + c] = 1;
      const here = grid[r][c];
      if (part === 1 && /[A-Za-z]/.test(here)) {
        letters += here;
        yield step('letter');
      }
      if (here === '+' || !open(r + DR[dir], c + DC[dir])) {
        const side = [1, 3].map((k) => (dir + k) % 4).find((d) => open(r + DR[d], c + DC[d]));
        if (side !== undefined) {
          dir = side;
          yield step('turn');
        } else {
          yield step('end');
          return part === 1 ? letters : steps;
        }
      }
      r += DR[dir];
      c += DC[dir];
      steps++;
      if (steps > limit) throw new Error('The path never ends: it goes round in a loop');
      yield step('move');
    }
  };
}
