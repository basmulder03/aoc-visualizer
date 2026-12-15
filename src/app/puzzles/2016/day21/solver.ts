import { Part, Solver, Step } from '../../puzzle';

/** Letters in a word. With 8, the rotation by a letter's position can be undone in only one way. */
export const LENGTH = 8;
/** The puzzle's words, the same for every user. Used when the input gives none. */
export const WORDS = { 1: 'abcdefgh', 2: 'fbgdceah' } as const;
/** The name of the input line that gives each part its word. */
export const KEYS = { 1: 'scramble', 2: 'unscramble' } as const;
/** Limit on pasted input, so that the playback stays a sensible size. */
const MAX_CHARACTERS = 100_000;

export type Instruction = { line: number; text: string } & (
  | { op: 'swapPos' | 'reverse' | 'move'; x: number; y: number }
  | { op: 'swapLetter'; p: string; q: string }
  | { op: 'left' | 'right'; n: number }
  | { op: 'based'; c: string }
);

/** One rotation tried while undoing a rotation by a letter's position. */
export interface Trial {
  k: number;
  /** The candidate: the word turned left by `k`. */
  v: string;
  /** Where the letter is in it, how far the rule turns it, and what that gives. */
  i: number;
  r: number;
  result: string;
}

export interface ScrambleView {
  part: Part;
  /** The word the part starts from, and whether the input gave it. */
  start: string;
  given: boolean;
  /** Instructions reached so far, of `total`. Part 2 takes them last first. */
  number: number;
  total: number;
  instruction?: Instruction;
  /** The word before this instruction, and as it is now. */
  before: string;
  word: string;
  trial?: Trial;
  done: boolean;
}

const PATTERNS: [RegExp, (m: string[]) => object][] = [
  [/^swap position (\d+) with position (\d+)$/, ([x, y]) => ({ op: 'swapPos', x: +x, y: +y })],
  [/^swap letter ([a-z]) with letter ([a-z])$/, ([p, q]) => ({ op: 'swapLetter', p, q })],
  [/^rotate (left|right) (\d+) steps?$/, ([op, n]) => ({ op, n: +n })],
  [/^rotate based on position of letter ([a-z])$/, ([c]) => ({ op: 'based', c })],
  [/^reverse positions (\d+) through (\d+)$/, ([x, y]) => ({ op: 'reverse', x: +x, y: +y })],
  [/^move position (\d+) to position (\d+)$/, ([x, y]) => ({ op: 'move', x: +x, y: +y })],
];

/**
 * One instruction per line, and optionally `scramble: <word>` (part 1) and `unscramble: <word>` (part 2).
 * Letters named by instructions must be in the word of the given part. Blank lines are skipped.
 */
export function parse(input: string, part: Part) {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const words: Partial<Record<string, string>> = {};
  const instructions: Instruction[] = [];
  input.split('\n').forEach((raw, index) => {
    const line = index + 1;
    const text = raw.trim().replace(/\s+/g, ' ');
    if (!text) return;
    const fail = (why: string) => new Error(`Line ${line} ${why}`);

    const setting = /^(scramble|unscramble) ?: ?(.*)$/.exec(text);
    if (setting) {
      const [, key, word] = setting;
      if (words[key]) throw fail(`gives "${key}:" again`);
      if (!/^[a-z]+$/.test(word) || word.length !== LENGTH || new Set(word).size !== LENGTH)
        throw fail(`needs a word of ${LENGTH} different letters a-z`);
      words[key] = word;
      return;
    }

    for (const [pattern, read] of PATTERNS) {
      const match = pattern.exec(text);
      if (match) {
        instructions.push({ line, text, ...read(match.slice(1)) } as Instruction);
        return;
      }
    }
    throw fail('is not an instruction');
  });
  if (!instructions.length) throw new Error('There are no instructions: give one on each line');

  const given = words[KEYS[part]];
  const word = given ?? WORDS[part];
  for (const step of instructions) {
    const fail = (why: string) => new Error(`Line ${step.line} ${why}`);
    const numbers = 'x' in step ? [step.x, step.y] : 'n' in step ? [step.n] : [];
    if (numbers.some((n) => n >= LENGTH)) throw fail(`has a number above ${LENGTH - 1}`);
    if (step.op === 'reverse' && step.x > step.y) throw fail('ends before it starts');
    const letters = step.op === 'swapLetter' ? [step.p, step.q] : 'c' in step ? [step.c] : [];
    const missing = letters.find((c) => !word.includes(c));
    if (missing) throw fail(`names "${missing}", which is not in "${word}"`);
  }
  return { instructions, word, given: given !== undefined };
}

const right = (w: string, r: number) => w.slice(LENGTH - r) + w.slice(0, LENGTH - r);
const left = (w: string, n: number) => right(w, (LENGTH - n) % LENGTH);

/** How far right the rule turns a word whose letter is at `i`. */
const distance = (i: number) => (1 + i + (i >= 4 ? 1 : 0)) % LENGTH;

function swap(w: string, x: number, y: number): string {
  const letters = [...w];
  [letters[x], letters[y]] = [w[y], w[x]];
  return letters.join('');
}

function move(w: string, from: number, to: number): string {
  const letters = [...w];
  letters.splice(to, 0, ...letters.splice(from, 1));
  return letters.join('');
}

const reverse = (w: string, x: number, y: number) =>
  w.slice(0, x) + [...w.slice(x, y + 1)].reverse().join('') + w.slice(y + 1);

/**
 * Part 1 applies the instructions in order. Part 2 undoes them, last first: a swap or reversal undoes
 * itself, a rotation turns the other way and a move goes back. For a rotation by a letter's position,
 * each rotation of the word is tried until the forward rule turns it into the word we have.
 */
export function scramble(part: Part): Solver<ScrambleView> {
  return function* (input) {
    const { instructions, word: start, given } = parse(input, part);
    const undo = part === 2;
    let word: string = start;
    let before = word;
    let number = 0;
    let instruction: Instruction | undefined;
    const at = (line: string, vars: Step['vars'] = {}, trial?: Trial): Step<ScrambleView> => ({
      line,
      vars: { w: word, ...vars },
      view: {
        part, start, given, number, total: instructions.length,
        instruction, before, word, trial, done: line === 'done',
      },
    });

    yield at('start');
    for (instruction of undo ? instructions.toReversed() : instructions) {
      number++;
      before = word;
      yield at('read');
      switch (instruction.op) {
        case 'swapPos': {
          const { x, y } = instruction;
          word = swap(word, x, y);
          yield at('swapPos', { x, y });
          break;
        }
        case 'swapLetter': {
          const { p, q } = instruction;
          word = swap(word, word.indexOf(p), word.indexOf(q));
          yield at('swapLetter', { p, q });
          break;
        }
        case 'left':
        case 'right': {
          const { op, n } = instruction;
          word = (op === 'left') === undo ? right(word, n) : left(word, n);
          yield at('rotate', { n });
          break;
        }
        case 'based': {
          const { c } = instruction;
          if (!undo) {
            const i = word.indexOf(c);
            const r = distance(i);
            yield at('index', { c, i });
            if (i >= 4) yield at('extra', { c, i });
            word = right(word, r);
            yield at('based', { c, i, r });
            break;
          }
          // With 8 letters exactly one rotation passes.
          for (let k = 0; k < LENGTH; k++) {
            const v = left(word, k);
            const i = v.indexOf(c);
            const r = distance(i);
            const trial = { k, v, i, r, result: right(v, r) };
            yield at('try', { c, k, v }, trial);
            if (trial.result === word) {
              word = v;
              yield at('found', { c, k }, trial);
              break;
            }
          }
          break;
        }
        case 'reverse': {
          const { x, y } = instruction;
          word = reverse(word, x, y);
          yield at('reverse', { x, y });
          break;
        }
        case 'move': {
          const { x, y } = instruction;
          word = undo ? move(word, y, x) : move(word, x, y);
          yield at('move', { x, y });
          break;
        }
      }
    }
    yield at('done');
    return word;
  };
}
