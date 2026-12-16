import { Solver, Step } from '../../puzzle';

/** Instructions shown one at a time in part 1, and candidates in part 2, before batching. */
const SLOW_INSTRUCTIONS = 40;
const SLOW_CANDIDATES = 10;
const BATCHES = 250;
/** Part 1 gives up beyond this many instructions; part 2 beyond this many candidates or set-up steps. */
const MAX_INSTRUCTIONS = 50_000_000;
const MAX_CANDIDATES = 10_000_000;
const MAX_SETUP = 10_000;
/** Lines of the program listing shown in part 1. */
const LISTING_ROWS = 9;

export interface CoprocessorView {
  part: 1 | 2;
  /** Part 1: the program around the current instruction, `>` marking it, padded to a fixed height. */
  listing: readonly string[];
  registers: readonly number[];
  pc: number;
  executed: number;
  muls: number;
  /** The instructions this step used: the last one run, or those of the set-up or the stride. */
  used?: readonly number[];
  /** Part 2. */
  b: number;
  c: number;
  step: number;
  candidate: number;
  /** The smallest divisor found, 0 when there is none, -1 before the test. */
  divisor: number;
  index: number;
  total: number;
  h: number;
}

interface Operand {
  /** Register 0..7, or -1 for a number. */
  reg: number;
  value: number;
}
interface Instruction {
  op: 'set' | 'sub' | 'mul' | 'jnz';
  x: Operand;
  y: Operand;
  text: string;
}

const REGISTERS = 'abcdefgh';

function operand(token: string, line: number): Operand {
  const reg = REGISTERS.indexOf(token);
  if (token.length === 1 && reg >= 0) return { reg, value: 0 };
  if (!/^-?\d+$/.test(token)) throw new Error(`Line ${line}: "${token}" is not a register a-h or an integer`);
  return { reg: -1, value: Number(token) };
}

function parse(input: string): Instruction[] {
  const program = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((text, i) => {
      const [op, x, y, ...rest] = text.split(/\s+/);
      if (!['set', 'sub', 'mul', 'jnz'].includes(op) || !x || !y || rest.length) {
        throw new Error(`Line ${i + 1}: "${text}" is not set, sub, mul or jnz with two operands`);
      }
      return { op: op as Instruction['op'], x: operand(x, i + 1), y: operand(y, i + 1), text };
    });
  if (!program.length) throw new Error('The program is empty');
  return program;
}

/** A small interpreter that can run a given number of instructions at a time. */
function machine(program: readonly Instruction[], a: number) {
  const registers = [a, 0, 0, 0, 0, 0, 0, 0];
  const state = { pc: 0, at: 0, executed: 0, muls: 0, op: 'set' as Instruction['op'] };
  const read = (o: Operand) => (o.reg >= 0 ? registers[o.reg] : o.value);
  /** Runs up to `count` instructions, stopping early when pc leaves the program or reaches `stopAt`. */
  const run = (count: number, stopAt = -1) => {
    for (let n = 0; n < count && state.pc >= 0 && state.pc < program.length && state.pc !== stopAt; n++) {
      const { op, x, y } = program[state.pc];
      state.at = state.pc;
      state.op = op;
      state.executed++;
      if (op === 'jnz') {
        state.pc += read(x) !== 0 ? read(y) : 1;
        continue;
      }
      if (x.reg < 0) throw new Error(`Line ${state.pc + 1}: ${op} needs a register first`);
      if (op === 'set') registers[x.reg] = read(y);
      else if (op === 'sub') registers[x.reg] -= read(y);
      else {
        registers[x.reg] *= read(y);
        state.muls++;
      }
      state.pc++;
    }
  };
  const inside = () => state.pc >= 0 && state.pc < program.length;
  return { registers, state, run, inside };
}

function listing(program: readonly Instruction[], pc: number): string[] {
  const first = Math.max(0, Math.min(pc - (LISTING_ROWS >> 1), program.length - LISTING_ROWS));
  return Array.from({ length: LISTING_ROWS }, (_, r) => {
    const i = first + r;
    return i < program.length ? `${i === pc ? '>' : ' '}${String(i).padStart(3)} ${program[i].text.slice(0, 28)}` : '';
  });
}

/** The smallest divisor of n from 2 up to its square root, or 0. */
function smallestDivisor(n: number): number {
  if (n < 4) return 0;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return 0;
}

const blank = (part: 1 | 2): CoprocessorView => ({
  part, listing: [], registers: [], pc: 0, executed: 0, muls: 0,
  b: 0, c: 0, step: 0, candidate: 0, divisor: -1, index: 0, total: 0, h: 0,
});

/**
 * Part 1 runs the program as it is and counts its multiplications, one instruction per step at first,
 * then in batches. Part 2 does not run it: it reads the set-up and counts the composite numbers the
 * main loop would test, one candidate per step at first, then in batches.
 */
export function* coprocessor(input: string, composites: boolean): Generator<Step<CoprocessorView>, number, void> {
  const program = parse(input);
  return composites ? yield* countCandidates(program) : yield* runProgram(program);
}

function* runProgram(program: readonly Instruction[]): Generator<Step<CoprocessorView>, number, void> {
  // A silent first run gives the length, so that the batches add up to a bounded number of steps.
  const dry = machine(program, 0);
  dry.run(MAX_INSTRUCTIONS + 1);
  if (dry.inside()) throw new Error(`The program ran more than ${MAX_INSTRUCTIONS} instructions without ending`);
  const batch = Math.max(1, Math.ceil((dry.state.executed - SLOW_INSTRUCTIONS) / BATCHES));

  const { registers, state, run, inside } = machine(program, 0);
  const view = (): CoprocessorView => ({
    ...blank(1),
    listing: listing(program, state.pc),
    registers: [...registers],
    pc: state.pc,
    executed: state.executed,
    muls: state.muls,
    total: dry.state.executed,
  });
  const step = (line: string, used?: readonly number[]): Step<CoprocessorView> => ({
    line,
    vars: { pc: state.pc, muls: state.muls },
    view: { ...view(), used },
  });

  yield step('start');
  while (inside()) {
    run(state.executed < SLOW_INSTRUCTIONS ? 1 : batch);
    yield step(state.op === 'jnz' ? 'jump' : state.op, [state.at]);
  }
  yield step('done');
  return state.muls;
}

function* countCandidates(program: readonly Instruction[]): Generator<Step<CoprocessorView>, number, void> {
  const last = program.length - 1;
  const loop = program[last];
  if (loop.op !== 'jnz' || loop.x.reg >= 0 || loop.x.value === 0 || loop.y.reg >= 0 || loop.y.value >= 0) {
    throw new Error('Expected the last line to jump back unconditionally (jnz <number> <negative number>)');
  }
  const start = last + loop.y.value;
  if (start < 0) throw new Error('The last line jumps to before the start of the program');
  const stride = program.findLast((i) => i.op === 'sub' && i.x.reg === 1 && i.y.reg < 0 && i.y.value < 0);
  if (!stride) throw new Error('Expected a "sub b -N" line that steps b');
  const size = -stride.y.value;

  const setup = machine(program, 1);
  const ran = new Set<number>();
  for (let n = 0; n < MAX_SETUP && setup.inside() && setup.state.pc !== start; n++) {
    setup.run(1);
    ran.add(setup.state.at);
  }
  if (setup.state.pc !== start) throw new Error(`The set-up does not reach line ${start + 1} within ${MAX_SETUP} instructions`);
  const b = setup.registers[1];
  const c = setup.registers[2];
  if (c < b || (c - b) % size !== 0) throw new Error(`b = ${b} never reaches c = ${c} in steps of ${size}`);
  const total = (c - b) / size + 1;
  if (total > MAX_CANDIDATES) throw new Error(`${total} candidates is too many`);

  let h = 0;
  let index = 0;
  let candidate = b;
  let divisor = -1;
  const step = (line: string, used?: readonly number[]): Step<CoprocessorView> => ({
    line,
    vars: { n: candidate, h },
    view: { ...blank(2), used, b, c, step: size, candidate, divisor, index, total, h },
  });

  yield step('setup', [...ran].sort((x, y) => x - y));
  yield step('stride', [program.lastIndexOf(stride)]);
  const batch = Math.max(1, Math.ceil((total - SLOW_CANDIDATES) / BATCHES));
  while (index < total) {
    const slow = index < SLOW_CANDIDATES;
    const count = slow ? 1 : Math.min(batch, total - index);
    divisor = -1;
    if (slow) {
      candidate = b + index * size;
      yield step('candidate');
    }
    for (let k = 0; k < count; k++) {
      candidate = b + (index + k) * size;
      divisor = smallestDivisor(candidate);
      if (divisor) h++;
    }
    index += count;
    yield step('test');
    if (slow && divisor) yield step('count');
  }
  yield step('done');
  return h;
}

/** Part 1: how many times `mul` runs. */
export const countMuls: Solver<CoprocessorView> = (input) => coprocessor(input, false);

/** Part 2: the value of h, with a = 1, by counting the composite numbers. */
export const countComposites: Solver<CoprocessorView> = (input) => coprocessor(input, true);
