import { Part, Solver, Step } from '../../puzzle';

/** Limit on pasted input, so that the playback stays a sensible size. */
export const MAX_CHARACTERS = 100_000;
/** Characters of the stream on one row, few enough for a phone, and the rows shown at once. */
export const WIDTH = 28;
export const ROWS = 5;

export interface StreamView {
  part: Part;
  /** The first character read in this step, -1 before and after, and how many were read. */
  at: number;
  taken: number;
  /** Where the rows shown start in the stream. */
  from: number;
  /**
   * What was made of each character shown: the depth (last digit) of a group's bracket, `-` for
   * the ends of garbage, `#` for counted garbage, `x` for cancelled, a space for the rest.
   */
  marks: string;
  doing: string;
  depth: number;
  inGarbage: boolean;
  /** The score (part 1) or the characters counted (part 2). */
  total: number;
}

/**
 * Reads the stream once. Inside garbage only `!` (skip the next character) and `>` (leave) mean
 * anything. Outside it, groups nest, and whatever is not a bracket or `<` is passed over.
 */
export function stream(part: Part): Solver<StreamView> {
  return function* (input) {
    const text = input.trim();
    if (!text) throw new Error('There is no stream to read');
    if (text.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);

    const marks = Array<string>(text.length).fill(' ');
    const last = Math.ceil(text.length / WIDTH) - ROWS;
    let depth = 0;
    let total = 0;
    let inGarbage = false;

    const step = (line: string, doing: string, at: number, taken = 1): Step<StreamView> => {
      const row = Math.floor((line === 'done' ? text.length - 1 : Math.max(0, at)) / WIDTH);
      const from = Math.max(0, Math.min(row - 1, last)) * WIDTH;
      const vars: Step['vars'] = part === 1 ? { depth, score: total } : { count: total };
      if (at >= 0) vars['c'] = text[at];
      return {
        line,
        vars,
        view: {
          part,
          at,
          taken,
          from,
          marks: marks.slice(from, from + ROWS * WIDTH).join(''),
          doing,
          depth,
          inGarbage,
          total,
        },
      };
    };

    yield step('start', `${text.length} characters`, -1);
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inGarbage) {
        if (c === '!') {
          const taken = Math.min(2, text.length - i);
          marks.fill('x', i, i + taken);
          yield step('cancel', '! cancels the next one', i, taken);
          i++;
        } else if (c === '>') {
          inGarbage = false;
          marks[i] = '-';
          yield step('leave', 'the garbage ends', i);
        } else {
          marks[i] = '#';
          if (part === 2) total++;
          yield step('junk', part === 1 ? 'garbage: ignored' : 'garbage: counted', i);
        }
      } else if (c === '<') {
        inGarbage = true;
        marks[i] = '-';
        yield step('enter', 'garbage starts', i);
      } else if (c === '{') {
        depth++;
        marks[i] = String(depth % 10);
        yield step('open', `a group opens at depth ${depth}`, i);
      } else if (c === '}') {
        if (!depth) throw new Error(`The } at position ${i + 1} closes no group`);
        marks[i] = String(depth % 10);
        const doing = part === 1 ? `a group scores ${depth}` : 'a group closes';
        if (part === 1) total += depth;
        depth--;
        yield step('close', doing, i);
      } else yield step('other', 'passed over', i);
    }
    if (inGarbage) throw new Error('The stream ends inside garbage');
    if (depth) throw new Error(`The stream ends with ${depth} unclosed {`);
    yield step('done', 'the stream is read', -1);
    return total;
  };
}
