import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input, well above a real one, so that a run stays short. */
export const MAX_LINES = 1000;
export const MAX_WORDS = 40;
export const MAX_LETTERS = 20;

export interface LineView {
  part: Part;
  line: number;
  lines: number;
  words: readonly string[];
  /** The letters of the words sorted so far, in part 2. */
  keys: readonly string[];
  /** The word being looked at, -1 before the first. */
  at: number;
  /** How many words of the line are in the set: always its first ones. */
  added: number;
  repeat: boolean;
  valid: number;
  done: boolean;
  /** False on the opening step, before any line is read. */
  started: boolean;
  /** Where in the input the word at `at` starts, -1 if none. */
  index: number;
}

interface Word {
  text: string;
  index: number;
}

/** The words of each line. Blank lines are skipped. */
export function parse(input: string): Word[][] {
  const lines: Word[][] = [];
  for (const { 0: text, index: start } of input.matchAll(/.+/g)) {
    const words = Array.from(text.matchAll(/\S+/g), ({ 0: word, index }) => {
      if (!/^[a-z]+$/.test(word) || word.length > MAX_LETTERS)
        throw new Error(`Not a word of 1 to ${MAX_LETTERS} letters a-z: ${word.slice(0, 30)}`);
      return { text: word, index: start + index };
    });
    if (words.length > MAX_WORDS) throw new Error(`A line has more than ${MAX_WORDS} words`);
    if (words.length) lines.push(words);
    if (lines.length > MAX_LINES)
      throw new Error(`The input is too long: at most ${MAX_LINES} lines`);
  }
  if (!lines.length) throw new Error('The input must be lines of words');
  return lines;
}

/** Counts the lines with no word twice; in part 2, no two words made of the same letters. */
export function passphrases(part: Part): Solver<LineView> {
  return function* (input) {
    const lines = parse(input);
    let valid = 0;
    let line = 0;
    let words: string[] = [];
    let keys: string[] = [];
    let at = -1;
    let seen = new Set<string>();
    let repeat = false;
    const step = (name: string): Step<LineView> => {
      const vars: Step['vars'] = { line: line + 1, valid };
      if (at >= 0) vars['word'] = words[at];
      if (at >= 0 && keys[at]) vars['key'] = keys[at];
      const view: LineView = {
        part,
        line,
        lines: lines.length,
        words,
        keys,
        at,
        added: seen.size,
        repeat,
        valid,
        done: name === 'done',
        started: name !== 'start',
        index: at < 0 ? -1 : lines[line][at].index,
      };
      return { line: name, vars, view };
    };

    words = lines[0].map((w) => w.text);
    yield step('start');
    for (line = 0; line < lines.length; line++) {
      words = lines[line].map((w) => w.text);
      keys = [];
      at = -1;
      seen = new Set();
      repeat = false;
      yield step('line');
      for (at = 0; at < words.length; at++) {
        let key = words[at];
        if (part === 2) {
          key = [...key].sort().join('');
          keys = [...keys, key];
          yield step('key');
        }
        repeat = seen.has(key);
        yield step('check');
        if (repeat) {
          yield step('repeat');
          break;
        }
        seen.add(key);
        yield step('add');
      }
      // A break leaves `at` on the repeated word.
      if (!repeat) {
        at = -1;
        valid++;
        yield step('valid');
      }
    }
    line = lines.length - 1;
    yield step('done');
    return valid;
  };
}
