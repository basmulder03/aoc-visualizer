import { Part, Solver, Step } from '../../puzzle';

export interface StringView {
  kind: 'string';
  part: Part;
  /** The pseudocode line of this step. */
  line: string;
  /** The current string: -1 before the first, the number of strings at the end. */
  index: number;
  count: number;
  /** Where the current string is in the input. Both 0 when there is none. */
  start: number;
  end: number;
  /** Position in the string of the current letter, -1 before the first. */
  at: number;
  /** Part 1. */
  vowels: number;
  double?: string;
  forbidden?: string;
  /** Part 2: the pair that appeared twice, and the three letters with a repeat around one. */
  twice?: string;
  around?: string;
  /** Part 2: where the current pair first ended, if it was seen before. */
  first?: number;
  /** The verdict, once all rules are checked. */
  isNice?: boolean;
  nice: number;
}

const VOWELS = new Set('aeiou');
const FORBIDDEN = new Set(['ab', 'cd', 'pq', 'xy']);

/** Where each string is in the input: lines without surrounding whitespace, blank ones skipped. */
export function parse(input: string): { start: number; end: number }[] {
  return Array.from(input.matchAll(/\S(?:.*\S)?/g), (match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }));
}

export function judge(part: Part): Solver<StringView> {
  return function* (input) {
    const strings = parse(input);
    const fresh = () => ({
      at: -1,
      vowels: 0,
      double: undefined as string | undefined,
      forbidden: undefined as string | undefined,
      twice: undefined as string | undefined,
      around: undefined as string | undefined,
      first: undefined as number | undefined,
      isNice: undefined as boolean | undefined,
    });
    let state = fresh();
    let index = -1;
    let nice = 0;
    // Every step must take constant time: a pasted line can be very long.
    const at = (line: string): Step<StringView> => {
      const { start, end } = strings[index] ?? { start: 0, end: 0 };
      const vars: Step['vars'] = { nice };
      if (strings[index] && part === 1) {
        vars['vowels'] = state.vowels;
        vars['double'] = state.double ?? 'no';
        vars['forbidden'] = state.forbidden ?? 'no';
      } else if (strings[index]) {
        if (state.at > 0) vars['pair'] = input.slice(start + state.at - 1, start + state.at + 1);
        vars['twice'] = state.twice ?? 'no';
        vars['around'] = state.around ?? 'no';
      }
      const count = strings.length;
      const view: StringView = { kind: 'string', part, line, index, count, start, end, ...state, nice };
      return { line, vars, view };
    };

    yield at('start');
    for (const [i, { start, end }] of strings.entries()) {
      const s = input.slice(start, end);
      index = i;
      state = fresh();
      yield at('read');
      yield at('reset');
      const first = new Map<string, number>();
      for (let j = 0; j < s.length; j++) {
        state.at = j;
        state.first = undefined;
        yield at('letter');
        const pair = j > 0 ? s[j - 1] + s[j] : undefined;
        if (part === 1) {
          if (VOWELS.has(s[j])) {
            state.vowels++;
            yield at('vowel');
          }
          if (s[j] === s[j - 1]) {
            state.double = pair;
            yield at('double');
          }
          if (pair && FORBIDDEN.has(pair)) {
            state.forbidden = pair;
            yield at('forbidden');
          }
        } else {
          if (pair) {
            state.first = first.get(pair);
            if (state.first === undefined) {
              first.set(pair, j);
              yield at('remember');
            } else {
              // One position apart, the two pairs share a letter.
              if (j - state.first >= 2) state.twice = pair;
              yield at('twice');
            }
          }
          if (j > 1 && s[j - 2] === s[j]) {
            state.around = s.slice(j - 2, j + 1);
            yield at('around');
          }
        }
      }
      state.first = undefined;
      state.isNice =
        part === 1
          ? state.vowels >= 3 && !!state.double && !state.forbidden
          : !!state.twice && !!state.around;
      yield at('check');
      if (state.isNice) {
        nice++;
        yield at('nice');
      }
    }
    index = strings.length;
    state = fresh();
    yield at('done');
    return nice;
  };
}
