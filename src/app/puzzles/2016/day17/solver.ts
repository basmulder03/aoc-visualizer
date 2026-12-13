import { md5, md5Block } from '../../../shared/algorithms/md5';
import { Part, Solver, Step } from '../../puzzle';

/** Rooms along each side of the grid. */
export const SIDE = 4;
export const DOORS = 'UDLR';
const MOVES = [[0, -1], [0, 1], [-1, 0], [1, 0]];
export const MAX_PASSCODE = 32;
/** Most rooms hashed before giving up. */
export const MAX_ROOMS = 1_000_000;
/** Rooms of which every move gets a step; after them one room in `SAMPLE` does. */
export const DETAIL = 60;
export const SAMPLE = 500;
/** How many of the latest moves a step carries. */
export const TAIL = 112;

export interface VaultView {
  part: Part;
  passcode: string;
  x: number;
  y: number;
  /** The moves made, and the latest of them. */
  length: number;
  tail: string;
  /** The first four hex digits of this room's digest, one per door, once hashed. */
  digits?: string;
  /** Rooms hashed so far. */
  hashed: number;
  /** Paths waiting in part 1's queue. */
  queued?: number;
  /** The longest way to the vault found in part 2. */
  longest?: number;
}

export function parse(input: string): string {
  const passcode = input.trim();
  if (!passcode) throw new Error('The passcode is empty');
  if (!/^[!-~]+$/.test(passcode)) throw new Error('The passcode must be a single word of plain characters');
  if (passcode.length > MAX_PASSCODE) {
    throw new Error(`The passcode has ${passcode.length} characters, at most ${MAX_PASSCODE} are allowed`);
  }
  return passcode;
}

/** A door is open when its hex digit is b, c, d, e or f. */
export const isOpen = (digit: string) => digit >= 'b';

/** Whether the door leads anywhere: open, and not through the outer wall. */
const leads = (digits: string, door: number, x: number, y: number) => {
  const nx = x + MOVES[door][0];
  const ny = y + MOVES[door][1];
  return isOpen(digits[door]) && nx >= 0 && ny >= 0 && nx < SIDE && ny < SIDE;
};

const isVault = (x: number, y: number) => x === SIDE - 1 && y === SIDE - 1;

/** The passcode followed by a path, and the digests of the rooms along it. */
function hasher(passcode: string, most: number) {
  const message = new Uint8Array(passcode.length + most);
  message.set(new TextEncoder().encode(passcode));
  /** Four words for every full block: the MD5 state after mixing it in. */
  const chain = new Int32Array(((message.length >> 6) + 1) * 4);
  const state = new Int32Array(4);
  const after = (blocks: number) => chain.subarray((blocks - 1) * 4, blocks * 4);
  let hashed = 0;

  /** Mixes in the block that the byte before `length` has just completed, if it has. */
  const extend = (length: number) => {
    if (length % 64) return;
    const blocks = length / 64;
    if (blocks > 1) after(blocks).set(after(blocks - 1));
    md5Block(message, length - 64, after(blocks));
  };

  return {
    message,
    extend,
    get hashed() {
      return hashed;
    },
    /** The door digits after a path of `length` moves; only the last, partial blocks are hashed. */
    digits(length: number): string {
      if (hashed === most) throw new Error(`Gave up after ${most} rooms: this passcode has too many paths`);
      hashed++;
      const end = passcode.length + length;
      const blocks = end >> 6;
      if (blocks) state.set(after(blocks));
      md5(message, end, state, blocks * 64);
      const two = (byte: number) => ((state[0] >>> (byte * 8)) & 0xff).toString(16).padStart(2, '0');
      return two(0) + two(1);
    },
  };
}

const isShown = (room: number) => room <= DETAIL || room % SAMPLE === 0;

/**
 * Part 1: breadth-first search, so the first path to reach the vault is a shortest one. The answer is
 * that path, or `null` when every path ends behind locked doors.
 */
export function shortest(most = MAX_ROOMS): Solver<VaultView> {
  return function* (input) {
    const passcode = parse(input);
    const hash = hasher(passcode, most);
    const queue = [{ path: '', x: 0, y: 0 }];
    let head = 0;
    const show = (line: string, { path, x, y }: (typeof queue)[number], digits?: string): Step<VaultView> => ({
      line,
      vars: { moves: path.length, queued: queue.length - head, ...(digits && { h: digits }) },
      view: {
        part: 1,
        passcode,
        x,
        y,
        length: path.length,
        tail: path.slice(-TAIL),
        digits,
        hashed: hash.hashed,
        queued: queue.length - head,
      },
    });

    yield show('start', queue[0]);
    let room = queue[0];
    while (head < queue.length) {
      room = queue[head++];
      const { path, x, y } = room;
      const shown = isShown(head);
      if (shown) yield show('take', room);
      if (isVault(x, y)) {
        yield show('done', room);
        return path;
      }
      // Queued paths differ anywhere, so no blocks are shared: each is written out and hashed whole.
      for (let i = 0; i < path.length; i++) {
        hash.message[passcode.length + i] = path.charCodeAt(i);
        hash.extend(passcode.length + i + 1);
      }
      const digits = hash.digits(path.length);
      if (shown) yield show('hash', room, digits);
      for (let door = 0; door < DOORS.length; door++) {
        if (!leads(digits, door, x, y)) continue;
        queue.push({ path: path + DOORS[door], x: x + MOVES[door][0], y: y + MOVES[door][1] });
        if (shown) yield show('add', room, digits);
      }
    }
    yield show('none', room);
    return null;
  };
}

/**
 * Part 2: every path has to be followed to its end, so depth first, which holds only the one path.
 * Paths that share a start also share the MD5 work on its full blocks. The answer is the length of
 * the longest path to the vault, or `null` when there is none.
 */
export function longest(most = MAX_ROOMS): Solver<VaultView> {
  return function* (input) {
    const passcode = parse(input);
    const hash = hasher(passcode, most);
    const decoder = new TextDecoder();
    /** The rooms of the current path, each with the next door to try. */
    const stack: { x: number; y: number; digits: string; door: number }[] = [];
    let best = 0;
    /** The latest moves of the first path of that length. */
    let bestTail = '';
    const tailOf = (length: number) => {
      const end = passcode.length + length;
      return decoder.decode(hash.message.subarray(Math.max(passcode.length, end - TAIL), end));
    };
    const show = (line: string, x: number, y: number, length: number, digits?: string, tail = tailOf(length)): Step<VaultView> => ({
      line,
      vars: { moves: length, longest: best || 'none', ...(digits && { h: digits }) },
      view: { part: 2, passcode, x, y, length, tail, digits, hashed: hash.hashed, longest: best },
    });

    yield show('start', 0, 0, 0);
    const digits = hash.digits(0);
    stack.push({ x: 0, y: 0, digits, door: 0 });
    yield show('hash', 0, 0, 0, digits);
    while (stack.length) {
      const room = stack[stack.length - 1];
      const door = room.door++;
      const length = stack.length - 1;
      if (door === DOORS.length) {
        stack.pop();
        if (isShown(hash.hashed)) yield show('back', room.x, room.y, length, room.digits);
        continue;
      }
      if (!leads(room.digits, door, room.x, room.y)) continue;
      const x = room.x + MOVES[door][0];
      const y = room.y + MOVES[door][1];
      hash.message[passcode.length + length] = DOORS.charCodeAt(door);
      hash.extend(passcode.length + length + 1);
      if (isShown(hash.hashed)) yield show('enter', x, y, length + 1);
      if (isVault(x, y)) {
        if (length + 1 > best) {
          best = length + 1;
          bestTail = tailOf(best);
          yield show('longer', x, y, best);
        }
        continue;
      }
      const digits = hash.digits(length + 1);
      stack.push({ x, y, digits, door: 0 });
      if (isShown(hash.hashed)) yield show('hash', x, y, length + 1, digits);
    }
    // The end shows the longest path, standing in the vault.
    if (best) yield show('done', SIDE - 1, SIDE - 1, best, undefined, bestTail);
    else yield show('none', 0, 0, 0);
    return best || null;
  };
}

export const vault = (part: Part) => (part === 1 ? shortest() : longest());
