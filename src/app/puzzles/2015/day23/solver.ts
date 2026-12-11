import { Part, Solver, Step } from '../../puzzle';

export type Register = 'a' | 'b';
export type Instruction =
  | { op: 'hlf' | 'tpl' | 'inc'; reg: Register }
  | { op: 'jmp'; offset: number }
  | { op: 'jie' | 'jio'; reg: Register; offset: number };

/** A program that runs this many instructions without halting is taken to loop forever. */
export const MAX_STEPS = 5_000_000;
export const MAX_LENGTH = 1000;

export interface LockView {
  part: Part;
  /** The program, as text, one entry per instruction. The same array in every step. */
  listing: readonly string[];
  /** The instruction just run, absent at the start. */
  at?: number;
  /** The instruction that runs next. */
  pc: number;
  a: number;
  b: number;
  executed: number;
}

const show = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

/** One instruction per line: `hlf a`, `jmp -3`, `jie b, +4`. Offsets may carry a sign. */
export function parse(input: string): Instruction[] {
  const program = input
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): Instruction => {
      const [, op, rest] = /^(\S+)\s*(.*)$/.exec(line)!;
      const args = rest ? rest.split(',').map((arg) => arg.trim()) : [];
      const reg = (text = ''): Register => {
        if (text !== 'a' && text !== 'b') throw new Error(`"${show(text)}" is not a register (a or b) in "${show(line)}"`);
        return text;
      };
      const offset = (text = '') => {
        if (!/^[+-]?\d+$/.test(text)) throw new Error(`"${show(text)}" is not an offset in "${show(line)}"`);
        return Number(text);
      };
      const arity = (n: number) => {
        if (args.length !== n) throw new Error(`"${op}" takes ${n} argument${n > 1 ? 's' : ''}: "${show(line)}"`);
      };
      switch (op) {
        case 'hlf':
        case 'tpl':
        case 'inc':
          arity(1);
          return { op, reg: reg(args[0]) };
        case 'jmp':
          arity(1);
          return { op, offset: offset(args[0]) };
        case 'jie':
        case 'jio':
          arity(2);
          return { op, reg: reg(args[0]), offset: offset(args[1]) };
        default:
          throw new Error(`Unknown instruction "${show(op)}"`);
      }
    });
  if (!program.length) throw new Error('The program is empty');
  if (program.length > MAX_LENGTH) throw new Error(`The program has ${program.length} instructions, at most ${MAX_LENGTH} are allowed`);
  return program;
}

const exact = (value: number) => {
  if (value > Number.MAX_SAFE_INTEGER) throw new Error('A register grew beyond 2^53 - 1');
  return value;
};

export const text = (i: Instruction) =>
  i.op === 'jmp' ? `jmp ${i.offset}` : 'offset' in i ? `${i.op} ${i.reg}, ${i.offset}` : `${i.op} ${i.reg}`;

/**
 * Runs the program on registers a and b until the program counter leaves it (before the first or after
 * the last instruction), one step per instruction run. Part 1 starts with a = 0, part 2 with a = 1. The
 * answer is register b. Registers are whole numbers that stay exact, so a program that grows one past
 * 2^53 - 1, or runs more than MAX_STEPS instructions, is an error.
 */
export function lock(part: Part): Solver<LockView> {
  return function* (input) {
    const program = parse(input);
    const listing = program.map(text);
    const regs = { a: part === 1 ? 0 : 1, b: 0 };
    let pc = 0;
    let executed = 0;
    const step = (line: string, vars: Step['vars'], at?: number): Step<LockView> => ({
      line,
      vars,
      view: { part, listing, at, pc, a: regs.a, b: regs.b, executed },
    });

    yield step('start', { a: regs.a, b: regs.b, pc });
    while (pc >= 0 && pc < program.length) {
      if (executed === MAX_STEPS) throw new Error(`The program ran ${MAX_STEPS} instructions without halting`);
      const at = pc;
      const i = program[pc];
      let move = 1;
      if (i.op === 'hlf') regs[i.reg] = Math.floor(regs[i.reg] / 2);
      else if (i.op === 'tpl') regs[i.reg] = exact(regs[i.reg] * 3);
      else if (i.op === 'inc') regs[i.reg] = exact(regs[i.reg] + 1);
      else if (i.op === 'jmp') move = i.offset;
      else if (i.op === 'jie' && regs[i.reg] % 2 === 0) move = i.offset;
      else if (i.op === 'jio' && regs[i.reg] === 1) move = i.offset;
      pc += move;
      executed++;
      yield step(i.op, { a: regs.a, b: regs.b, pc }, at);
    }
    yield step('done', { b: regs.b });
    return regs.b;
  };
}
