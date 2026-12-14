import {
  MAX_STEPS, Register, addLoop, exact, execute, parseProgram, text,
} from '../../../shared/algorithms/assembunny';
import { Part, Solver, Step } from '../../puzzle';

export { MAX_LENGTH, REGISTERS } from '../../../shared/algorithms/assembunny';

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

/** One instruction per line: `cpy 7 a`, `cpy a b`, `inc a`, `dec b`, `jnz b -2`. */
export const parse = (input: string) => parseProgram(input.split('\n'));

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
      pc += execute(i, regs);
      executed++;
      yield step(i.op, at);
    }
    yield step('done');
    return regs.a;
  };
}
