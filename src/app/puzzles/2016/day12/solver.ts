import { Part, Solver, Step } from '../../puzzle';

export const REGISTERS = ['a', 'b', 'c', 'd'] as const;
export type Register = (typeof REGISTERS)[number];
type Value = Register | number;
export type Instruction =
  | { op: 'cpy'; from: Value; reg: Register }
  | { op: 'inc' | 'dec'; reg: Register }
  | { op: 'jnz'; test: Value; offset: number };

/** A program that needs this many steps without halting is taken to loop forever. */
export const MAX_STEPS = 1_000_000;
export const MAX_LENGTH = 1000;

export interface BunnyView {
  part: Part;
  /** The program, as text, one entry per instruction. The same array in every step. */
  listing: readonly string[];
  /** The instruction just run (the first of an add loop), absent at the start. */
  at?: number;
  /** The instruction that runs next. */
  pc: number;
  regs: Record<Register, number>;
  /** Instructions a plain interpreter would have run. */
  executed: number;
  /** Set when a whole add loop was just done as one addition. */
  added?: { to: Register; from: Register; count: number };
}

const show = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

const exact = (value: number) => {
  if (!Number.isSafeInteger(value)) throw new Error('A number went beyond 2^53 - 1');
  return value;
};

/** One instruction per line: `cpy 7 a`, `cpy a b`, `inc a`, `dec b`, `jnz b -2`. */
export function parse(input: string): Instruction[] {
  const program = input
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): Instruction => {
      const [op, ...args] = line.split(/\s+/);
      const isRegister = (text: string): text is Register => (REGISTERS as readonly string[]).includes(text);
      const reg = (text: string): Register => {
        if (!isRegister(text)) throw new Error(`"${show(text)}" is not a register (a to d) in "${show(line)}"`);
        return text;
      };
      const number = (text: string) => {
        if (!/^[+-]?\d+$/.test(text)) throw new Error(`"${show(text)}" is not a number in "${show(line)}"`);
        return exact(Number(text));
      };
      const value = (text: string): Value => (isRegister(text) ? text : number(text));
      const arity = (n: number) => {
        if (args.length !== n) throw new Error(`"${op}" takes ${n} argument${n > 1 ? 's' : ''}: "${show(line)}"`);
      };
      switch (op) {
        case 'inc':
        case 'dec':
          arity(1);
          return { op, reg: reg(args[0]) };
        case 'cpy':
          arity(2);
          return { op, from: value(args[0]), reg: reg(args[1]) };
        case 'jnz':
          arity(2);
          return { op, test: value(args[0]), offset: number(args[1]) };
        default:
          throw new Error(`Unknown instruction "${show(op)}"`);
      }
    });
  if (!program.length) throw new Error('The program is empty');
  if (program.length > MAX_LENGTH) throw new Error(`The program has ${program.length} instructions, at most ${MAX_LENGTH} are allowed`);
  return program;
}

export const text = (i: Instruction) =>
  i.op === 'cpy' ? `cpy ${i.from} ${i.reg}` : i.op === 'jnz' ? `jnz ${i.test} ${i.offset}` : `${i.op} ${i.reg}`;

/**
 * The registers of an add loop starting at `at`: `inc x`, `dec y` (in either order) and `jnz y -2`, with
 * x and y different. Run from its first line with y > 0 it does exactly x += y, y = 0.
 */
function addLoop(program: readonly Instruction[], at: number) {
  const [first, second, jump] = program.slice(at, at + 3);
  if (jump?.op !== 'jnz' || jump.offset !== -2) return undefined;
  const [inc, dec] = first.op === 'inc' ? [first, second] : [second, first];
  if (inc.op !== 'inc' || dec.op !== 'dec' || inc.reg === dec.reg || jump.test !== dec.reg) return undefined;
  return { to: inc.reg, from: dec.reg };
}

/**
 * Runs the program on registers a to d until the program counter leaves it. All start at 0, except that
 * part 2 starts with c = 1. An add loop is one step, any other instruction is one step too. The answer is
 * register a.
 */
export function bunny(part: Part): Solver<BunnyView> {
  return function* (input) {
    const program = parse(input);
    const listing = program.map(text);
    const loops = program.map((_, at) => addLoop(program, at));
    const regs = { a: 0, b: 0, c: part === 1 ? 0 : 1, d: 0 };
    const read = (v: Value) => (typeof v === 'number' ? v : regs[v]);
    let pc = 0;
    let executed = 0;
    let steps = 0;
    const step = (line: string, at?: number, added?: BunnyView['added']): Step<BunnyView> => ({
      line,
      vars: { ...regs, pc },
      view: { part, listing, at, pc, regs: { ...regs }, executed, added },
    });

    yield step('start');
    while (pc >= 0 && pc < program.length) {
      if (steps++ === MAX_STEPS) throw new Error(`The program ran ${MAX_STEPS} steps without halting`);
      const at = pc;
      const loop = loops[at];
      if (loop && regs[loop.from] > 0) {
        const count = regs[loop.from];
        regs[loop.to] = exact(regs[loop.to] + count);
        regs[loop.from] = 0;
        pc += 3;
        executed += 3 * count;
        yield step('add', at, { ...loop, count });
        continue;
      }
      const i = program[at];
      let move = 1;
      if (i.op === 'cpy') regs[i.reg] = read(i.from);
      else if (i.op === 'inc') regs[i.reg] = exact(regs[i.reg] + 1);
      else if (i.op === 'dec') regs[i.reg] = exact(regs[i.reg] - 1);
      else if (i.op === 'jnz' && read(i.test) !== 0) move = i.offset;
      pc += move;
      executed++;
      yield step(i.op, at);
    }
    yield step('done');
    return regs.a;
  };
}
