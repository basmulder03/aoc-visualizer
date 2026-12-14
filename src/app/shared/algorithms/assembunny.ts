/** The assembunny computer of 2016 days 12, 23 and 25: its programs and how one instruction runs. */
export const REGISTERS = ['a', 'b', 'c', 'd'] as const;
export type Register = (typeof REGISTERS)[number];
export type Value = Register | number;
export type Registers = Record<Register, number>;
/**
 * `inc`, `dec` and `cpy` write to a register. A toggled instruction may name a number there instead,
 * which makes it invalid: it does nothing.
 */
export type Instruction =
  | { op: 'inc' | 'dec' | 'tgl' | 'out'; arg: Value }
  | { op: 'cpy' | 'jnz'; from: Value; to: Value };

/** A program that needs this many steps without halting is taken to loop forever. */
export const MAX_STEPS = 1_000_000;
export const MAX_LENGTH = 1000;

const show = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

export const exact = (value: number) => {
  if (!Number.isSafeInteger(value)) throw new Error('A number went beyond 2^53 - 1');
  return value;
};

/**
 * One instruction per line: `cpy 5 a`, `cpy a b`, `inc a`, `dec b`, `jnz b -2`. A computer that
 * `toggles` also knows `tgl c`, and takes the offset of `jnz` from a register too. One that `emits` also
 * knows `out b`.
 */
export function parseProgram(lines: readonly string[], toggles = false, emits = false): Instruction[] {
  const program = lines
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
          return { op, arg: reg(args[0]) };
        case 'cpy':
          arity(2);
          return { op, from: value(args[0]), to: reg(args[1]) };
        case 'jnz':
          arity(2);
          return { op, from: value(args[0]), to: toggles ? value(args[1]) : number(args[1]) };
        case 'tgl':
          if (toggles) {
            arity(1);
            return { op, arg: value(args[0]) };
          }
          break;
        case 'out':
          if (emits) {
            arity(1);
            return { op, arg: value(args[0]) };
          }
      }
      throw new Error(`Unknown instruction "${show(op)}"`);
    });
  if (!program.length) throw new Error('The program is empty');
  if (program.length > MAX_LENGTH) throw new Error(`The program has ${program.length} instructions, at most ${MAX_LENGTH} are allowed`);
  return program;
}

export const text = (i: Instruction) => ('arg' in i ? `${i.op} ${i.arg}` : `${i.op} ${i.from} ${i.to}`);

export const read = (value: Value, regs: Registers) => (typeof value === 'number' ? value : regs[value]);

/** False for an instruction that would write to a number. */
export const valid = (i: Instruction) =>
  i.op === 'cpy' ? typeof i.to !== 'number' : i.op === 'inc' || i.op === 'dec' ? typeof i.arg !== 'number' : true;

/**
 * Runs one instruction on the registers and returns how far the program counter moves. An invalid one is
 * skipped. `tgl` changes the program and `out` sends a value, neither changes the registers, so both are
 * left to the caller.
 */
export function execute(i: Instruction, regs: Registers): number {
  if (i.op === 'jnz') return read(i.from, regs) !== 0 ? read(i.to, regs) : 1;
  if (i.op === 'cpy') {
    if (typeof i.to !== 'number') regs[i.to] = read(i.from, regs);
  } else if ((i.op === 'inc' || i.op === 'dec') && typeof i.arg !== 'number') {
    regs[i.arg] = exact(regs[i.arg] + (i.op === 'inc' ? 1 : -1));
  }
  return 1;
}

/**
 * The registers of an add loop starting at `at`: `inc x`, `dec y` (in either order) and `jnz y -2`, with
 * x and y different. Run from its first line with y > 0 it does exactly x += y, y = 0.
 */
export function addLoop(program: readonly Instruction[], at: number) {
  const [first, second, jump] = program.slice(at, at + 3);
  if (jump?.op !== 'jnz' || jump.to !== -2) return undefined;
  const [inc, dec] = first.op === 'inc' ? [first, second] : [second, first];
  if (inc.op !== 'inc' || dec.op !== 'dec' || inc.arg === dec.arg || jump.from !== dec.arg) return undefined;
  if (typeof inc.arg === 'number' || typeof dec.arg === 'number') return undefined;
  return { to: inc.arg, from: dec.arg };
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
