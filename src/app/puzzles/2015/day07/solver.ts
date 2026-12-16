import { Part, Solver, Step } from '../../puzzle';

/** Entries from the top of the stack that a step shows. */
export const SHOWN = 5;

type Op = 'SET' | 'NOT' | 'AND' | 'OR' | 'LSHIFT' | 'RSHIFT';

export interface Gate {
  op: Op;
  /** Wire names and constant signals. */
  inputs: (string | number)[];
  text: string;
}

export interface CircuitView {
  part: Part;
  /** Part 2 evaluates the circuit twice. */
  run: 1 | 2;
  solved: number;
  wires: number;
  /** The wire on top of the stack and its gate, with the signals known so far. */
  gate?: {
    wire: string;
    op: Op;
    text: string;
    inputs: { name: string | number; signal?: number }[];
    signal?: number;
    /** Its line of the input, counted from 0 without the blank ones. Absent once replaced. */
    row?: number;
  };
  depth: number;
  /** At most `SHOWN` wires, the top of the stack first. */
  stack: string[];
  /** Set once wire a has its final signal. */
  done?: boolean;
}

const LINE = /^(?:(NOT) (\w+)|(\w+)(?: (AND|OR|LSHIFT|RSHIFT) (\w+))?) -> ([a-z]+)$/;
const OPERAND = /^(?:[a-z]+|\d+)$/;

/** The gate driving each wire. Blank lines are skipped, anything else must be a gate. */
export function parse(input: string): Map<string, Gate> {
  const gates = new Map<string, Gate>();
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const match = LINE.exec(text);
    const [, not, negated, left, binary, right, wire] = match ?? [];
    const operands = not ? [negated] : binary ? [left, right] : [left];
    if (!match || !operands.every((o) => OPERAND.test(o))) {
      throw new Error(`Line ${i + 1} is not a gate: "${text.slice(0, 40)}"`);
    }
    if (gates.has(wire)) throw new Error(`Line ${i + 1} connects wire "${wire}" a second time`);
    gates.set(wire, {
      op: (not ?? binary ?? 'SET') as Op,
      inputs: operands.map((o) => (/^\d/.test(o) ? Number(o) & 0xffff : o)),
      text,
    });
  }
  return gates;
}

/** The output of a gate, kept to 16 bits. */
export function output(op: Op, [x, y]: number[]): number {
  switch (op) {
    case 'SET':
      return x;
    case 'NOT':
      return ~x & 0xffff;
    case 'AND':
      return x & y;
    case 'OR':
      return x | y;
    // JavaScript only uses the low 5 bits of a shift distance.
    case 'LSHIFT':
      return y < 16 ? (x << y) & 0xffff : 0;
    case 'RSHIFT':
      return y < 16 ? x >> y : 0;
  }
}

export function circuit(part: Part): Solver<CircuitView> {
  return function* (input) {
    const gates = parse(input);
    if (!gates.has('a')) throw new Error('No gate drives wire "a", the one asked for');
    const signals = new Map<string, number>();
    // Every line that is not blank is one gate, so they are in the order of the map.
    const rows = new Map([...gates.keys()].map((wire, row) => [wire, row]));
    // A stack of our own: a long chain of wires would overflow recursion.
    const stack: string[] = [];
    const waiting = new Set<string>();
    let run: 1 | 2 = 1;

    const at = (line: string, wire?: string): Step<CircuitView> => {
      const gate = wire === undefined ? undefined : gates.get(wire)!;
      const vars: Step['vars'] = part === 2 ? { run } : {};
      if (wire !== undefined) vars['w'] = wire;
      vars['stack depth'] = stack.length;
      const a = signals.get('a');
      vars['signal[a]'] = a ?? '?';
      return {
        line,
        vars,
        view: {
          part,
          run,
          solved: signals.size,
          wires: gates.size,
          gate: gate && {
            wire: wire!,
            op: gate.op,
            text: gate.text,
            inputs: gate.inputs.map((name) => ({
              name,
              signal: typeof name === 'number' ? name : signals.get(name),
            })),
            signal: signals.get(wire!),
            row: rows.get(wire!),
          },
          depth: stack.length,
          stack: stack.slice(-SHOWN).reverse(),
        },
      };
    };

    function* evaluate() {
      signals.clear();
      stack.push('a');
      waiting.add('a');
      yield at('start');
      while (stack.length) {
        const wire = stack.at(-1)!;
        const { op, inputs } = gates.get(wire)!;
        yield at('visit', wire);
        const missing = inputs.find((x) => typeof x === 'string' && !signals.has(x)) as
          | string
          | undefined;
        if (missing !== undefined) {
          if (!gates.has(missing)) {
            throw new Error(`Wire "${wire}" reads wire "${missing}", which no gate drives`);
          }
          if (waiting.has(missing)) {
            const loop = [...stack.slice(stack.indexOf(missing)), missing];
            const shown = loop.length > 8 ? [...loop.slice(0, 4), '…', ...loop.slice(-3)] : loop;
            throw new Error(`The wires form a loop: ${shown.join(' needs ')}`);
          }
          stack.push(missing);
          waiting.add(missing);
          yield at('need', wire);
        } else {
          const values = inputs.map((x) => (typeof x === 'number' ? x : signals.get(x)!));
          signals.set(wire, output(op, values));
          stack.pop();
          waiting.delete(wire);
          yield at('compute', wire);
        }
      }
    }

    yield* evaluate();
    if (part === 2) {
      const a = signals.get('a')!;
      gates.set('b', { op: 'SET', inputs: [a], text: `${a} -> b` });
      rows.delete('b');
      const override = at('override', 'b');
      // The new gate has not run yet: b still holds its signal from run 1.
      override.view.gate!.signal = undefined;
      yield override;
      run = 2;
      yield* evaluate();
    }
    const done = at('done', 'a');
    done.view.done = true;
    yield done;
    return signals.get('a')!;
  };
}
