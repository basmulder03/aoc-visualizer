import { Part, Solver, Step } from '../../puzzle';

/** Characters of the string being built that a step keeps. */
export const TAIL = 24;

export interface LiteralView {
  part: Part;
  /** The current line: -1 before the first, the number of lines at the end. */
  index: number;
  count: number;
  /** Where the current line is in the input. Both 0 when there is none. */
  start: number;
  end: number;
  /** Position in the line of the characters just read, and how many. -1 and 0 when none. */
  at: number;
  size: number;
  /** What they stand for (part 1) or are written as (part 2). */
  piece: string;
  /** The end of the current line's string in memory (part 1) or encoded again (part 2). */
  tail: string;
  /** Characters of the current line, in code and in the other form so far. */
  lineCode: number;
  lineOther: number;
  /** The same over all lines so far. `other` is memory in part 1, encoded in part 2. */
  code: number;
  other: number;
}

/** Printable ASCII between quotes, where `"` and `\` only appear in `\\`, `\"` and `\x4f`. */
const LITERAL = /^"(?:[ !#-[\]-~]|\\[\\"]|\\x[0-9a-fA-F]{2})*"$/;

/** Where each literal is in the input. Surrounding whitespace and blank lines are skipped. */
export function parse(input: string): { start: number; end: number }[] {
  const found = [];
  let offset = 0;
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim();
    if (text) {
      if (!LITERAL.test(text)) {
        const shown = text.length > 40 ? `${text.slice(0, 40)}…` : text;
        throw new Error(`Line ${i + 1} is not a string literal: ${shown}`);
      }
      const start = offset + line.indexOf(text);
      found.push({ start, end: start + text.length });
    }
    offset += line.length + 1;
  }
  return found;
}

export function literals(part: Part): Solver<LiteralView> {
  return function* (input) {
    const lines = parse(input);
    let index = -1;
    let code = 0;
    let other = 0;
    const fresh = () => ({ at: -1, size: 0, piece: '', tail: '', lineCode: 0, lineOther: 0 });
    let state = fresh();

    // Every step must take constant time: a pasted line can be very long.
    const step = (line: string): Step<LiteralView> => {
      const { start, end } = lines[index] ?? { start: 0, end: 0 };
      const vars: Step['vars'] = { code, [part === 1 ? 'memory' : 'encoded']: other };
      if (state.at >= 0) {
        if (part === 1) vars['i'] = state.at;
        else vars['c'] = input[start + state.at];
      }
      const count = lines.length;
      return { line, vars, view: { part, index, count, start, end, ...state, code, other } };
    };
    const write = (text: string, length = text.length) => {
      state.piece = text;
      state.tail = (state.tail + text).slice(-TAIL);
      state.lineOther += length;
      other += length;
    };

    yield step('start');
    for (const [n, { start, end }] of lines.entries()) {
      const s = input.slice(start, end);
      index = n;
      state = fresh();
      state.lineCode = s.length;
      code += s.length;
      yield step('read');
      if (part === 1) {
        for (let i = 1; i < s.length - 1; i += state.size) {
          state.at = i;
          const hex = s[i] === '\\' && s[i + 1] === 'x';
          state.size = hex ? 4 : s[i] === '\\' ? 2 : 1;
          // The one character in memory that these stand for.
          write(hex ? String.fromCharCode(parseInt(s.slice(i + 2, i + 4), 16)) : s[i + state.size - 1]);
          yield step(hex ? 'hex' : state.size === 2 ? 'escape' : 'plain');
        }
      } else {
        write('"');
        yield step('open');
        for (let i = 0; i < s.length; i++) {
          state.at = i;
          state.size = 1;
          const special = s[i] === '"' || s[i] === '\\';
          write(special ? `\\${s[i]}` : s[i]);
          yield step(special ? 'escape' : 'plain');
        }
        state.at = -1;
        state.size = 0;
        write('"');
        yield step('close');
      }
    }
    index = lines.length;
    state = fresh();
    yield step('done');
    return part === 1 ? code - other : other - code;
  };
}
