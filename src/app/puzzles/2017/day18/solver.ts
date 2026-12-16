import { Part, Solver, Step } from '../../puzzle';

/** Limits: pasted programs are far shorter than a real one's run, and the cap stops a program that never ends. */
export const MAX_LINES = 1000;
export const MAX_RUN = 20_000_000;
/** Instructions shown one at a time, after which they go in batches. */
const SHOWN = 40;
const BATCH = 100;
/** A step covers at least this many instructions, and at least 1/200 of all so far, so the steps stay few on a long run. */
const batch = (ran: number) => Math.max(BATCH, ran / 200);
/** Context switches shown even if few instructions ran in between. */
const SWITCHES = 20;
/** The instructions and registers shown at once, per program. */
export const SHOWN_LINES = { 1: 5, 2: 3 } as const;
export const SHOWN_REGISTERS = { 1: 6, 2: 4 } as const;

type Op = 'snd' | 'set' | 'add' | 'mul' | 'mod' | 'rcv' | 'jgz';
const OPERANDS: Record<Op, number> = { snd: 1, set: 2, add: 2, mul: 2, mod: 2, rcv: 1, jgz: 2 };
/** The pseudocode line each instruction belongs to. */
const LINE: Record<Op, string> = { snd: 'snd', set: 'calc', add: 'calc', mul: 'calc', mod: 'calc', rcv: 'rcv', jgz: 'jgz' };

/** A register (its place in `a`..`z`), or if `reg` is -1 the number `n`. */
interface Operand {
  reg: number;
  n: number;
}

export interface Instruction {
  op: Op;
  x: Operand;
  y: Operand;
  text: string;
  /** Where in the input the line starts, and its line number. */
  start: number;
  line: number;
}

export interface MachineView {
  pc: number;
  lines: readonly string[];
  /** Which of `lines` is at `pc`, -1 if the program has ended. */
  current: number;
  regs: readonly { name: string; value: number }[];
  /** Values waiting in the queue, and values sent. */
  queue: number;
  sent: number;
  state: 'running' | 'waiting' | 'done';
}

export interface DuetView {
  part: Part;
  head: string;
  note: string;
  /** Part 1: the last sound played, null before the first. */
  last: number | null;
  machines: readonly MachineView[];
  /** Where in the input the line of the instruction just run or waited at starts, -1 if none. */
  index: number;
}

const operand = (word: string): Operand | undefined =>
  /^-?\d+$/.test(word) && Number.isSafeInteger(Number(word))
    ? { reg: -1, n: Number(word) }
    : /^[a-z]$/.test(word)
      ? { reg: word.charCodeAt(0) - 97, n: 0 }
      : undefined;

/** The program, and the names of the registers it uses (all of them that are named, plus p in part 2). */
export function parse(input: string, part: Part = 1): { program: Instruction[]; names: string[] } {
  const program: Instruction[] = [];
  const used = new Set<number>(part === 2 ? [15] : []);
  for (const { 0: text, index } of input.matchAll(/.+/g)) {
    if (!text.trim()) continue;
    const line = input.slice(0, index).split('\n').length;
    const [op, ...words] = text.trim().split(/\s+/);
    const fail = (why: string): never => {
      throw new Error(`Line ${line}: ${why}: ${text.trim().slice(0, 40)}`);
    };
    if (!Object.hasOwn(OPERANDS, op)) fail('unknown instruction');
    if (words.length !== OPERANDS[op as Op]) fail(`${op} takes ${OPERANDS[op as Op]} operand(s)`);
    const [x, y] = words.map((w) => operand(w) ?? fail(`"${w}" is not a register a-z or a whole number`));
    if (!['snd', 'jgz'].includes(op) && (x.reg < 0 && (op !== 'rcv' || part === 2)))
      fail(`${op} needs a register first`);
    for (const o of [x, y]) if (o && o.reg >= 0) used.add(o.reg);
    program.push({ op: op as Op, x, y: y ?? { reg: -1, n: 0 }, text: words.length ? `${op} ${words.join(' ')}` : op, start: index, line });
    if (program.length > MAX_LINES) throw new Error(`The program is too long: at most ${MAX_LINES} instructions`);
  }
  if (!program.length) throw new Error('The input must be a program, one instruction per line');
  return { program, names: [...used].sort((a, b) => a - b).map((r) => String.fromCharCode(97 + r)) };
}

interface Machine {
  regs: number[];
  pc: number;
  queue: number[];
  head: number;
  sent: number;
  focus: number;
  last: number | null;
  state: MachineView['state'];
}

const start = (id: number): Machine => {
  const regs = Array<number>(26).fill(0);
  regs[15] = id;
  return { regs, pc: 0, queue: [], head: 0, sent: 0, focus: -1, last: null, state: 'running' };
};

const get = (m: Machine, o: Operand) => (o.reg < 0 ? o.n : m.regs[o.reg]);
const exact = (v: number, ins: Instruction) => {
  if (!Number.isSafeInteger(v)) throw new Error(`Line ${ins.line}: a value leaves the range of exact integers`);
  return v;
};

/** Runs one instruction. `block` is a part 2 `rcv` with nothing queued, `recover` a part 1 `rcv` of a non-zero value. */
function execute(part: Part, m: Machine, ins: Instruction, peer?: Machine): 'ok' | 'block' | 'recover' {
  const { x, y } = ins;
  switch (ins.op) {
    case 'snd':
      if (part === 1) m.last = get(m, x);
      else {
        peer!.queue.push(get(m, x));
        m.sent++;
      }
      break;
    case 'rcv':
      if (part === 1) {
        if (get(m, x) === 0) break;
        if (m.last === null) throw new Error(`Line ${ins.line}: rcv before any sound was played`);
        return 'recover';
      }
      if (m.head === m.queue.length) return 'block';
      m.regs[x.reg] = m.queue[m.head++];
      m.focus = x.reg;
      if (m.head > 4096) m.queue.splice(0, m.head), (m.head = 0);
      break;
    case 'jgz':
      if (get(m, x) > 0) {
        m.pc += get(m, y);
        return 'ok';
      }
      break;
    default: {
      const a = m.regs[x.reg];
      const b = get(m, y);
      if (ins.op === 'mod' && (a < 0 || b <= 0))
        throw new Error(`Line ${ins.line}: mod needs a dividend of 0 or more and a divisor above 0, not ${a} and ${b}`);
      m.regs[x.reg] = exact(
        { set: b, add: a + b, mul: a * b, mod: a % b }[ins.op as 'set' | 'add' | 'mul' | 'mod'],
        ins,
      );
      m.focus = x.reg;
    }
  }
  m.pc++;
  return 'ok';
}

/** The first position of a window of `size` around `at`. */
const from = (at: number, size: number, length: number) => Math.max(0, Math.min(at - (size >> 1), length - size));

/** Two small programs that send each other numbers: part 1 plays sounds in one, part 2 runs two together. */
export function duet(part: Part): Solver<DuetView> {
  return function* (input) {
    const { program, names } = parse(input, part);
    const machines = part === 1 ? [start(0)] : [start(0), start(1)];
    const lines = SHOWN_LINES[part];
    const regCount = SHOWN_REGISTERS[part];

    const snap = (m: Machine): MachineView => {
      const first = from(Math.min(Math.max(m.pc, 0), program.length - 1), lines, program.length);
      const top = from(Math.max(0, names.indexOf(String.fromCharCode(97 + m.focus))), regCount, names.length);
      return {
        pc: m.pc + 1,
        lines: program.slice(first, first + lines).map((i) => i.text),
        current: m.pc >= first && m.pc < first + lines ? m.pc - first : -1,
        regs: names.slice(top, top + regCount).map((name) => ({ name, value: m.regs[name.charCodeAt(0) - 97] })),
        queue: m.queue.length - m.head,
        sent: m.sent,
        state: m.state,
      };
    };
    const step = (line: string, head: string, note: string, active = 0, index = -1): Step<DuetView> => {
      const m = machines[active];
      const vars: Step['vars'] =
        part === 1
          ? { pc: m.pc + 1, last: m.last ?? 'none' }
          : { pc0: machines[0].pc + 1, pc1: machines[1].pc + 1, queue0: machines[0].queue.length - machines[0].head, sent1: machines[1].sent };
      return {
        line,
        vars,
        view: {
          part,
          head,
          note,
          last: m.last,
          machines: machines.map(snap),
          index,
        },
      };
    };
    const inside = (m: Machine) => m.pc >= 0 && m.pc < program.length;
    let ran = 0;
    let since = 0;
    const count = () => {
      if (++ran > MAX_RUN) throw new Error(`The program runs too long: over ${MAX_RUN} instructions`);
    };

    yield step('start', `${program.length} instructions`, ' ');
    if (part === 1) {
      const m = machines[0];
      while (inside(m)) {
        const ins = program[m.pc];
        count();
        if (execute(1, m, ins) === 'recover') {
          m.state = 'done';
          yield step('rcv', 'recovered', `${ins.text}: recovered`, 0, ins.start);
          return m.last;
        }
        if (ran <= SHOWN || ++since >= batch(ran)) {
          since = 0;
          yield step(ran <= SHOWN ? LINE[ins.op] : 'fetch', `${ran} instructions run`, ins.text, 0, ins.start);
        }
      }
      m.state = 'done';
      yield step('end', 'the program ended', 'nothing recovered');
      return null;
    }

    let switches = 0;
    let progress = true;
    while (progress) {
      progress = false;
      for (const id of [0, 1]) {
        const m = machines[id];
        if (m.state === 'done') continue;
        m.state = 'running';
        let here = 0;
        let note = ' ';
        let used = -1;
        while (inside(m)) {
          const ins = program[m.pc];
          used = ins.start;
          if (execute(2, m, ins, machines[1 - id]) === 'block') {
            m.state = 'waiting';
            note = `${ins.text}: queue empty`;
            break;
          }
          count();
          here++;
          if (ran <= SHOWN || ++since >= batch(ran)) {
            since = 0;
            yield step(ran <= SHOWN ? LINE[ins.op] : 'switch', `program ${id}: ${ran} run`, ins.text, id, used);
          }
        }
        if (!inside(m)) {
          m.state = 'done';
          note = 'ran off the program';
        }
        if (here) progress = true;
        if (since && (switches++ < SWITCHES || since >= batch(ran))) {
          since = 0;
          yield step('switch', `program ${id} ${m.state === 'done' ? 'ended' : 'waits'}`, note, id, used);
        }
      }
    }
    yield step('done', 'neither can go on', `program 1 sent ${machines[1].sent}`, 1);
    return machines[1].sent;
  };
}
