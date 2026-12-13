import { hex, md5, md5FirstWord } from '../../../shared/algorithms/md5';
import { Part, Solver, Step } from '../../puzzle';

export interface DoorView {
  kind: 'door';
  part: Part;
  /** The index being tried. */
  n: number;
  /** Indexes hashed since the previous step's, without a step of their own. */
  skipped: number;
  /** The digest of door ID + n, once computed. */
  digest?: string;
  /** The password so far, `_` where a character is missing. */
  password: string;
  /** What this digest gave: a character for a place, or why part 2 cannot use it. */
  place?: number;
  taken?: boolean;
}

/** Every stage of the first few attempts gets a step. */
const SHOWN = 3;

/**
 * After those, only checkpoints and hits do: a run can take tens of millions of attempts.
 * They are closer together early on, so that short runs still move.
 */
export const isCheckpoint = (n: number) => n % (n <= 50_000 ? 100 : 5000) === 0;

/** In bytes. Real door IDs are about 8. With the index it has to fit into one block of MD5. */
const MAX_ID = 40;

/** The door ID: the input without surrounding whitespace. */
export const parse = (input: string) => input.trim();

/** `00000` at the start: bytes 0 and 1 of the digest and the high half of byte 2 are zero. */
const isHit = (first: number) => (first & 0x00f0ffff) === 0;

/**
 * The index being tried, in one padded block of MD5: the door ID, the index in ASCII digits, which
 * are counted up in place, a 1 bit, zeros, and the length in bits.
 */
interface Attempt {
  words: Int32Array;
  bytes: Uint8Array;
  /** Where the digits start and where the message ends. */
  start: number;
  length: number;
  n: number;
}

function attempt(id: Uint8Array): Attempt {
  const words = new Int32Array(16);
  const bytes = new Uint8Array(words.buffer);
  const length = id.length + 1;
  bytes.set(id);
  bytes[id.length] = 48; // "0"
  bytes[length] = 0x80;
  words[14] = length * 8;
  return { words, bytes, start: id.length, length, n: 0 };
}

function countUp(a: Attempt): void {
  const { bytes, start } = a;
  let i = a.length - 1;
  while (i >= start && bytes[i] === 57) bytes[i--] = 48; // "9" rolls over to "0"
  if (i >= start) {
    bytes[i]++;
  } else {
    bytes[start] = 49; // all nines: one digit more, "1" and then zeros
    bytes[a.length++] = 48;
    bytes[a.length] = 0x80;
    a.words[14] = a.length * 8;
  }
  a.n++;
}

/**
 * Hashes on until there is something to show, a hit or a checkpoint, and returns the digest's first
 * word. A plain function: the same loop inside the generator runs at about half the speed.
 */
function search(a: Attempt): number {
  for (;;) {
    const first = md5FirstWord(a.words);
    if (isHit(first) || isCheckpoint(a.n)) return first;
    countUp(a);
  }
}

export function door(part: Part): Solver<DoorView> {
  return function* (input) {
    const id = new TextEncoder().encode(parse(input));
    if (id.length > MAX_ID) {
      throw new Error(
        `The door ID is ${id.length} bytes long, but at most ${MAX_ID} are allowed. ` +
          "Check that you pasted this day's input.",
      );
    }
    const a = attempt(id);
    const state = new Int32Array(4);
    let password = '_'.repeat(8);
    let shownN = 0;
    let skipped = 0;
    let hashed = false;
    let place: number | undefined;
    let taken: boolean | undefined;
    const at = (line: string): Step<DoorView> => {
      const { n } = a;
      if (n !== shownN) {
        skipped = n - shownN - 1;
        shownN = n;
      }
      let digest: string | undefined;
      if (hashed) {
        md5(a.bytes, a.length, state);
        digest = hex(state);
      }
      const vars: Step['vars'] = { n, password };
      if (digest) vars['digest'] = `${digest.slice(0, 8)}…`;
      const view: DoorView = {
        kind: 'door', part, n, skipped, digest, password, place, taken,
      };
      return { line, vars, view };
    };

    yield at('start');
    for (;;) {
      hashed = false;
      place = taken = undefined;
      const shown = a.n < SHOWN;
      if (shown) yield at('next');
      const first = shown ? md5FirstWord(a.words) : search(a);
      hashed = true;
      if (shown) yield at('hash');
      if (isHit(first)) {
        yield at('check');
        const sixth = (first >>> 16) & 15;
        const seventh = first >>> 28;
        place = part === 1 ? password.indexOf('_') : sixth;
        taken = password[place] === '_'; // never so for places 8 to f
        if (part === 2) yield at('place');
        if (taken) {
          const c = (part === 1 ? sixth : seventh).toString(16);
          password = password.slice(0, place) + c + password.slice(place + 1);
          yield at('take');
          if (!password.includes('_')) break;
        }
      } else if (shown) {
        yield at('check');
      } else {
        yield at('hash');
      }

      countUp(a);
    }
    yield at('done');
    return password;
  };
}
