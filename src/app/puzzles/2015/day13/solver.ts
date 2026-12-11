import { Part, Solver, Step } from '../../puzzle';

/** The table has 2ⁿ × n entries, and a table of 12 already takes over 50,000 steps. */
export const MAX_GUESTS = 12;

export interface SeatingView {
  part: Part;
  /** In order of appearance, then Me in part 2. Guest `i` is shown as the i-th letter. */
  guests: string[];
  /** Which set of two or more guests this is, counted from 1, and how many there are. */
  number: number;
  sets: number;
  /** The guests in the current set (guest `g` is bit `g - 1`; guest 0 never is). 0 at the start. */
  set: number;
  /** For each guest, the best total of the seats from guest 0 through the set ending there, if known. */
  best: (number | undefined)[];
  /** How many table entries are known, and how many routes were tried. */
  known: number;
  tried: number;
  /** The seating being extended from `p` to `c`: `c` sits next to `p`. */
  trying?: {
    c: number;
    p: number;
    /** The guests seated so far, in order, ending with `p`. */
    seats: number[];
    length: number;
    /** How `p` feels about `c`, how `c` feels about `p`, and the two added up. */
    forward: number;
    back: number;
    /** The best total this is compared to. */
    before?: number;
    kept: boolean;
  };
  /** The best seating around the whole table, once found. */
  answer?: { seats: number[]; total: number };
}

export const letter = (guest: number) => String.fromCharCode(65 + guest);

const LINE = /^(\w+) would (gain|lose) (\d{1,6}) happiness units by sitting next to (\w+)\.$/;

const clip = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

/** The guests and how each feels about each other. Blank lines are skipped. */
export function parse(
  input: string,
  max: number = MAX_GUESTS,
): { guests: string[]; feeling: number[][] } {
  const ids = new Map<string, number>();
  const feeling: number[][] = [];
  const id = (name: string) => {
    let found = ids.get(name);
    if (found === undefined) {
      if (ids.size === max) {
        const counting = max < MAX_GUESTS ? ', counting Me' : '';
        throw new Error(`Too many guests: at most ${MAX_GUESTS} can be solved here${counting}`);
      }
      ids.set(name, (found = ids.size));
      feeling.push([]);
    }
    return found;
  };
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const match = LINE.exec(text);
    if (!match || match[1] === match[4]) {
      throw new Error(`Line ${i + 1} is not a feeling about another guest: "${clip(text)}"`);
    }
    const [a, b] = [id(match[1]), id(match[4])];
    if (feeling[a][b] !== undefined) {
      throw new Error(`Line ${i + 1} gives a feeling a second time: "${clip(text)}"`);
    }
    feeling[a][b] = (match[2] === 'gain' ? 1 : -1) * Number(match[3]);
  }
  const guests = [...ids.keys()];
  if (!guests.length) throw new Error('The input has no feelings');
  return { guests, feeling };
}

/**
 * Held–Karp: guest 0 keeps one seat, and the best way to seat a set of guests next to each other,
 * ending with `c`, extends one for a smaller set. A pair next to each other adds both feelings.
 */
export function seating(part: Part): Solver<SeatingView> {
  return function* (input) {
    const { guests: named, feeling } = parse(input, part === 1 ? MAX_GUESTS : MAX_GUESTS - 1);
    const guests = part === 1 ? named : [...named, 'Me'];
    const n = guests.length;
    // Missing feelings, and everything about Me, count 0.
    const together = (a: number, b: number) =>
      (feeling[a]?.[b] ?? 0) + (feeling[b]?.[a] ?? 0);
    const feel = (a: number, b: number) => feeling[a]?.[b] ?? 0;
    const all = (1 << (n - 1)) - 1;
    const sets = all - (n - 1);
    // Both indexed by `set * n + end`. NaN means not known.
    const best = new Float64Array((all + 1) * n).fill(NaN);
    const previous = new Int8Array((all + 1) * n).fill(-1);
    const bit = (c: number) => 1 << (c - 1);
    for (let c = 1; c < n; c++) best[bit(c) * n + c] = together(0, c);

    const members = (set: number) => guests.map((_, c) => c).filter((c) => c > 0 && set & bit(c));
    const letters = (set: number) => members(set).map(letter).join('');
    const seats = (set: number, end: number) => {
      const found = [];
      for (let c = end; c > 0; ) {
        found.unshift(c);
        const before = previous[set * n + c];
        set &= ~bit(c);
        c = before;
      }
      return [0, ...found];
    };
    let number = 0;
    let known = n - 1;
    let tried = 0;
    const step = (
      line: string,
      set: number,
      vars: Step['vars'],
      more: Pick<SeatingView, 'trying' | 'answer'> = {},
    ): Step<SeatingView> => {
      const values = guests.map((_, c) => {
        const value = !c ? NaN : set ? best[set * n + c] : together(0, c); // at the start, each guest alone
        return Number.isNaN(value) ? undefined : value;
      });
      const view = { part, guests, number, sets, set, best: values, known, tried, ...more };
      return { line, vars, view };
    };

    if (part === 2) yield step('me', 0, { Me: letter(n - 1) });
    yield step('start', 0, {});
    for (let set = 1; set <= all; set++) {
      if ((set & (set - 1)) === 0) continue; // a single guest
      number++;
      for (const c of members(set)) {
        const rest = set & ~bit(c);
        const here = set * n + c;
        for (const p of members(rest)) {
          const length = best[rest * n + p];
          const pair = together(p, c);
          const t = length + pair;
          const before = Number.isNaN(best[here]) ? undefined : best[here];
          const trying = {
            c, p, seats: seats(rest, p), length,
            forward: feel(p, c), back: feel(c, p), before, kept: false,
          };
          const vars = { S: letters(set), c: letter(c), p: letter(p), t };
          tried++;
          yield step('try', set, vars, { trying });
          if (before === undefined || t > before) {
            if (before === undefined) known++;
            best[here] = t;
            previous[here] = p;
            yield step('keep', set, vars, { trying: { ...trying, kept: true } });
          }
        }
      }
    }
    let end = 0;
    let total = -Infinity;
    for (let c = 1; c < n; c++) {
      const length = best[all * n + c];
      const pair = together(c, 0);
      const t = length + pair;
      const trying = {
        c: 0, p: c, seats: seats(all, c), length,
        forward: feel(c, 0), back: feel(0, c), before: end ? total : undefined, kept: false,
      };
      const kept = !end || t > total;
      yield step('close', all, { c: letter(c), t }, { trying: { ...trying, kept } });
      if (kept) [end, total] = [c, t];
    }
    yield step('done', all, { c: letter(end), total }, { answer: { seats: seats(all, end), total } });
    return total;
  };
}
