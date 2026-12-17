import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, Generated, InputGenerator, Part, TextField } from '../../puzzle';
import { CELL, FONT, HEIGHT, WIDTH } from './solver';

const MAX_LIT = WIDTH * HEIGHT;
const MAX_INSTRUCTIONS = 500;
const LETTER_CELLS = WIDTH / CELL;
const fields = (part: Part): readonly Field[] =>
  part === 1
    ? [
        { name: 'lit', label: 'Lit pixels', min: 0, max: MAX_LIT, default: 120 },
        { name: 'instructions', label: 'Instructions', min: 1, max: MAX_INSTRUCTIONS, default: 150 },
      ]
    : [];

const textFields = (part: Part): readonly TextField[] =>
  part === 2
    ? [
        {
          name: 'word',
          label: 'Word on the screen (optional)',
          hint: `Letters ${Object.keys(FONT).join(' ')} only; up to ${WIDTH / CELL} letters fit the screen width. Empty: the seed chooses the letters.`,
          maxLength: WIDTH / CELL,
          default: '',
        },
      ]
    : [];

type Random = (bound: number) => number;

const rotateRow = (y: number, by: number) => `rotate row y=${y} by ${by}`;
const rotateColumn = (x: number, by: number) => `rotate column x=${x} by ${by}`;

/** A rotation of a random row or column, which never changes how many pixels are lit. */
const anyRotation = (random: Random) =>
  random(2) ? rotateRow(random(HEIGHT), 1 + random(WIDTH - 1)) : rotateColumn(random(WIDTH), 1 + random(HEIGHT - 1));

/** Part 1 with one instruction: a rect of width by height (or a rotation for 0), when `wanted` is such a product. */
function single(wanted: number, random: Random): Generated {
  if (wanted === 0) return { input: anyRotation(random) };
  const sizes: string[] = [];
  for (let height = 1; height <= HEIGHT; height++) {
    if (wanted % height === 0 && wanted / height <= WIDTH) sizes.push(`rect ${wanted / height}x${height}`);
  }
  if (!sizes.length) {
    const error = `Lighting ${wanted} pixels needs at least 2 instructions here: one instruction lights a rectangle of up to ${WIDTH} by ${HEIGHT}, and ${wanted} is not width times height of one.`;
    return { error, kind: 'impossible' };
  }
  return { input: sizes[random(sizes.length)] };
}

/**
 * Part 1. Every count from 0 to 300 can be made with 2 instructions: two rects from the top left corner whose
 * union is `q` full rows and `r` more pixels. Rotations between them are only of rows (whose pixels the second
 * rect covers anyway, or the empty ones) and of columns that are all lit or all dark; after them anything goes.
 */
function lit(wanted: number, count: number, random: Random): Generated {
  if (count === 1) return single(wanted, random);
  const lines: string[] = [];
  const full = Math.floor(wanted / WIDTH);
  const rest = wanted % WIDTH;
  let between = 0;
  if (wanted > 0) {
    if (rest === 0) lines.push(`rect ${WIDTH}x${full}`);
    else if (full === 0) lines.push(`rect ${rest}x1`);
    else {
      lines.push(`rect ${rest}x${full + 1}`);
      between = random(count - 1);
      const grid = Array.from({ length: HEIGHT }, (_, y) => Array.from({ length: WIDTH }, (_, x) => x < rest && y <= full));
      for (let i = 0; i < between; i++) {
        // A rect of whole rows above the partial one is lit again by the last rect, so it changes nothing.
        if (random(3) === 0) {
          const line = `rect ${1 + random(WIDTH)}x${1 + random(full)}`;
          apply(grid, line);
          lines.push(line);
          continue;
        }
        const x = random(WIDTH);
        if (random(2) && grid.every((row) => row[x] === grid[0][x])) {
          lines.push(rotateColumn(x, 1 + random(HEIGHT - 1)));
        } else {
          const y = random(HEIGHT);
          const by = 1 + random(WIDTH - 1);
          grid[y] = [...grid[y].slice(WIDTH - by), ...grid[y].slice(0, WIDTH - by)];
          lines.push(rotateRow(y, by));
        }
      }
      lines.push(`rect ${WIDTH}x${full}`);
    }
  }
  if (lines.length < count) padWithoutChange(lines, count, random);
  return { input: lines.join('\n') };
}

/** Runs one instruction on a screen of lit flags. */
function apply(grid: boolean[][], line: string): void {
  const [a, b] = line.match(/\d+/g)!.map(Number);
  if (line.startsWith('rect')) {
    for (let y = 0; y < b; y++) grid[y].fill(true, 0, a);
  } else if (line.startsWith('rotate row')) {
    grid[a] = [...grid[a].slice(WIDTH - b), ...grid[a].slice(0, WIDTH - b)];
  } else {
    const column = grid.map((row) => row[a]);
    grid.forEach((row, y) => (row[a] = column[(y - b + HEIGHT) % HEIGHT]));
  }
}

const after = (grid: boolean[][], line: string) => {
  const copy = grid.map((row) => [...row]);
  apply(copy, line);
  return copy;
};

/** Fills up to `count` lines without changing the lit pixels: rotations, and about one in three a rect over lit ones. */
function padWithoutChange(lines: string[], count: number, random: Random): void {
  const grid = Array.from({ length: HEIGHT }, () => Array<boolean>(WIDTH).fill(false));
  for (const line of lines) apply(grid, line);
  while (lines.length < count) {
    let line = '';
    if (random(3) === 0) {
      let height = 0;
      while (height < HEIGHT && grid[height][0]) height++;
      if (height) {
        const high = 1 + random(height);
        let width = 0;
        while (width < WIDTH && grid.slice(0, high).every((row) => row[width])) width++;
        line = `rect ${1 + random(width)}x${high}`;
      }
    }
    // A rotation that keeps the top left corner lit (when it is) leaves room for the next rect.
    for (let tries = 0; !line || (tries < 6 && grid[0][0] && !after(grid, line)[0][0]); tries++) {
      line = anyRotation(random);
    }
    apply(grid, line);
    lines.push(line);
  }
}

const LETTERS = Object.keys(FONT) as (keyof typeof FONT)[];

/** The `count` letters a part 2 input shows for this seed (ten, one per letter cell): from the font, chosen by the seed; repeats are possible. */
export function lettersFor(seed: number, count: number): string {
  const random = seededRandom(seed);
  return Array.from({ length: count }, () => LETTERS[random(LETTERS.length)]).join('');
}

/** The bits of each of the 50 columns, top to bottom, of the picture that spells `word`. */
function picture(word: string): boolean[][] {
  const columns = Array.from({ length: WIDTH }, () => Array<boolean>(HEIGHT).fill(false));
  [...word].forEach((letter, i) => {
    FONT[letter as keyof typeof FONT].split(' ').forEach((row, y) => {
      for (let x = 0; x < row.length; x++) columns[i * CELL + x][y] = row[x] === '#';
    });
  });
  return columns;
}

/**
 * Part 2: from the rightmost lit column to the leftmost, paint the column at x=0 (rects of 1 wide and a column
 * rotation to place them, lowest run first), then move the whole picture to the right to where the next
 * column to paint is. Column 0 is empty when painted: nothing has wrapped, as the moves add up to at most 49.
 */
function letters(word: string, random: Random): string {
  const columns = picture(word);
  const lines: string[] = [];
  const drawn = Array<boolean>(HEIGHT).fill(false);
  const lit = columns.flatMap((bits, x) => (bits.includes(true) ? [x] : [])).reverse();
  lit.forEach((x, i) => {
    const runs: [number, number][] = [];
    columns[x].forEach((on, y) => {
      if (!on) return;
      drawn[y] = true;
      if (runs.length && runs[runs.length - 1][0] + runs[runs.length - 1][1] === y) runs[runs.length - 1][1]++;
      else runs.push([y, 1]);
    });
    for (let k = runs.length - 1; k >= 0; k--) {
      lines.push(`rect 1x${runs[k][1]}`);
      const down = k > 0 ? runs[k][0] - runs[k - 1][0] : runs[0][0];
      if (down) lines.push(rotateColumn(0, down));
    }
    const by = i + 1 < lit.length ? x - lit[i + 1] : x;
    const rows = drawn.flatMap((on, y) => (on ? [y] : []));
    for (let j = rows.length - 1; j > 0; j--) {
      const k = random(j + 1);
      [rows[j], rows[k]] = [rows[k], rows[j]];
    }
    if (by) for (const y of rows) lines.push(rotateRow(y, by));
  });
  return lines.join('\n');
}

export const generator: InputGenerator = {
  fields,
  textFields,
  generate(part: Part, values, seed, words = {}) {
    for (const { name, label, min, max } of fields(part)) {
      const value = values[name];
      if (!Number.isInteger(value) || value < min || value > max) {
        return { error: `${label} must be a whole number from ${min} to ${max}.`, kind: 'unsupported' };
      }
    }
    const random = seededRandom(seed);
    if (part === 1) return lit(values['lit'], values['instructions'], random);
    // Part 2: the screen has 10 letter cells; the word fills the leftmost, or the seed picks all (see lettersFor).
    const word = (words['word'] ?? '').trim().toUpperCase();
    if (!word) return { input: letters(lettersFor(seed, LETTER_CELLS), random) };
    const unsupported = [...new Set([...word].filter((letter) => !LETTERS.includes(letter as never)))];
    if (unsupported.length || word.length > LETTER_CELLS) {
      const error = unsupported.length
        ? `The letters ${unsupported.join(' ')} are not supported; use only ${LETTERS.join(' ')}.`
        : `The word has ${word.length} letters, but only ${LETTER_CELLS} fit the screen.`;
      return { error, kind: 'unsupported' };
    }
    return { input: letters(word, random) };
  },
};
