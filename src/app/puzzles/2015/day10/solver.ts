import { Part, Solver, Step } from '../../puzzle';

/** The sequence grows by about 30% a round: a few million digits after 50, so keep it in typed arrays. */
export const MAX_INPUT = 100;
/** Rounds of a sequence this short are shown run by run; the others one step per round. */
export const DETAIL_LENGTH = 16;
/** Digits of a sequence that a step carries. */
export const SHOWN = 30;

export interface LookView {
  part: Part;
  round: number;
  rounds: number;
  /** Length of the sequence being read, and of the one being written once known. */
  length: number;
  written?: number;
  /** The first digits of the sequence read, and (after the round) of the one written. */
  reading: string;
  writing: string;
  /** The run being read, within `reading`: only in rounds shown in detail. */
  run?: { start: number; count: number };
}

const text = (digits: Uint8Array, length: number) =>
  Array.from(digits.subarray(0, Math.min(length, SHOWN)), String).join('');

/** One round: each run of equal digits becomes its length, then the digit. */
function say(from: Uint8Array, length: number): { to: Uint8Array; length: number } {
  let size = 0;
  for (let i = 0; i < length; ) {
    let j = i + 1;
    while (j < length && from[j] === from[i]) j++;
    size += String(j - i).length + 1;
    i = j;
  }
  const to = new Uint8Array(size);
  let at = 0;
  for (let i = 0; i < length; ) {
    let j = i + 1;
    while (j < length && from[j] === from[i]) j++;
    for (const c of String(j - i)) to[at++] = Number(c);
    to[at++] = from[i];
    i = j;
  }
  return { to, length: size };
}

/** Look and say, `rounds` times: the length of the result. */
export function lookAndSay(part: Part): Solver<LookView> {
  const rounds = part === 1 ? 40 : 50;
  return function* (input) {
    const digits = input.trim();
    if (!/^\d+$/.test(digits)) throw new Error('The input must be a string of digits');
    if (digits.length > MAX_INPUT) throw new Error(`The input is too long: at most ${MAX_INPUT} digits`);
    let s: Uint8Array = Uint8Array.from(digits, Number);
    let length = s.length;
    const step = (line: string, round: number, more: Partial<LookView>, extra: Step['vars'] = {}): Step<LookView> => ({
      line,
      vars: { round, length, ...extra },
      view: { part, round, rounds, length, reading: text(s, length), writing: '', ...more },
    });

    yield step('start', 0, {});
    for (let round = 1; round <= rounds; round++) {
      if (length <= DETAIL_LENGTH) {
        // Show every run, with what has been written so far.
        let out = '';
        for (let i = 0; i < length; ) {
          let j = i + 1;
          while (j < length && s[j] === s[i]) j++;
          const run = { start: i, count: j - i };
          yield step('read', round, { run, writing: out }, { n: run.count, d: s[i] });
          out += `${run.count}${s[i]}`;
          yield step('write', round, { run, writing: out }, { n: run.count, d: s[i] });
          i = j;
        }
      }
      const reading = text(s, length);
      const before = length;
      const next = say(s, length);
      [s, length] = [next.to, next.length];
      yield {
        line: 'next',
        vars: { round, length },
        view: { part, round, rounds, length: before, written: length, reading, writing: text(s, length) },
      };
    }
    yield step('done', rounds, {});
    return length;
  };
}
