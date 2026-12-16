import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, InputGenerator } from '../../puzzle';
import { Gate, output } from './solver';

const fields: readonly Field[] = [
  { name: 'signal', label: 'Signal on a', min: 0, max: 0xffff, default: 12_345 },
  { name: 'gates', label: 'Gates', min: 2, max: 1000, default: 300 },
];

type Random = (bound: number) => number;
type Op = Gate['op'];
type Inverse = (signal: number) => number;

const useful = (signal: number) => signal !== 0 && signal !== 0xffff;

/** `count` wire names other than a and b, short ones first. */
function names(count: number, random: Random): string[] {
  const letters = [...'abcdefghijklmnopqrstuvwxyz'];
  const pairs = letters.flatMap((x) => letters.map((y) => x + y));
  const shuffled = (all: string[]) => shuffle(all, random);
  const short = shuffled([...letters.slice(2), ...pairs]);
  return [...short, ...shuffled(pairs.map((pair) => `a${pair}`))].slice(0, count);
}

function shuffle<T>(all: T[], random: Random): T[] {
  for (let i = all.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

/**
 * A circuit whose wire a gets `signal`. It is a chain from wire b to a of steps that can all be
 * undone (NOT, rotation, XOR), so the constant on b is found by undoing them: once for part 1, and
 * twice for part 2, which feeds the first signal of a back into b. The XOR keys come from a second
 * circuit of random gates that does not read b, so it is the same in both runs.
 */
function build(signal: number, size: number, twice: boolean, random: Random): string {
  const fresh = names(size, random);
  const lines: string[] = [];
  const signals = new Map<string, number>();

  function add(op: Op, inputs: (string | number)[], wire = fresh.pop()!): string {
    const [x, y] = inputs;
    lines.push(`${op === 'SET' ? x : op === 'NOT' ? `NOT ${x}` : `${x} ${op} ${y}`} -> ${wire}`);
    const values = inputs.map((v) => (typeof v === 'number' ? v : signals.get(v)!));
    signals.set(wire, output(op, values));
    return wire;
  }

  /** AND or OR, whichever keeps the signal from getting stuck at all zeros or ones. */
  function join(x: string, y: string): string {
    const ops: Op[] = random(2) ? ['AND', 'OR'] : ['OR', 'AND'];
    const values = [signals.get(x)!, signals.get(y)!];
    return add(ops.find((op) => useful(output(op, values))) ?? ops[0], [x, y]);
  }

  // Random gates. Every wire is read in the end, except the last, which is the first XOR key.
  const side = size > 8 ? size - 1 - Math.max(4, Math.round(size * 0.3)) : 0;
  const open: string[] = [];
  const take = () => open.splice(random(open.length), 1)[0];
  for (let left = side; left > 0; left--) {
    const roll = random(100);
    if (left < open.length || (open.length > 1 && roll < 35)) {
      open.push(join(take(), take()));
    } else if (!open.length || (left > open.length && roll < 47)) {
      open.push(add('SET', [1 + random(0xfffe)]));
    } else {
      const x = take();
      const others = [...signals.keys()].filter((wire) => wire !== x);
      if (roll < 65 && others.length) {
        open.push(join(x, others[random(others.length)]));
        continue;
      }
      let op: Op = 'NOT';
      let by = 0;
      for (let tries = 0; tries < 4; tries++) {
        op = (['NOT', 'LSHIFT', 'RSHIFT'] as const)[random(3)];
        by = 1 + random(5);
        if (useful(output(op, [signals.get(x)!, by]))) break;
      }
      open.push(add(op, op === 'NOT' ? [x] : [x, by]));
    }
  }
  const keys = [...signals.keys()];

  // The chain, with exactly the lines that are still free after the constant on b.
  const undo: Inverse[] = [];
  let wire = 'b';
  signals.set(wire, 0); // Its constant is only known once the chain is.
  let left = size - 1 - side;
  let key = open[0];
  while (left > 0) {
    const roll = random(10);
    if (left >= 4 && (key || roll < 3)) {
      const other = key || (keys.length ? keys[random(keys.length)] : 1 + random(0xfffe));
      const value = typeof other === 'number' ? other : signals.get(other)!;
      const either = add('OR', [wire, other]);
      const both = add('NOT', [add('AND', [wire, other])]);
      wire = add('AND', [either, both]);
      undo.push((s) => s ^ value);
      key = '';
      left -= 4;
    } else if (left >= 3 && roll < 6) {
      const by = 1 + random(15);
      wire = add('OR', [add('LSHIFT', [wire, by]), add('RSHIFT', [wire, 16 - by])]);
      undo.push((s) => ((s >> by) | (s << (16 - by))) & 0xffff);
      left -= 3;
    } else if (roll < 8) {
      wire = add('NOT', [wire]);
      undo.push((s) => s ^ 0xffff);
      left -= 1;
    } else {
      wire = add('AND', [wire, 0xffff]);
      left -= 1;
    }
  }
  // The chain's last wire is the one asked for.
  lines.push(lines.pop()!.replace(/\w+$/, 'a'));

  const back: Inverse = (s) => undo.reduceRight((value, step) => step(value), s);
  lines.push(`${twice ? back(back(signal)) : back(signal)} -> b`);
  return shuffle(lines, random).join('\n');
}

export const generator: InputGenerator = {
  fields: () => fields,
  generate(part, values, seed) {
    const { signal, gates } = values;
    if (Number.isInteger(signal) && (signal < 0 || signal > 0xffff)) {
      return { error: 'Not possible: a wire holds 0 to 65535.', kind: 'impossible' };
    }
    for (const { name, label, min, max } of fields) {
      const value = values[name];
      if (!Number.isInteger(value) || value < min || value > max) {
        const error = `${label} must be a whole number from ${min} to ${max}.`;
        return { error, kind: 'unsupported' };
      }
    }
    return { input: build(signal, gates, part === 2, seededRandom(seed)) };
  },
};
