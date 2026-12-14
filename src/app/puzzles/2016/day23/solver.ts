import {
  Instruction, MAX_STEPS, Registers, addLoop, exact, execute, parseProgram, read, text, valid,
} from '../../../shared/algorithms/assembunny';
import { Part, Solver, Step } from '../../puzzle';

/** What register a starts with when the input does not say. Made up by us. */
export const STARTS = { 1: 6, 2: 9 } as const;
/** The name of the input line that gives each part its starting value. */
export const KEYS = { 1: 'part 1 a', 2: 'part 2 a' } as const;

export interface ToggleView {
  part: Part;
  /** The starting value of a, and whether the input gave it. */
  start: number;
  given: boolean;
  /** The program as the input gave it, and as it is now. A toggle makes a new `listing`. */
  original: readonly string[];
  listing: readonly string[];
  /** The instruction just run (the first of a loop), absent at the start. */
  at?: number;
  /** The instruction that runs next. */
  pc: number;
  regs: Registers;
  /** Instructions a plain interpreter would have run. */
  executed: number;
  /** Set when a whole loop was just done at once. */
  added?: { to: string; from: string; count: number };
  multiplied?: { to: string; times: number; count: number };
  /** The instruction a `tgl` just changed, and what it was. */
  toggled?: { index: number; was: string };
  skipped: boolean;
}

/**
 * The program, and optionally `part 1 a: <number>` and `part 2 a: <number>`, the starting values of
 * register a.
 */
export function parse(input: string, part: Part) {
  const starts: Partial<Record<string, number>> = {};
  const lines = input.split('\n').filter((line) => {
    const setting = /^\s*(part [12] a)\s*:(.*?)\s*$/.exec(line);
    if (!setting) return true;
    const [, key, value] = setting;
    if (starts[key] !== undefined) throw new Error(`"${key}:" is given again`);
    if (!/^\s*[+-]?\d+\s*$/.test(value)) throw new Error(`"${key}:" needs a whole number`);
    starts[key] = exact(Number(value));
    return false;
  });
  const given = starts[KEYS[part]];
  return { program: parseProgram(lines, true), start: given ?? STARTS[part], given: given !== undefined };
}

/** inc becomes dec, the other one-argument ones inc; jnz becomes cpy, and cpy jnz. */
export function toggle(i: Instruction): Instruction {
  if ('arg' in i) return { op: i.op === 'inc' ? 'dec' : 'inc', arg: i.arg };
  return { op: i.op === 'jnz' ? 'cpy' : 'jnz', from: i.from, to: i.to };
}

/**
 * A multiply loop starting at `at`: `cpy v c`, an add loop from c into a, `dec d` and `jnz d -5`, with
 * the registers all different. Run from its first line with v > 0 and d > 0 it does exactly a += v × d,
 * c = 0, d = 0.
 */
export function multiplyLoop(program: readonly Instruction[], at: number) {
  const [copy, , , , down, jump] = program.slice(at, at + 6);
  if (copy?.op !== 'cpy' || down?.op !== 'dec' || jump?.op !== 'jnz') return undefined;
  const inner = addLoop(program, at + 1);
  const outer = down.arg;
  if (!inner || typeof outer === 'number' || jump.from !== outer || jump.to !== -5) return undefined;
  if (copy.to !== inner.from || outer === inner.to || outer === inner.from) return undefined;
  if (copy.from === inner.to || copy.from === inner.from || copy.from === outer) return undefined;
  return { to: inner.to, value: copy.from, inner: inner.from, outer };
}

/**
 * Runs the program until the program counter leaves it, with register a starting as the part says and the
 * others at 0. A multiply loop or an add loop of the program as it is now is one step, any other
 * instruction is one step too. The answer is register a.
 */
export function toggling(part: Part): Solver<ToggleView> {
  return function* (input) {
    const { program, start, given } = parse(input, part);
    const original = program.map(text);
    let listing: readonly string[] = original;
    const regs = { a: start, b: 0, c: 0, d: 0 };
    let pc = 0;
    let executed = 0;
    let steps = 0;
    type Done = Partial<Pick<ToggleView, 'added' | 'multiplied' | 'toggled' | 'skipped'>>;
    const step = (line: string, at?: number, done?: Done): Step<ToggleView> => ({
      line,
      vars: { ...regs, pc },
      view: { part, start, given, original, listing, at, pc, regs: { ...regs }, executed, skipped: false, ...done },
    });

    yield step('start');
    while (pc >= 0 && pc < program.length) {
      if (steps++ === MAX_STEPS) throw new Error(`The program ran ${MAX_STEPS} steps without halting`);
      const at = pc;

      const multiply = multiplyLoop(program, at);
      if (multiply) {
        const { to, value, inner, outer } = multiply;
        const count = read(value, regs);
        const times = regs[outer];
        if (count > 0 && times > 0) {
          regs[to] = exact(regs[to] + exact(count * times));
          regs[inner] = 0;
          regs[outer] = 0;
          pc += 6;
          executed += times * (3 * count + 3);
          yield step('multiply', at, { multiplied: { to, count, times } });
          continue;
        }
      }

      const loop = addLoop(program, at);
      if (loop && regs[loop.from] > 0) {
        const count = regs[loop.from];
        regs[loop.to] = exact(regs[loop.to] + count);
        regs[loop.from] = 0;
        pc += 3;
        executed += 3 * count;
        yield step('add', at, { added: { ...loop, count } });
        continue;
      }

      const i = program[at];
      let toggled: ToggleView['toggled'];
      if (i.op === 'tgl') {
        const index = at + read(i.arg, regs);
        if (index >= 0 && index < program.length) {
          toggled = { index, was: listing[index] };
          program[index] = toggle(program[index]);
          listing = listing.with(index, text(program[index]));
        }
      }
      const skipped = !valid(i);
      pc += execute(i, regs);
      executed++;
      yield step(skipped ? 'skip' : i.op, at, { toggled, skipped });
    }
    yield step('done');
    return regs.a;
  };
}
