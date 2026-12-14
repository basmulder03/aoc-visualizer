import {
  Instruction, Registers, addLoop, exact, execute, multiplyLoop, parseProgram, read, text,
} from '../../../shared/algorithms/assembunny';
import { Answer, Part, Solver, Step } from '../../puzzle';

/** The most steps one starting value may take before we give up on judging it. */
export const MAX_STEPS = 100_000;
/** The starting values tried, and the most steps over all of them. */
export const MAX_START = 100_000;
export const MAX_TOTAL_STEPS = 2_000_000;
export const NO_PART_2 = 'no part 2';

export interface SignalView {
  part: 1;
  /** The starting value of a being tried. */
  start: number;
  /** The program, as text. The same array in every step. */
  listing: readonly string[];
  /** The instruction just run (the first of a loop), absent before the first one. */
  at?: number;
  /** The instruction that runs next. */
  pc: number;
  regs: Registers;
  /** Right values sent so far: 0, 1, 0, 1, and so on. */
  sent: number;
  /** A value that broke the pattern. */
  wrong?: number;
  /** Set on the step that finds the answer: how many values ago the machine was in this same state. */
  period?: number;
  /** Set when a whole loop was just done at once. */
  added?: { to: string; from: string; count: number };
  multiplied?: { to: string; times: number; count: number };
  divided?: { to: string; value: number; by: number };
}

/** Part 2 has nothing to solve. */
export type ClockView = SignalView | { part: 2 };

export const parse = (input: string) => parseProgram(input.split('\n'), false, true);

/**
 * A division loop starting at `at`, with b, c and q different registers:
 * `cpy v c`, `jnz b 2`, `jnz 1 6`, `dec b`, `dec c`, `jnz c -4`, `inc q`, `jnz 1 -7`.
 * Run from its first line with v > 0 and b >= 0 it does exactly q += b div v, c = v - b mod v, b = 0.
 */
export function divideLoop(program: readonly Instruction[], at: number) {
  const [copy, test, leave, down, count, again, up, back] = program.slice(at, at + 8);
  if (copy?.op !== 'cpy' || test?.op !== 'jnz' || leave?.op !== 'jnz' || down?.op !== 'dec') return undefined;
  if (count?.op !== 'dec' || again?.op !== 'jnz' || up?.op !== 'inc' || back?.op !== 'jnz') return undefined;
  const [b, c, q] = [down.arg, count.arg, up.arg];
  if (typeof b === 'number' || typeof c === 'number' || typeof q === 'number') return undefined;
  if (b === c || b === q || c === q || [b, c, q].includes(copy.from as typeof b)) return undefined;
  const always = (from: unknown) => typeof from === 'number' && from !== 0;
  if (copy.to !== c || test.from !== b || test.to !== 2 || !always(leave.from) || leave.to !== 6) return undefined;
  if (again.from !== c || again.to !== -4 || !always(back.from) || back.to !== -7) return undefined;
  return { by: copy.from, from: b, counter: c, to: q };
}

/**
 * Tries a = 1, 2, 3, ... until the program sends 0, 1, 0, 1, ... for ever. A starting value fails at its
 * first wrong value, or by halting. It succeeds when, at an `out`, the registers and the program counter
 * are as they were at an earlier `out`: the machine is deterministic, so it repeats from there for ever,
 * and the values repeated were all right. The value sent is the same both times, so the repeated part has
 * an even length and the alternation carries on across it.
 */
function* search(input: string): Generator<Step<ClockView>, Answer, void> {
  const program = parse(input);
  if (!program.some((i) => i.op === 'out')) throw new Error('The program has no "out", so it never sends a signal');
  const listing = program.map(text);
  let total = 0;

  for (let start = 1; start <= MAX_START; start++) {
    const regs = { a: start, b: 0, c: 0, d: 0 };
    let pc = 0;
    let sent = 0;
    let steps = 0;
    let failed = false;
    /** At which value each state at an `out` was first seen. */
    const seen = new Map<string, number>();
    type Done = Partial<Pick<SignalView, 'wrong' | 'period' | 'added' | 'multiplied' | 'divided'>>;
    const step = (line: string, at?: number, done?: Done): Step<ClockView> => ({
      line,
      vars: { start, ...regs, pc },
      view: { part: 1, start, listing, at, pc, regs: { ...regs }, sent, ...done },
    });

    yield step('try');
    while (!failed && pc >= 0 && pc < program.length) {
      if (total++ === MAX_TOTAL_STEPS) {
        throw new Error(`Gave up after ${MAX_TOTAL_STEPS} steps: no start below ${start} works`);
      }
      if (steps++ === MAX_STEPS) {
        const sending = sent ? 'still sending a right signal with no repeated state' : 'without sending anything';
        throw new Error(`With a = ${start} the program ran ${MAX_STEPS} steps, ${sending}`);
      }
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
          yield step('multiply', at, { multiplied: { to, count, times } });
          continue;
        }
      }

      const divide = divideLoop(program, at);
      if (divide) {
        const { from, counter, to } = divide;
        const by = read(divide.by, regs);
        const value = regs[from];
        if (by > 0 && value >= 0) {
          regs[to] = exact(regs[to] + Math.floor(value / by));
          regs[counter] = by - (value % by);
          regs[from] = 0;
          pc += 8;
          yield step('divide', at, { divided: { to, value, by } });
          continue;
        }
      }

      const loop = addLoop(program, at);
      if (loop && regs[loop.from] > 0) {
        const count = regs[loop.from];
        regs[loop.to] = exact(regs[loop.to] + count);
        regs[loop.from] = 0;
        pc += 3;
        yield step('add', at, { added: { ...loop, count } });
        continue;
      }

      const i = program[at];
      pc += execute(i, regs);
      if (i.op !== 'out') {
        yield step(i.op, at);
        continue;
      }
      const value = read(i.arg, regs);
      if (value !== sent % 2) {
        failed = true;
        yield step('wrong', at, { wrong: value });
        continue;
      }
      const state = `${at} ${regs.a} ${regs.b} ${regs.c} ${regs.d}`;
      const before = seen.get(state);
      if (before !== undefined) {
        const period = sent++ - before;
        yield step('repeat', at, { period });
        return start;
      }
      seen.set(state, sent);
      sent++;
      yield step('out', at);
    }
    if (!failed) yield step('halt');
  }
  throw new Error(`Gave up: no start from 1 to ${MAX_START} works`);
}

function* ending(): Generator<Step<ClockView>, Answer, void> {
  yield { line: 'end', vars: {}, view: { part: 2 } };
  return NO_PART_2;
}

export function clockSignal(part: Part): Solver<ClockView> {
  return part === 1 ? search : ending;
}
