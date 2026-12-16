import { Part, Solver, Step } from '../../puzzle';

export const FLOORS = 4;
/** Most elements searched, part 2's two included: enough for real inputs, and the view still fits. */
export const MAX_PAIRS = 8;
/** Part 2 adds these; a parsed name has no space, so they cannot clash with one. */
const EXTRA = ['extra 1', 'extra 2'];
/** Expansions whose every move gets a step; after that only some expansions get one. */
const DETAIL = 2;
export const isCheckpoint = (n: number) => n <= 40 || (n <= 2000 ? n % 100 === 0 : n % 5000 === 0);

/** An item is `2 * element` for its generator, one more for its chip. */
export interface LiftView {
  /** The element names, in the order of `floors`; the same array in every step. */
  names: readonly string[];
  /** Floor (0 to 3) of each item. In a search step the elements are anonymous. */
  floors: readonly number[];
  lift: number;
  /** The items moved to get here. */
  carried: readonly number[];
  /** True while the path is replayed, with the real elements. */
  replay: boolean;
  /** Moves from the start to here. */
  moves: number;
  seen: number;
  queued: number;
  /** True between the start and the end. */
  working?: boolean;
}

const show = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

export function parse(input: string): { names: string[]; floors: number[] } {
  const ordinals = ['first', 'second', 'third', 'fourth'];
  const names: string[] = [];
  const floors: number[] = [];
  const given = new Set<number>();
  for (const raw of input.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const match = /^the (first|second|third|fourth) floor contains (.+)\.$/i.exec(line);
    if (!match) throw new Error(`Cannot read this line: "${show(line)}"`);
    const floor = ordinals.indexOf(match[1].toLowerCase());
    if (given.has(floor)) throw new Error(`The ${ordinals[floor]} floor is given twice`);
    given.add(floor);
    if (match[2].toLowerCase() === 'nothing relevant') continue;
    for (const text of match[2].split(/\s*,\s*(?:and\s+)?|\s+and\s+/)) {
      const item = /^an? ([a-z]+)(-compatible microchip| generator)$/i.exec(text);
      if (!item) throw new Error(`Cannot read this item: "${show(text)}"`);
      const name = item[1].toLowerCase();
      let element = names.indexOf(name);
      if (element < 0) element = names.push(name) - 1;
      if (element >= MAX_PAIRS) throw new Error(`More than ${MAX_PAIRS} elements`);
      const index = 2 * element + (item[2].startsWith('-') ? 1 : 0);
      if (floors[index] !== undefined) throw new Error(`Twice the same item: "${show(text)}"`);
      floors[index] = floor;
    }
  }
  if (given.size < FLOORS) throw new Error('Each of the four floors needs its own line');
  if (!names.length) throw new Error('There is nothing to carry');
  for (const [element, name] of names.entries()) {
    if (floors[2 * element] === undefined) throw new Error(`No generator for ${show(name)}`);
    if (floors[2 * element + 1] === undefined) throw new Error(`No microchip for ${show(name)}`);
  }
  return { names, floors };
}

/** Whether some chip shares a floor with generators but not with its own. */
export function fried(floors: ArrayLike<number>): boolean {
  let generators = 0;
  for (let i = 0; i < floors.length; i += 2) generators |= 1 << floors[i];
  for (let i = 0; i < floors.length; i += 2) {
    if (floors[i] !== floors[i + 1] && generators & (1 << floors[i + 1])) return true;
  }
  return false;
}

const codes = new Uint8Array(MAX_PAIRS);

/**
 * A state as a number: the (generator floor, chip floor) codes of the elements in sorted order, four
 * bits each, then the lift. Elements are interchangeable, so states that only swap them share a key.
 */
export function canon(lift: number, floors: ArrayLike<number>): number {
  const pairs = floors.length / 2;
  for (let p = 0; p < pairs; p++) {
    const code = floors[2 * p] * 4 + floors[2 * p + 1];
    let at = p;
    for (; at > 0 && codes[at - 1] > code; at--) codes[at] = codes[at - 1];
    codes[at] = code;
  }
  let key = 0;
  for (let p = 0; p < pairs; p++) key = key * 16 + codes[p];
  // Up to 34 bits, so no bit operators, which would cut it to 32.
  return key * FLOORS + lift;
}

function decode(key: number, floors: Uint8Array): number {
  const lift = key % FLOORS;
  let rest = (key - lift) / FLOORS;
  for (let p = floors.length / 2 - 1; p >= 0; p--) {
    const code = rest % 16;
    rest = (rest - code) / 16;
    floors[2 * p] = code >> 2;
    floors[2 * p + 1] = code % 4;
  }
  return lift;
}

/** Every choice of one or two of the items on the lift's floor, for each floor next to it. */
function moves(lift: number, floors: ArrayLike<number>) {
  const here: number[] = [];
  for (let i = 0; i < floors.length; i++) if (floors[i] === lift) here.push(i);
  const result: { to: number; carried: number[] }[] = [];
  for (const to of [lift + 1, lift - 1]) {
    if (to < 0 || to >= FLOORS) continue;
    for (let a = 0; a < here.length; a++) {
      result.push({ to, carried: [here[a]] });
      for (let b = a + 1; b < here.length; b++) result.push({ to, carried: [here[a], here[b]] });
    }
  }
  return result;
}

/**
 * Breadth-first search for the fewest lift moves that bring everything to floor 4. The search only
 * knows states up to swapping elements, so the path found is replayed from the real start, each time
 * taking a move that reaches the next state's key.
 */
export function lift(part: Part): Solver<LiftView> {
  return function* (input) {
    const start = parse(input);
    if (part === 2) {
      if (start.names.length + EXTRA.length > MAX_PAIRS) {
        throw new Error(`Part 2 takes at most ${MAX_PAIRS - EXTRA.length} elements`);
      }
      start.names.push(...EXTRA);
      start.floors.push(0, 0, 0, 0);
    }
    const { names } = start;
    if (fried(start.floors)) throw new Error('A chip is already fried at the start');

    const first = canon(0, start.floors);
    /** Each known key and the key it was reached from. */
    const parent = new Map<number, number>([[first, first]]);
    const queue = [first];
    const state = new Uint8Array(start.floors.length);
    /** States taken from the queue so far. */
    let expanded = 0;
    const at = (
      line: string,
      floors: ArrayLike<number>,
      lift: number,
      depth: number,
      carried: readonly number[] = [],
      replay = false,
    ): Step<LiftView> => {
      const counts = { seen: parent.size, queued: queue.length - expanded };
      return {
        line,
        vars: { moves: depth, known: counts.seen },
        view: {
          names, floors: Array.from(floors), lift, carried, replay, moves: depth, ...counts,
          working: line !== 'start' && line !== 'done' && line !== 'none',
        },
      };
    };
    const done = (floors: ArrayLike<number>) => Array.from(floors).every((f) => f === FLOORS - 1);

    yield at('start', start.floors, 0, 0);
    if (done(start.floors)) {
      yield at('done', start.floors, 0, 0, [], true);
      return 0;
    }

    let depth = 0;
    let levelEnd = 1;
    for (let head = 0; head < queue.length; head++) {
      if (head === levelEnd) {
        depth++;
        levelEnd = queue.length;
      }
      const key = queue[head];
      const from = decode(key, state);
      expanded = head + 1;
      if (isCheckpoint(expanded)) yield at('expand', state, from, depth);
      for (const { to, carried } of moves(from, state)) {
        const next = state.slice();
        for (const item of carried) next[item] = to;
        const look = (line: string) => at(line, next, to, depth + 1, carried);
        if (fried(next)) {
          if (expanded <= DETAIL) yield look('fried');
          continue;
        }
        const nextKey = canon(to, next);
        if (parent.has(nextKey)) {
          if (expanded <= DETAIL) yield look('seen');
          continue;
        }
        parent.set(nextKey, key);
        queue.push(nextKey);
        if (expanded <= DETAIL) yield look('add');
        if (!done(next)) continue;

        yield look('found');
        const path = [nextKey];
        while (path[0] !== first) path.unshift(parent.get(path[0])!);
        let real: number[] = start.floors;
        let floor = 0;
        for (let i = 1; i < path.length; i++) {
          const move = moves(floor, real).find(({ to, carried }) => {
            const moved = real.slice();
            for (const item of carried) moved[item] = to;
            return canon(to, moved) === path[i];
          })!;
          real = real.slice();
          for (const item of move.carried) real[item] = move.to;
          floor = move.to;
          yield at('replay', real, floor, i, move.carried, true);
        }
        yield at('done', real, floor, path.length - 1, [], true);
        return path.length - 1;
      }
    }
    yield at('none', start.floors, 0, depth);
    return null;
  };
}
