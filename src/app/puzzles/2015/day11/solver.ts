import { Part, Solver, Step } from '../../puzzle';

/** Candidates that get a step each; after that the search runs on and one step sums it up. */
export const DETAIL_STEPS = 60;

export interface RotateView {
  part: Part;
  /** The password the search started from. */
  from: string;
  candidate: string;
  /** Candidates tested so far in this search, and whether this step shows one of them. */
  tried: number;
  /** Index of a letter that was bumped past i, o or l, if this candidate came from such a jump. */
  jumped?: number;
  straight: boolean;
  pairs: number;
  valid: boolean;
  /** True for the step that sums up the candidates that were not shown. */
  summary: boolean;
  /** True for the last step. */
  done?: boolean;
}

const FORBIDDEN = /[iol]/;

/** The next string in base 26, then a jump past any forbidden letter: no candidate with i, o or l is built. */
export function increment(password: string): { next: string; jumped?: number } {
  const letters = Array.from(password, (c) => c.charCodeAt(0));
  let i = letters.length - 1;
  while (i >= 0 && letters[i] === 122) letters[i--] = 97;
  if (i >= 0) letters[i]++;
  let next = String.fromCharCode(...letters);
  const bad = next.search(FORBIDDEN);
  if (bad < 0) return { next };
  letters[bad]++;
  letters.fill(97, bad + 1);
  next = String.fromCharCode(...letters);
  return { next, jumped: bad };
}

export const hasStraight = (p: string) => {
  for (let i = 0; i + 2 < p.length; i++) {
    if (p.charCodeAt(i + 1) === p.charCodeAt(i) + 1 && p.charCodeAt(i + 2) === p.charCodeAt(i) + 2) return true;
  }
  return false;
};

/** Distinct letters that form a pair, pairs not overlapping. */
export function countPairs(p: string): number {
  const found = new Set<string>();
  for (let i = 0; i + 1 < p.length; i++) {
    if (p[i] === p[i + 1]) found.add(p[i++]);
  }
  return found.size;
}

/** Counting up from a past password to the next one that is valid, once (part 1) or twice (part 2). */
export function rotate(part: Part): Solver<RotateView> {
  const searches = part === 1 ? 1 : 2;
  return function* (input) {
    const start = input.trim();
    if (!/^[a-z]{8}$/.test(start)) throw new Error('The input must be eight lowercase letters (a-z)');
    let password = start;
    let last: RotateView | undefined;
    for (let search = 1; search <= searches; search++) {
      // Only the last search is shown: the first of part 2 is part 1 again.
      const shown = search === searches;
      const from = password;
      let tried = 0;
      const step = (line: string, more: Partial<RotateView> = {}): Step<RotateView> => ({
        line,
        vars: { p: password, tried },
        view: { part, from, candidate: password, tried, straight: false, pairs: 0, valid: false, summary: false, ...more },
      });
      if (shown) yield step('start');
      for (let valid = false; !valid; ) {
        const { next, jumped } = increment(password);
        password = next;
        tried++;
        const straight = hasStraight(password);
        const pairs = countPairs(password);
        valid = straight && pairs >= 2;
        const more = { jumped, straight, pairs, valid };
        if (shown && tried <= DETAIL_STEPS) {
          yield step('next', more);
          yield step('test', more);
        } else if (shown && valid) {
          yield step('test', { ...more, summary: true });
        }
      }
      if (shown) last = step('done', { straight: true, pairs: countPairs(password), valid: true }).view;
    }
    yield { line: 'done', vars: { p: password }, view: { ...last!, done: true } };
    return password;
  };
}
