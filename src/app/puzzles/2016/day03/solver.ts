import { Part, Solver, Step } from '../../puzzle';

/** Limit on pasted input, so that the code and the playback stay a sensible size. */
const MAX_CHARACTERS = 100_000;

export interface Line {
  sides: number[];
  /** Where each of the three numbers starts in the input. */
  at: number[];
}

export interface TrianglesView {
  kind: 'triangles';
  part: Part;
  /** The block of up to three lines being worked on. */
  rows: number[][];
  /** Number of the block's first line, and of lines in the input. */
  first: number;
  lines: number;
  /** Row (part 1) or column (part 2) of the block being checked, -1 before any. */
  pick: number;
  /** Triples checked and how many of them can be triangles. */
  checked: number;
  count: number;
  /** Index in the input of the current block's or triple's first number, -1 before the first. */
  index: number;
  /** Set on the closing step, when nothing of the input is in use. */
  done?: boolean;
}

/** The lines of numbers, blank ones left out. */
export function parse(input: string): Line[] {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const lines: Line[] = [];
  let start = 0;
  input.split('\n').forEach((text, i) => {
    const words = [...text.matchAll(/\S+/g)];
    if (words.length) {
      const sides = words.map(([word]) => (/^\d+$/.test(word) ? Number(word) : 0));
      if (sides.length !== 3 || !sides.every((n) => n > 0 && Number.isSafeInteger(n))) {
        throw new Error(`Line ${i + 1} is not three positive whole numbers`);
      }
      lines.push({ sides, at: words.map((word) => start + word.index) });
    }
    start += text.length + 1;
  });
  if (!lines.length) throw new Error('There are no numbers: give three on each line');
  return lines;
}

export function triangles(part: Part): Solver<TrianglesView> {
  return function* (input) {
    const lines = parse(input);
    if (part === 2 && lines.length % 3) {
      throw new Error(`Part 2 reads blocks of three lines, but there are ${lines.length} lines`);
    }
    let count = 0;
    let checked = 0;
    let first = 0;
    let pick = -1;
    let index = -1;
    let sorted: number[] = [];
    const at = (name: string, weight?: number): Step<TrianglesView> => {
      const vars: Step['vars'] = { count };
      if (pick >= 0) [vars['a'], vars['b'], vars['c']] = sorted;
      const view: TrianglesView = {
        kind: 'triangles', part, rows: lines.slice(first, first + 3).map((l) => l.sides),
        first: first + 1, lines: lines.length, pick, checked, count, index,
        done: name === 'done' || undefined,
      };
      return { line: name, weight, vars, view };
    };

    yield at('start');
    for (let block = 0; block < lines.length; block += 3) {
      first = block;
      const rows = lines.slice(block, block + 3);
      if (part === 2) {
        pick = -1;
        index = rows[0].at[0];
        yield at('block');
      }
      for (let i = 0; i < rows.length; i++) {
        pick = i;
        index = part === 1 ? rows[i].at[0] : rows[0].at[i];
        sorted = (part === 1 ? [...rows[i].sides] : rows.map((l) => l.sides[i])).sort(
          (x, y) => x - y,
        );
        const [a, b, c] = sorted;
        checked++;
        yield at('check', 2);
        if (a + b > c) {
          count++;
          yield at('count');
        }
      }
    }
    yield at('done');
    return count;
  };
}
