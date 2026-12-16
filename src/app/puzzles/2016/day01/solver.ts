import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input, so that every number stays exact and part 2 stays fast. */
const MAX_INSTRUCTIONS = 10_000;
const MAX_DIGITS = 9;

export interface Instruction {
  turn: 'L' | 'R';
  blocks: number;
  /** Where it starts in the input. */
  at: number;
  text: string;
}

export type Point = readonly [number, number];

/** A stretch of the walk, both ends included. It is horizontal or vertical. */
interface Segment {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

export interface WalkView {
  kind: 'walk';
  /** Instructions walked so far, the last of them perhaps only in part. */
  walked: number;
  x: number;
  y: number;
  /** Set once part 2 stands on a block for the second time. */
  found: boolean;
  /** Index in the input of the current instruction, -1 before the first. */
  index: number;
  done?: true;
}

/** North, east, south, west: turning right goes one further. */
export const HEADINGS: readonly Point[] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const NAMES = ['north', 'east', 'south', 'west'];

export const turned = (heading: number, turn: 'L' | 'R') => (heading + (turn === 'R' ? 1 : 3)) % 4;

/** Instructions such as `L4`, separated by commas or white space, up to the first bad one. */
export function parse(input: string): { instructions: Instruction[]; error?: string } {
  const instructions: Instruction[] = [];
  for (const { 0: text, index } of input.matchAll(/[^,\s]+/g)) {
    const match = /^([LR])(\d+)$/.exec(text);
    const n = instructions.length + 1;
    if (!match || match[2].length > MAX_DIGITS) {
      const error = `Instruction ${n} is not L or R and at most ${MAX_DIGITS} digits: "${text.slice(0, 20)}"`;
      return { instructions, error };
    }
    if (n > MAX_INSTRUCTIONS) {
      return { instructions, error: `More than ${MAX_INSTRUCTIONS} instructions` };
    }
    instructions.push({ turn: match[1] as 'L' | 'R', blocks: +match[2], at: index, text });
  }
  return { instructions };
}

/**
 * How many blocks along the walk of `blocks` blocks from (x, y) the first one lies that is on an
 * earlier segment, or Infinity. The block it starts on does not count.
 */
function firstHit(segments: Segment[], [x, y]: Point, [dx, dy]: Point, blocks: number): number {
  if (!blocks) return Infinity;
  const endX = x + dx * blocks;
  const endY = y + dy * blocks;
  const left = Math.min(x + dx, endX);
  const right = Math.max(x + dx, endX);
  const bottom = Math.min(y + dy, endY);
  const top = Math.max(y + dy, endY);
  let first = Infinity;
  for (const s of segments) {
    // The blocks both have, if any.
    const l = Math.max(left, s.left);
    const r = Math.min(right, s.right);
    const b = Math.max(bottom, s.bottom);
    const t = Math.min(top, s.top);
    if (l > r || b > t) continue;
    const distance = dx > 0 ? l - x : dx < 0 ? x - r : dy > 0 ? b - y : y - t;
    first = Math.min(first, distance);
  }
  return first;
}

export function walk(part: Part): Solver<WalkView> {
  return function* (input) {
    const { instructions, error } = parse(input);
    if (error) throw new Error(error);
    const segments: Segment[] = [];
    let x = 0;
    let y = 0;
    let heading = 0;
    let walked = 0;
    let found = false;
    let current: Instruction | undefined;
    const at = (line: string, weight?: number): Step<WalkView> => {
      const vars: Step['vars'] = { position: `(${x}, ${y})`, heading: NAMES[heading] };
      if (current) vars['instruction'] = current.text;
      if (part === 2) vars['|segments|'] = segments.length;
      const index = current?.at ?? -1;
      const done = (line === 'done' || line === 'never') && ({ done: true } as const);
      return { line, weight, vars, view: { kind: 'walk', walked, x, y, found, index, ...done } };
    };

    yield at('start');
    for (const instruction of instructions) {
      current = instruction;
      yield at('forEach', 0.5);
      heading = turned(heading, instruction.turn);
      yield at('turn', 0.5);
      const [dx, dy] = HEADINGS[heading];
      let blocks = instruction.blocks;
      if (part === 2) {
        const hit = firstHit(segments, [x, y], HEADINGS[heading], blocks);
        found = hit <= blocks;
        if (found) blocks = hit;
        yield at('check');
      }
      const [fromX, fromY] = [x, y];
      x += dx * blocks;
      y += dy * blocks;
      walked++;
      if (found) {
        yield at('found', 1.5);
        break;
      }
      if (part === 2) {
        segments.push({
          left: Math.min(fromX, x),
          right: Math.max(fromX, x),
          bottom: Math.min(fromY, y),
          top: Math.max(fromY, y),
        });
      }
      yield at('move', 1.5);
    }
    const distance = Math.abs(x) + Math.abs(y);
    if (part === 2 && !found) {
      yield at('never');
      return null;
    }
    yield at('done');
    return distance;
  };
}
