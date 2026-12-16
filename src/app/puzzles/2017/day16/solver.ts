import { Focus, Part, Solver, Step } from '../../puzzle';

/** The programs, in the order they start, the same for everybody. */
export const PROGRAMS = 'abcdefghijklmnop';
/** The number of dances in part 2, the same for everybody. */
export const DANCES = 1_000_000_000;
/** More moves than this is not a dance we expect. */
export const MAX_MOVES = 100_000;
/** Moves shown one at a time in part 1, after which they go in batches. */
const SHOWN = 24;
/** Dances shown move by move in part 2, after which they go in batches of this many. */
const SHOWN_DANCES = 8;
const CHUNK = 50;
/** About this many steps for the rest of the moves. */
const BATCHES = 200;

export type Move =
  | { kind: 'spin'; n: number }
  | { kind: 'exchange'; a: number; b: number }
  | { kind: 'partner'; a: string; b: string };

export interface PromenadeView {
  part: Part;
  line: string;
  /** Positions the latest move touched. */
  marks: readonly number[];
  /** The move being made, its text and its number (1-based, 0 for none). */
  move: string;
  /** What of the input the step uses: the moves just made, or all of them for a whole dance. */
  used?: Focus;
  moveNo: number;
  moves: number;
  /** Dances done so far, and how many different lines have been seen. */
  dances: number;
  seen: number;
  /** After which dance the line was seen before, or -1. */
  repeat: number;
  /** Length of the cycle once found, else 0, and the dances still to run after the jump. */
  cycle: number;
  left: number;
}

/** The moves with the place of each in the input, so the view can point at it. */
export function parse(input: string): { moves: Move[]; texts: string[]; at: number[] } {
  const moves: Move[] = [];
  const texts: string[] = [];
  const at: number[] = [];
  if (!input.trim()) throw new Error('The input has no dance moves');
  let offset = 0;
  for (const piece of input.split(',')) {
    const text = piece.trim();
    const no = moves.length + 1;
    if (no > MAX_MOVES) throw new Error(`The dance has more than ${MAX_MOVES} moves`);
    const where = `Move ${no} ("${text.slice(0, 12)}")`;
    let m: RegExpExecArray | null;
    if ((m = /^s(\d+)$/.exec(text))) {
      if (Number(m[1]) > PROGRAMS.length) throw new Error(`${where}: a spin is from 0 to ${PROGRAMS.length}`);
      moves.push({ kind: 'spin', n: Number(m[1]) });
    } else if ((m = /^x(\d+)\/(\d+)$/.exec(text))) {
      const [a, b] = [Number(m[1]), Number(m[2])];
      if (a >= PROGRAMS.length || b >= PROGRAMS.length) {
        throw new Error(`${where}: positions are from 0 to ${PROGRAMS.length - 1}`);
      }
      moves.push({ kind: 'exchange', a, b });
    } else if ((m = /^p(.)\/(.)$/.exec(text))) {
      if (!PROGRAMS.includes(m[1]) || !PROGRAMS.includes(m[2])) {
        throw new Error(`${where}: programs are named ${PROGRAMS[0]} to ${PROGRAMS.at(-1)}`);
      }
      moves.push({ kind: 'partner', a: m[1], b: m[2] });
    } else {
      throw new Error(`${where} is not a spin (sN), exchange (xA/B) or partner (pX/Y)`);
    }
    texts.push(text);
    at.push(offset + piece.indexOf(text));
    offset += piece.length + 1;
  }
  return { moves, texts, at };
}

/** Makes one move on the line. */
function apply(line: string[], move: Move): void {
  if (move.kind === 'spin') {
    line.unshift(...line.splice(line.length - move.n));
  } else {
    const [a, b] = move.kind === 'exchange' ? [move.a, move.b] : [line.indexOf(move.a), line.indexOf(move.b)];
    [line[a], line[b]] = [line[b], line[a]];
  }
}

/** Where the move left its mark: the positions it moved or swapped. */
function touched(line: readonly string[], move: Move): number[] {
  if (move.kind === 'spin') return Array.from({ length: move.n }, (_, i) => i);
  if (move.kind === 'exchange') return [move.a, move.b];
  return [line.indexOf(move.a), line.indexOf(move.b)];
}

const KINDS = { spin: 'spin', exchange: 'exchange', partner: 'partner' } as const;

/**
 * Sixteen programs stand in a line and dance the moves of the input. Part 1 is the line after one dance.
 * Part 2 is the line after a billion dances: each dance does the same to the line, so the lines repeat
 * and only the dances up to the first repeat, and the remainder of the cycle, need to be danced.
 * `dances` is the number in part 2, which tests lower.
 */
export function promenade(part: Part, dances: number = DANCES): Solver<PromenadeView> {
  return function* (input) {
    const { moves, texts, at } = parse(input);
    const line = [...PROGRAMS];
    const dance = () => moves.forEach((move) => apply(line, move));

    const state = { marks: [] as number[], move: '', span: undefined as [number, number] | undefined, moveNo: 0, n: 0, repeat: -1, cycle: 0, left: 0 };
    const seen = new Map<string, number>();
    const used = (name: string): Focus | undefined => {
      if (name === 'dance' || name === 'finish') return 'all';
      return name === 'done' || !state.span ? undefined : { ranges: [state.span] };
    };
    const step = (name: string): Step<PromenadeView> => ({
      line: name,
      vars: part === 1
        ? { line: line.join(''), move: state.moveNo }
        : { line: line.join(''), n: state.n, seen: seen.size },
      view: {
        part, line: line.join(''), marks: state.marks, move: state.move, used: used(name), moveNo: state.moveNo,
        moves: moves.length, dances: state.n, seen: seen.size, repeat: state.repeat, cycle: state.cycle,
        left: state.left,
      },
    });

    yield step('start');
    if (part === 1) {
      const interval = Math.max(1, Math.ceil((moves.length - SHOWN) / BATCHES));
      let i = 0;
      while (i < moves.length) {
        const from = i;
        const to = i < SHOWN ? i + 1 : Math.min(moves.length, i + interval);
        while (i < to) apply(line, moves[i++]);
        const last = moves[i - 1];
        Object.assign(state, { marks: touched(line, last), move: texts[i - 1], span: [at[from], at[i - 1] + texts[i - 1].length], moveNo: i });
        yield step(KINDS[last.kind]);
      }
      state.marks = [];
      yield step('done');
      return line.join('');
    }

    for (;;) {
      let repeat = seen.get(line.join('')) ?? -1;
      if (repeat >= 0 || state.n >= dances) {
        state.repeat = repeat;
        yield step('check');
        break;
      }
      if (state.n < SHOWN_DANCES) {
        state.repeat = -1;
        yield step('check');
        seen.set(line.join(''), state.n);
        yield step('remember');
        dance();
        state.n++;
        yield step('dance');
      } else {
        for (let i = 0; i < CHUNK && repeat < 0 && state.n < dances; i++) {
          seen.set(line.join(''), state.n);
          dance();
          state.n++;
          repeat = seen.get(line.join('')) ?? -1;
        }
        state.repeat = -1;
        yield step('dance');
      }
    }
    if (state.repeat >= 0) {
      state.cycle = state.n - state.repeat;
      yield step('cycle');
      state.left = (dances - state.n) % state.cycle;
      yield step('jump');
      for (let shown = 0; state.left > 0; shown++) {
        const todo = shown < SHOWN_DANCES ? 1 : Math.min(CHUNK, state.left);
        for (let i = 0; i < todo; i++) dance();
        state.n += todo;
        state.left -= todo;
        yield step('finish');
      }
    }
    yield step('done');
    return line.join('');
  };
}
