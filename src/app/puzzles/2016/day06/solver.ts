import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input, so that the tallies and the playback stay a sensible size. */
const MAX_CHARACTERS = 100_000;
const MAX_COLUMNS = 32;

export const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

export interface Line {
  letters: string;
  /** Where the line starts in the input. */
  at: number;
}

export interface TallyView {
  kind: 'tally';
  /** The last lines read, the latest at the bottom, and its number (0 before the first). */
  recent: string[];
  number: number;
  lines: number;
  /** For each column, how often each letter of the alphabet has occurred. */
  counts: number[][];
  /** The letters picked so far, one for each column from the left. */
  message: string;
  /** Where the current line starts in the input, -1 before the first. */
  index: number;
  /** Set on the closing step, when nothing of the input is in use. */
  done?: boolean;
}

/** The lines of letters, blank ones left out. */
export function parse(input: string): Line[] {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const lines: Line[] = [];
  let at = 0;
  input.split('\n').forEach((text, i) => {
    const letters = text.trim();
    if (letters) {
      if (!/^[a-z]+$/.test(letters)) throw new Error(`Line ${i + 1} is not all lowercase letters`);
      if (letters.length > MAX_COLUMNS) {
        throw new Error(`Line ${i + 1} is longer than ${MAX_COLUMNS} letters`);
      }
      if (lines.length && letters.length !== lines[0].letters.length) {
        throw new Error(`Line ${i + 1} is not as long as the first`);
      }
      lines.push({ letters, at });
    }
    at += text.length + 1;
  });
  if (!lines.length) throw new Error('There are no letters: give a word on each line');
  return lines;
}

export function columns(part: Part): Solver<TallyView> {
  return function* (input) {
    const lines = parse(input);
    const counts = Array.from(lines[0].letters, () => new Array<number>(ALPHABET.length).fill(0));
    let number = 0;
    let message = '';
    const at = (name: string, vars: Step['vars'] = {}, weight?: number): Step<TallyView> => {
      const view: TallyView = {
        kind: 'tally',
        recent: lines.slice(Math.max(0, number - 3), number).map((l) => l.letters),
        number,
        lines: lines.length,
        counts: counts.map((column) => [...column]),
        message,
        index: number ? lines[number - 1].at : -1,
        done: name === 'done' || undefined,
      };
      return { line: name, weight, vars, view };
    };

    yield at('start');
    for (const { letters } of lines) {
      number++;
      for (let i = 0; i < letters.length; i++) counts[i][ALPHABET.indexOf(letters[i])]++;
      yield at('tally', { line: number });
    }
    for (const [i, column] of counts.entries()) {
      // Only letters that occur; a tie goes to the first in the alphabet.
      let best = -1;
      column.forEach((n, letter) => {
        if (n && (best < 0 || (part === 1 ? n > column[best] : n < column[best]))) best = letter;
      });
      message += ALPHABET[best];
      yield at('pick', { column: i + 1, letter: ALPHABET[best], count: column[best] }, 3);
    }
    yield at('done', { message });
    return message;
  };
}
