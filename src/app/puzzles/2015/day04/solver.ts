import { Part, Solver, Step } from '../../puzzle';
import { hex, leadingZeros, md5 } from '../../../shared/algorithms/md5';

export interface HashView {
  kind: 'hash';
  /** Leading zeros wanted. */
  target: number;
  /** The number being tried, 0 before the first. */
  n: number;
  /** Numbers hashed since the previous step's, without a step of their own. */
  skipped: number;
  /** The digest of key + n and its leading zeros, once computed. */
  digest?: string;
  zeros?: number;
  /** The most leading zeros so far, and the first number that gave them. */
  best: number;
  bestN: number;
}

/** Every stage of the first few attempts gets a step. */
const SHOWN = 3;

/**
 * After those, only checkpoints, new bests and the hit do: a run can take ten million attempts.
 * They are closer together early on, so that short runs still move.
 */
export const isCheckpoint = (n: number) => n % (n <= 50_000 ? 100 : 5000) === 0;

/** In bytes. Real keys are about 8; a pasted wall of text would keep the worker busy for minutes. */
const MAX_KEY = 64;

/** The secret key: the input without surrounding whitespace. */
export const parse = (input: string) => input.trim();

export function mine(part: Part): Solver<HashView> {
  const target = part === 1 ? 5 : 6;
  return function* (input) {
    const key = new TextEncoder().encode(parse(input));
    if (key.length > MAX_KEY) {
      throw new Error(
        `The secret key is ${key.length} bytes long, but at most ${MAX_KEY} are allowed. ` +
          "Check that you pasted this day's input.",
      );
    }
    // The key followed by n in ASCII digits, which are counted up in place.
    const message = new Uint8Array(key.length + 20);
    message.set(key);
    message[key.length] = 48; // "0"
    let length = key.length + 1;
    const state = new Int32Array(4);
    let n = 0;
    let shownN = 0;
    let skipped = 0;
    let hashed = false;
    let zeros: number | undefined;
    let best = 0;
    let bestN = 0;
    const at = (line: string): Step<HashView> => {
      if (n !== shownN) {
        skipped = n - shownN - 1;
        shownN = n;
      }
      const digest = hashed ? hex(state) : undefined;
      const vars: Step['vars'] = { n, best };
      if (digest) vars['digest'] = `${digest.slice(0, 8)}…`;
      if (zeros !== undefined) vars['zeros'] = zeros;
      const view: HashView = { kind: 'hash', target, n, skipped, digest, zeros, best, bestN };
      return { line, vars, view };
    };

    yield at('start');
    for (;;) {
      let i = length - 1;
      while (i >= key.length && message[i] === 57) message[i--] = 48; // "9" rolls over to "0"
      if (i >= key.length) {
        message[i]++;
      } else {
        message[key.length] = 49; // all nines: one digit more, "1" and then zeros
        message[length++] = 48;
      }
      n++;
      hashed = false;
      zeros = undefined;
      const shown = n <= SHOWN;
      if (shown) yield at('next');
      md5(message, length, state);
      hashed = true;
      if (shown) yield at('hash');
      zeros = leadingZeros(state);
      if (shown) yield at('count');
      const better = zeros > best;
      if (better) {
        best = zeros;
        bestN = n;
      }
      if (zeros >= target) break;
      if (better) yield at('best');
      else if (!shown && isCheckpoint(n)) yield at('hash');
    }
    yield at('done');
    return n;
  };
}
