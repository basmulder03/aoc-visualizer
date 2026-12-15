import { Part, Solver, Step } from '../../puzzle';

/** The numbers of inserts in each part, the same for everybody. */
export const INSERTS = { 1: 2017, 2: 50_000_000 } as const;
/** A step size above this is not one we expect. */
export const MAX_STEP = 1_000_000;
/** Inserts shown one at a time in part 1, after which they go in batches. */
const SHOWN = 20;
/** About this many steps in all for the rest of part 1. */
const BATCHES = 180;
/** Part 2 shows this many visits to a wrap fully, after which the number of visits between steps grows by 1% each time. */
const SHOWN_WRAPS = 6;
const GROWTH = 1.01;

export interface SpinlockView {
  part: Part;
  line: string;
  /** The step size and the number of inserts in this part. */
  size: number;
  inserts: number;
  /** The next value to insert, and the position of the current value. */
  next: number;
  pos: number;
  /** Part 1: a copy of the buffer. Part 2 keeps no buffer, so it is empty. */
  ring: readonly number[];
  /** Part 2: the value after 0 (-1 before there is one), whether it just changed, and inserts jumped over. */
  after: number;
  found: boolean;
  skipped: number;
}

/** The step size: one whole number, not negative. */
export function parse(input: string): number {
  const text = input.trim();
  if (!text) throw new Error('The input is empty, it should be the step size');
  if (!/^\d+$/.test(text)) throw new Error(`The step size should be a whole number, not "${text.slice(0, 12)}"`);
  const size = Number(text);
  if (size > MAX_STEP) throw new Error(`The step size should be at most ${MAX_STEP}`);
  return size;
}

/**
 * A circular buffer starts as [0]. For each value 1, 2, 3, ... we step forward `size` places round it, insert
 * the value there and make it the current one. Part 1 does 2017 inserts, and the answer is the value after 2017.
 * Part 2 does 50 million, and the answer is the value after 0. As 0 never moves, only an insert at place 1 changes
 * that. The place of the current value grows by size + 1 for each insert until it passes the end of the buffer
 * (which grows by 1), so those inserts are jumped over in one go and only the wraps are visited.
 * `rounds` is the number of inserts in part 2, which tests lower.
 */
export function spinlock(part: Part, rounds: number = INSERTS[2]): Solver<SpinlockView> {
  return function* (input) {
    const size = parse(input);
    const inserts = part === 1 ? INSERTS[1] : rounds;
    const state = { next: 1, pos: 0, after: -1, found: false, skipped: 0 };
    let ring = [0];
    const step = (line: string): Step<SpinlockView> => ({
      line,
      vars: part === 1 ? { i: state.next, pos: state.pos } : { n: state.next, pos: state.pos, after: state.after },
      view: {
        part, line, size, inserts, ...state, ring: part === 1 ? [...ring] : [],
      },
    });

    yield step('start');
    if (part === 1) {
      const interval = Math.max(1, Math.ceil((inserts - SHOWN) / BATCHES));
      while (state.next <= inserts) {
        const to = state.next <= SHOWN ? state.next : Math.min(inserts, state.next + interval - 1);
        for (; state.next <= to; state.next++) {
          state.pos = (state.pos + size) % ring.length + 1;
          ring.splice(state.pos, 0, state.next);
        }
        yield step('insert');
      }
      state.next = inserts;
      yield step('done');
      return ring[(ring.indexOf(inserts) + 1) % ring.length];
    }

    ring = [];
    let visits = 0;
    let jumps = 0;
    let report = SHOWN_WRAPS;
    state.next = 1;
    while (state.next <= inserts) {
      // Inserts that land before the end of the buffer do not wrap, so there is nothing to see in them.
      const jump = size === 0 ? 0 : Math.max(0, Math.ceil((state.next - state.pos - size) / size));
      const k = Math.min(jump, inserts + 1 - state.next);
      state.found = false;
      if (k > 0) {
        state.pos += k * (size + 1);
        state.next += k;
        state.skipped += k;
        if (jumps++ < SHOWN_WRAPS) yield step('skip');
        if (state.next > inserts) break;
      }
      state.pos = (state.pos + size) % state.next + 1;
      visits++;
      if (state.pos === 1) {
        state.after = state.next;
        state.found = true;
      }
      const show = visits <= SHOWN_WRAPS || state.found || visits >= report;
      if (visits >= report) report = Math.max(visits + 1, Math.floor(visits * GROWTH));
      if (show) yield step(state.found ? 'found' : 'insert');
      state.next++;
    }
    state.found = false;
    yield step('done');
    return state.after;
  };
}
