import { Answer, Part, Solver, Step } from '../../puzzle';

/** Cells of tape shown around the cursor. */
export const WINDOW = 31;

/** Steps that are shown one at a time before the rest is shown in batches. */
const SLOW_STEPS = 12;
const BATCHES = 300;
export const NO_PART_2 = 'no part 2';

export interface Rule {
  write: number;
  /** -1 left, 1 right. */
  move: number;
  next: number;
  /** The input lines, counted from 0, of its "If", "Write", "Move" and "Continue". */
  at: readonly number[];
}

export interface Blueprint {
  begin: number;
  steps: number;
  names: readonly string[];
  /** Per state, the rule for a 0 and for a 1. */
  rules: readonly (readonly [Rule, Rule])[];
}

export interface TapeView {
  part: 1;
  step: number;
  steps: number;
  state: string;
  ones: number;
  /** The cells around the cursor, `.` for 0 and `#` for 1. */
  cells: string;
  /** The rule just read or applied, as text. */
  rule: string;
  /** What the step reads: the whole blueprint, or one line of it, counted from 0. */
  reads?: 'all' | number;
}

/** Part 2 has nothing to solve. */
export type MachineView = TapeView | { part: 2 };

const name = (word: string) => word.replace(/[.:]+$/, '');

/** Reads the blueprint by its keywords, ignoring blank lines, indentation and line ends. */
export function parse(input: string): Blueprint {
  let begin: string | undefined;
  let steps: number | undefined;
  const order: string[] = [];
  type Raw = Partial<{ write: number; move: number; next: string }> & { at: number[] };
  const raw = new Map<string, Raw[]>();
  let rules: Raw[] | undefined;
  let rule: Raw | undefined;
  for (const [i, line] of input.split(/\r?\n/).entries()) {
    let m: RegExpMatchArray | null;
    if ((m = line.match(/begin in state\s+(\S+)/i))) begin = name(m[1]);
    else if ((m = line.match(/after\s+(\d+)\s+steps?/i))) steps = Number(m[1]);
    else if ((m = line.match(/\bin state\s+(\S+)/i))) {
      const state = name(m[1]);
      if (raw.has(state)) throw new Error(`State ${state} is described twice`);
      order.push(state);
      raw.set(state, (rules = []));
    } else if ((m = line.match(/current value is\s+([01])/i))) {
      if (!rules) throw new Error('A rule comes before any "In state"');
      rules[Number(m[1])] = rule = { at: [i] };
    } else if ((m = line.match(/write the value\s+([01])/i))) {
      if (!rule) throw new Error('A "Write" comes before any "If the current value"');
      rule.write = Number(m[1]);
      rule.at[1] = i;
    } else if ((m = line.match(/move one slot to the\s+(left|right)/i))) {
      if (!rule) throw new Error('A "Move" comes before any "If the current value"');
      rule.move = m[1].toLowerCase() === 'left' ? -1 : 1;
      rule.at[2] = i;
    } else if ((m = line.match(/continue with state\s+(\S+)/i))) {
      if (!rule) throw new Error('A "Continue" comes before any "If the current value"');
      rule.next = name(m[1]);
      rule.at[3] = i;
    }
  }
  if (begin === undefined) throw new Error('No "Begin in state" line');
  if (steps === undefined) throw new Error('No "after N steps" line');
  if (!order.length) throw new Error('No "In state" blocks');
  const index = (state: string, where: string) => {
    const i = order.indexOf(state);
    if (i < 0) throw new Error(`Unknown state ${state} in ${where}`);
    return i;
  };
  return {
    begin: index(begin, 'the begin line'),
    steps,
    names: order,
    rules: order.map((state) => {
      const pair = [0, 1].map((v) => {
        const r = raw.get(state)![v];
        if (r?.write === undefined || r.move === undefined || r.next === undefined) {
          throw new Error(`State ${state} has no complete rule for the value ${v}`);
        }
        return { write: r.write, move: r.move, next: index(r.next, `state ${state}`), at: r.at };
      });
      return [pair[0], pair[1]] as const;
    }),
  };
}

/**
 * Runs the machine on a tape of zeros that is infinite both ways: a byte array that doubles when the
 * cursor nears an edge. Yields a step per part of a step at first, then batches of whole steps.
 */
function* run(input: string): Generator<Step<MachineView>, Answer, void> {
  const { begin, steps, names, rules } = parse(input);
  let size = 64;
  let tape = new Uint8Array(size);
  let pos = size >> 1;
  let state = begin;
  let ones = 0;
  let step = 0;
  let rule = '';
  // The rules flattened, indexed by state × 2 + value, for the long runs.
  const write = Int8Array.from(rules.flatMap(([a, b]) => [a.write, b.write]));
  const move = Int8Array.from(rules.flatMap(([a, b]) => [a.move, b.move]));
  const next = Int32Array.from(rules.flatMap(([a, b]) => [a.next, b.next]));

  const grow = () => {
    const next = new Uint8Array(2 * size);
    next.set(tape, size >> 1);
    pos += size >> 1;
    size *= 2;
    tape = next;
  };
  const view = (reads?: TapeView['reads']): TapeView => {
    let cells = '';
    for (let i = pos - (WINDOW >> 1); i <= pos + (WINDOW >> 1); i++) cells += i >= 0 && i < size && tape[i] ? '#' : '.';
    return { part: 1, step, steps, state: names[state], ones, cells, rule, reads };
  };
  const show = (line: string, reads?: TapeView['reads']): Step<MachineView> => ({
    line,
    vars: { step, state: names[state], ones },
    view: view(reads),
  });
  const describe = (s: number, v: number) => {
    const r = rules[s][v];
    return `${names[s]},${v}: write ${r.write}, ${r.move < 0 ? 'left' : 'right'}, ${names[r.next]}`;
  };

  yield show('start');
  const batch = Math.max(1, Math.ceil(steps / BATCHES));
  while (step < steps) {
    if (step < SLOW_STEPS) {
      if (pos < 2 || pos >= size - 2) grow();
      const value = tape[pos];
      const r = rules[state][value];
      rule = describe(state, value);
      yield show('read', r.at[0]);
      ones += r.write - value;
      tape[pos] = r.write;
      yield show('write', r.at[1]);
      pos += r.move;
      yield show('move', r.at[2]);
      state = r.next;
      step++;
      yield show('next', r.at[3]);
    } else {
      let last = 0;
      let before = state;
      for (const end = Math.min(steps, step + batch); step < end; step++) {
        if (pos < 2 || pos >= size - 2) grow();
        const value = tape[pos];
        const i = state * 2 + value;
        ones += write[i] - value;
        tape[pos] = write[i];
        pos += move[i];
        last = value;
        before = state;
        state = next[i];
      }
      rule = describe(before, last);
      yield show('next', 'all');
    }
  }
  yield show('done');
  return ones;
}

function* ending(): Generator<Step<MachineView>, Answer, void> {
  yield { line: 'end', vars: {}, view: { part: 2 } };
  return NO_PART_2;
}

/** Part 1: the number of 1s on the tape at the checksum. Part 2 has nothing to solve. */
export function checksum(part: Part): Solver<MachineView> {
  return part === 1 ? run : ending;
}
