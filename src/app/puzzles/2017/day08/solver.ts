import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input, well above a real one. They keep every value an exact number. */
export const MAX_LINES = 5000;
export const MAX_NUMBER = 1_000_000;
export const MAX_NAME = 16;
/** The instructions and the registers shown at once. */
export const SHOWN_LINES = 5;
export const SHOWN_REGISTERS = 9;

const holds = {
  '>': (a: number, b: number) => a > b,
  '<': (a: number, b: number) => a < b,
  '>=': (a: number, b: number) => a >= b,
  '<=': (a: number, b: number) => a <= b,
  '==': (a: number, b: number) => a === b,
  '!=': (a: number, b: number) => a !== b,
};

export interface Instruction {
  /** The register to change, as a position in `names`, and by how much. */
  target: number;
  change: number;
  /** The register the condition reads. */
  source: number;
  op: keyof typeof holds;
  value: number;
  text: string;
  /** Where in the input the line starts. */
  start: number;
}

export interface RegisterRow {
  /** `>` the one changed or looked at, `?` the one the condition reads. */
  mark: string;
  name: string;
  value: number;
}

export interface RegisterView {
  part: Part;
  head: string;
  /** The instructions around the current one, which `current` points at (-1 if none). */
  lines: readonly string[];
  current: number;
  note: string;
  /** The largest value: of all time (part 2), or of those looked at (part 1). */
  best?: number;
  rows: readonly RegisterRow[];
  /** Where in the input the current line starts, -1 if none. */
  index: number;
}

const FORMAT = new RegExp(
  `^\\s*([a-z]{1,${MAX_NAME}})\\s+(inc|dec)\\s+(-?\\d+)\\s+if\\s+` +
    `([a-z]{1,${MAX_NAME}})\\s+(>=|<=|==|!=|>|<)\\s+(-?\\d+)\\s*$`,
);

/** The instructions, and every register they name in order of first appearance. */
export function parse(input: string): {
  names: string[];
  program: Instruction[];
} {
  const ids = new Map<string, number>();
  const id = (name: string) => ids.get(name) ?? ids.set(name, ids.size).size - 1;
  const program: Instruction[] = [];
  for (const { 0: line, index } of input.matchAll(/.+/g)) {
    if (!line.trim()) continue;
    const found = FORMAT.exec(line);
    const amount = Number(found?.[3]);
    const value = Number(found?.[6]);
    if (!found || Math.abs(amount) > MAX_NUMBER || Math.abs(value) > MAX_NUMBER)
      throw new Error(
        `Not "name inc|dec N if name >|<|>=|<=|==|!= N", names of 1 to ${MAX_NAME} small letters, N up to ${MAX_NUMBER} either way: ${line.slice(0, 40)}`,
      );
    const [, target, way, , source, op] = found;
    program.push({
      target: id(target),
      change: way === 'inc' ? amount : -amount,
      source: id(source),
      op: op as Instruction['op'],
      value,
      text: line.trim().split(/\s+/).join(' '),
      start: index,
    });
    if (program.length > MAX_LINES)
      throw new Error(`The input is too long: at most ${MAX_LINES} lines`);
  }
  if (!program.length) throw new Error('The input must be one instruction per line');
  return { names: [...ids.keys()], program };
}

/** The first position of a window of `size` around `at`. */
const from = (at: number, size: number, length: number) =>
  Math.max(0, Math.min(at - (size >> 1), length - size));

/** The largest register at the end (part 1), or the largest value ever held (part 2). */
export function registers(part: Part): Solver<RegisterView> {
  return function* (input) {
    const { names, program } = parse(input);
    const values = names.map(() => 0);
    // All registers start at 0, so that is held before any instruction.
    let best: number | undefined = part === 2 ? 0 : undefined;

    const step = (
      line: string,
      head: string,
      at: number,
      focus: number,
      note = ' ',
    ): Step<RegisterView> => {
      const now = program[at];
      const first = from(at, SHOWN_LINES, program.length);
      const top = from(Math.max(0, focus), SHOWN_REGISTERS, names.length);
      const vars: Step['vars'] = {};
      if (now) vars['line'] = at + 1;
      if (focus >= 0) Object.assign(vars, { name: names[focus], value: values[focus] });
      if (best !== undefined) vars['best'] = best;
      const view: RegisterView = {
        part,
        head,
        lines: now ? program.slice(first, first + SHOWN_LINES).map((i) => i.text) : [],
        current: now ? at - first : -1,
        note,
        best,
        rows: names.slice(top, top + SHOWN_REGISTERS).map((name, k) => ({
          mark: top + k === focus ? '>' : top + k === now?.source ? '?' : ' ',
          name,
          value: values[top + k],
        })),
        index: now ? now.start : -1,
      };
      return { line, vars, view };
    };

    yield step('start', `${program.length} lines, ${names.length} registers`, -1, -1);
    /** The register that last raised `best`. */
    let peak = -1;
    for (let at = 0; at < program.length; at++) {
      const { target, change, source, op, value } = program[at];
      const head = `line ${at + 1} of ${program.length}`;
      const met = holds[op](values[source], value);
      yield step('check', head, at, target, `${values[source]} ${op} ${value}: ${met}`);
      if (!met) continue;
      const was = values[target];
      values[target] += change;
      yield step('apply', head, at, target, `${was} -> ${values[target]}`);
      if (best !== undefined && values[target] > best) {
        best = values[target];
        peak = target;
        yield step('record', head, at, target, 'a new highest');
      }
    }

    if (part === 2) {
      yield step('done', 'all lines run', -1, peak);
      return best!;
    }
    yield step('scan', 'all lines run', -1, -1);
    for (let r = 0; r < names.length; r++) {
      if (best === undefined || values[r] > best) {
        best = values[r];
        peak = r;
      }
      yield step('look', `looking: ${r + 1} of ${names.length}`, -1, r);
    }
    yield step('done', 'all lines run', -1, peak);
    return best!;
  };
}
