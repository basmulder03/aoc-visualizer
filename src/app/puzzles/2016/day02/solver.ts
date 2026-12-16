import { Part, Solver, Step } from '../../puzzle';

/** Limit on pasted input, so that the code and the playback stay a sensible size. */
const MAX_CHARACTERS = 100_000;

export type Move = 'U' | 'D' | 'L' | 'R';

const STEPS: Record<Move, readonly [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
const LABELS = '123456789ABCD';

export interface Keypad {
  size: number;
  /** Row by row from the top, a space where there is no key. */
  keys: string[];
}

/** A square of 3 by 3 keys for part 1, a diamond of radius 2 for part 2. */
export function keypad(part: Part): Keypad {
  const radius = part === 1 ? 1 : 2;
  const size = 2 * radius + 1;
  let next = 0;
  const keys = Array.from({ length: size * size }, (_, i) => {
    const dx = Math.abs((i % size) - radius);
    const dy = Math.abs(Math.floor(i / size) - radius);
    // The square reaches to its corners; the diamond is measured in steps from the middle.
    const inside = part === 1 || dx + dy <= radius;
    return inside ? LABELS[next++] : ' ';
  });
  return { size, keys };
}

export interface KeypadView {
  kind: 'keypad';
  part: Part;
  /** The key under the finger. */
  key: string;
  code: string;
  /** Number of the current line of moves and of the move in it, 0 before the first. */
  line: number;
  lines: number;
  move: number;
  /** Set when the current move would leave the keypad. */
  blocked: boolean;
  /** Index in the input of the current move, -1 before the first. */
  index: number;
  /** Set on the closing step, when nothing of the input is in use. */
  done?: boolean;
}

/** The lines of moves, blank ones left out, with where each starts in the input. */
export function parse(input: string): { moves: string; at: number }[] {
  if (input.length > MAX_CHARACTERS) throw new Error(`More than ${MAX_CHARACTERS} characters`);
  const lines: { moves: string; at: number }[] = [];
  let start = 0;
  input.split('\n').forEach((text, i) => {
    const moves = text.trim();
    const bad = /[^UDLR]/.exec(moves);
    if (bad) throw new Error(`Line ${i + 1} has "${bad[0]}", but a move is U, D, L or R`);
    if (moves) lines.push({ moves, at: start + text.indexOf(moves) });
    start += text.length + 1;
  });
  if (!lines.length) throw new Error('There are no moves: give lines of U, D, L and R');
  return lines;
}

export function press(part: Part): Solver<KeypadView> {
  return function* (input) {
    const lines = parse(input);
    const { size, keys } = keypad(part);
    let position = keys.indexOf('5');
    let code = '';
    let line = 0;
    let move = 0;
    let index = -1;
    let blocked = false;
    const at = (name: string, weight?: number): Step<KeypadView> => {
      const key = keys[position];
      const vars: Step['vars'] = { key, code: `"${code}"` };
      if (move) vars['move'] = input[index];
      const view: KeypadView = {
        kind: 'keypad', part, key, code, line, lines: lines.length, move, blocked, index,
        done: name === 'done' || undefined,
      };
      return { line: name, weight, vars, view };
    };

    yield at('start');
    for (const { moves, at: from } of lines) {
      line++;
      move = 0;
      index = from;
      blocked = false;
      yield at('forEach');
      for (const letter of moves) {
        index = from + move++;
        const [dx, dy] = STEPS[letter as Move];
        const x = (position % size) + dx;
        const y = Math.floor(position / size) + dy;
        blocked = x < 0 || x >= size || y < 0 || y >= size || keys[y * size + x] === ' ';
        if (!blocked) position = y * size + x;
        yield at(blocked ? 'stay' : 'move');
      }
      code += keys[position];
      blocked = false;
      yield at('press', 3);
    }
    yield at('done');
    return code;
  };
}
