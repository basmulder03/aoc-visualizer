import { Part, Solver, Step } from '../../puzzle';

/** The list size and part 2's suffix the puzzle's, used when the input gives none. */
export const SIZE = 256;
export const SUFFIX: readonly number[] = [17, 31, 73, 47, 23];
/** Part 2 ties all the knots this many times, then XORs each block of this many numbers. */
export const ROUNDS = 64;
export const BLOCK = 16;
/** Limits on the list and on pasted text, so that a run and its playback stay short. */
export const MAX_SIZE = 1000;
export const MAX_CHARACTERS = 1000;
export const MAX_SUFFIX = 32;
/** The numbers of the list on one row, few enough for a phone, and the rows shown at once. */
export const WIDTH = 7;
export const ROWS = 10;

export interface KnotView {
  part: Part;
  size: number;
  suffix: readonly number[];
  /** Whether the input gave the size and the suffix. */
  given: { size: boolean; suffix: boolean };
  round: number;
  /** Which of the `count` lengths is being used, from 1; 0 before the first. */
  number: number;
  count: number;
  length?: number;
  /** Where the length came from. */
  source: string;
  /** The position, and where the span being reversed starts and how long it is. */
  pos: number;
  span?: { start: number; length: number };
  /** The part of the list shown, the first number at index `from`. */
  from: number;
  cells: readonly number[];
  /** Part 2: the blocks of the list, and their XORs in hex so far. */
  blocks: number;
  hex: string;
  /** Part 1's product, once done. */
  product?: string;
  /** Where the current length is in the input, -1 if it is not from there. */
  index: number;
}

/**
 * One line of input, and optionally `size: N` and `suffix: a,b,...`. Part 1 reads the line as
 * numbers with commas between, part 2 takes the code of each of its characters.
 */
export function parse(input: string, part: Part) {
  let size: number | undefined;
  let suffix: number[] | undefined;
  let text: string | undefined;
  let offset = 0;
  const numbers = (list: string, what: string) =>
    list.split(',').map((item) => {
      if (!/^\s*\d+\s*$/.test(item)) throw new Error(`${what} must be numbers with commas between`);
      return Number(item);
    });

  for (const { 0: raw, index } of input.matchAll(/.+/g)) {
    const line = raw.trim();
    if (!line) continue;
    const setting = /^(size|suffix) ?: ?(.*)$/.exec(line);
    if (!setting) {
      if (text !== undefined) throw new Error('Only one line besides "size:" and "suffix:"');
      text = line;
      offset = index + raw.indexOf(line);
    } else if (setting[1] === 'size') {
      if (size !== undefined) throw new Error('"size:" is given twice');
      size = Number(setting[2]);
      if (!/^\d+$/.test(setting[2]) || size < 2 || size > MAX_SIZE)
        throw new Error(`"size:" needs a whole number from 2 to ${MAX_SIZE}`);
    } else {
      if (suffix) throw new Error('"suffix:" is given twice');
      suffix = numbers(setting[2], '"suffix:"');
      if (suffix.length > MAX_SUFFIX) throw new Error(`"suffix:" has over ${MAX_SUFFIX} numbers`);
    }
  }
  if (text === undefined) throw new Error('There is no line of lengths');
  if (text.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);

  const given = { size: size !== undefined, suffix: suffix !== undefined };
  size ??= SIZE;
  suffix ??= [...SUFFIX];
  let lengths: { length: number; source: string; index: number }[];
  if (part === 1) {
    let at = offset;
    const items = text.split(',');
    lengths = numbers(text, 'The lengths').map((length, i) => {
      const index = at + items[i].search(/\S/);
      at += items[i].length + 1;
      return { length, source: 'from the input', index };
    });
  } else {
    if (/[^\t -~]/.test(text)) throw new Error('The line must be plain ASCII');
    lengths = [...text].map((c, i) => ({
      length: c.charCodeAt(0),
      source: `the code of "${c === '\t' ? ' ' : c}"`,
      index: offset + i,
    }));
    lengths.push(...suffix.map((length) => ({ length, source: 'from the suffix', index: -1 })));
  }
  const long = lengths.find(({ length }) => length > size);
  if (long) throw new Error(`Length ${long.length} is longer than the list of ${size}`);
  return { size, suffix, given, lengths };
}

/**
 * Ties knots in the list 0 to size - 1: reverses `length` numbers from the position, going around
 * the end, then moves on by the length and a skip that grows. Part 2 shows each length of the
 * first round, then one step per round.
 */
export function knot(part: Part): Solver<KnotView> {
  return function* (input) {
    const { size, suffix, given, lengths } = parse(input, part);
    const list = Array.from({ length: size }, (_, i) => i);
    const rows = Math.ceil(size / WIDTH);
    const blocks = Math.ceil(size / BLOCK);
    // Two digits for each block, more only if the list has numbers that need them.
    const digits = Math.max(2, (size - 1).toString(16).length);
    let pos = 0;
    let skip = 0;
    let round = 1;
    let number = 0;
    let hex = '';
    let product: string | undefined;

    const step = (line: string, span?: KnotView['span']): Step<KnotView> => {
      const current = line === 'reverse' || line === 'move' ? lengths[number - 1] : undefined;
      const first = line === 'block' ? (hex.length / digits - 1) * BLOCK : (span?.start ?? pos);
      const top = line === 'done' ? 0 : Math.floor(first / WIDTH) - 2;
      const from = Math.max(0, Math.min(top, rows - ROWS)) * WIDTH;
      const vars: Step['vars'] = { pos, skip };
      if (part === 2) vars['round'] = round;
      if (current) vars['length'] = current.length;
      const view: KnotView = {
        part,
        size,
        suffix,
        given,
        round,
        number,
        count: lengths.length,
        length: current?.length,
        source: current?.source ?? '',
        pos,
        span,
        from,
        cells: list.slice(from, from + ROWS * WIDTH),
        blocks,
        hex,
        product,
        index: current?.index ?? -1,
      };
      return { line, vars, view };
    };

    if (part === 2) {
      yield step('codes');
      yield step('suffix');
    }
    yield step('start');
    for (; round <= (part === 1 ? 1 : ROUNDS); round++) {
      number = 0;
      for (const { length } of lengths) {
        number++;
        for (let i = 0, j = length - 1; i < j; i++, j--) {
          const a = (pos + i) % size;
          const b = (pos + j) % size;
          [list[a], list[b]] = [list[b], list[a]];
        }
        const span = { start: pos, length };
        if (round === 1) yield step('reverse', span);
        pos = (pos + length + skip) % size;
        skip++;
        if (round === 1) yield step('move');
      }
      if (part === 2) yield step('round');
    }
    round--;

    if (part === 1) {
      const answer = list[0] * list[1];
      product = `${list[0]} × ${list[1]} = ${answer}`;
      yield step('done');
      return answer;
    }
    for (let start = 0; start < size; start += BLOCK) {
      // The last block may be short.
      const x = list.slice(start, start + BLOCK).reduce((a, b) => a ^ b);
      hex += x.toString(16).padStart(digits, '0');
      yield step('block', { start, length: Math.min(BLOCK, size - start) });
    }
    yield step('done');
    return hex;
  };
}
