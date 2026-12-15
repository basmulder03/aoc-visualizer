import { Answer, Part } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { NO_PART_2, checksum } from './solver';

function run(input: string, part: Part = 1) {
  const gen = checksum(part)(input);
  const steps = [];
  let next = gen.next();
  for (; !next.done; next = gen.next()) steps.push(next.value);
  return { steps, answer: next.value as Answer };
}
const answer = (input: string) => run(input).answer;

interface Spec {
  begin: string;
  steps: number;
  /** Per state, per value: write, move (L or R), next state. */
  states: Record<string, [[number, string, string], [number, string, string]]>;
}

const text = ({ begin, steps, states }: Spec) =>
  [
    `Begin in state ${begin}.`,
    `Perform a diagnostic checksum after ${steps} steps.`,
    ...Object.entries(states).flatMap(([name, rules]) => [
      '',
      `In state ${name}:`,
      ...rules.flatMap(([write, move, next], v) => [
        `  If the current value is ${v}:`,
        `    - Write the value ${write}.`,
        `    - Move one slot to the ${move === 'L' ? 'left' : 'right'}.`,
        `    - Continue with state ${next}.`,
      ]),
    ]),
  ].join('\n');

/** Independent and simple: a Map from position to value, straight from the rules. */
function reference({ begin, steps, states }: Spec) {
  const tape = new Map<number, number>();
  let state = begin;
  let pos = 0;
  for (let i = 0; i < steps; i++) {
    const [write, move, next] = states[state][tape.get(pos) ?? 0];
    tape.set(pos, write);
    pos += move === 'L' ? -1 : 1;
    state = next;
  }
  return [...tape.values()].reduce((a, b) => a + b, 0);
}

/** A deterministic made-up machine with `count` states. */
function machine(count: number, steps: number, seed: number): Spec {
  let s = seed;
  const random = (n: number) => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return (s >>> 16) % n;
  };
  const names = Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));
  const rule = (): [number, string, string] => [random(2), random(2) ? 'L' : 'R', names[random(count)]];
  return { begin: names[0], steps, states: Object.fromEntries(names.map((n) => [n, [rule(), rule()]])) };
}

const tiny = (steps: number): Spec => ({
  begin: 'A',
  steps,
  states: {
    A: [[1, 'R', 'B'], [0, 'L', 'B']],
    B: [[1, 'L', 'A'], [1, 'R', 'A']],
  },
});

describe('2017 day 25', () => {
  it('works out tiny machines by hand', () => {
    // A: 0 -> write 1, right, B; 1 -> write 0, left, B. B: 0 -> write 1, left, A; 1 -> write 1, right, A.
    // Ones after each step: 1, 2, 1, 2.
    expect([0, 1, 2, 3, 4].map((n) => answer(text(tiny(n))))).toEqual([0, 1, 2, 1, 2]);
    // One state that writes a 1 and moves right for ever.
    const line: Spec = { begin: 'X', steps: 1000, states: { X: [[1, 'R', 'X'], [1, 'R', 'X']] } };
    expect(answer(text(line))).toBe(1000);
  });

  it('agrees with the Map reference on made-up machines and step counts', () => {
    for (const [count, seed] of [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [3, 7], [2, 8]] as const) {
      for (const steps of [0, 1, 5, 12, 13, 100, 3001, 40_000]) {
        const spec = machine(count, steps, seed);
        expect(answer(text(spec)), `${count} states, seed ${seed}, ${steps} steps`).toBe(reference(spec));
      }
    }
  });

  it('copes with CRLF, indentation and blank lines', () => {
    const plain = text(machine(3, 5000, 9));
    const messy = `\n\n${plain.replaceAll('\n', '\r\n\r\n')}\r\n`.replaceAll('  ', '\t ');
    expect(answer(messy)).toBe(answer(plain));
    expect(answer(example.replaceAll('\n', '\r\n'))).toBe(answer(example));
  });

  it('refuses a blueprint that is incomplete', () => {
    const good = text(tiny(4));
    for (const [input, message] of [
      ['', 'No "Begin in state"'],
      [good.replace('Begin in state A.', ''), 'No "Begin in state"'],
      [good.replace(/Perform.*\n/, ''), 'No "after N steps"'],
      ['Begin in state A.\nPerform a diagnostic checksum after 5 steps.', 'No "In state" blocks'],
      [good.replace('Begin in state A', 'Begin in state Z'), 'Unknown state Z in the begin line'],
      [good.replace('Continue with state A', 'Continue with state Q'), 'Unknown state Q in state B'],
      [good.replace('    - Write the value 0.\n', ''), 'State A has no complete rule for the value 1'],
      [good.replace(/In state B:[^]*$/, 'In state B:\n  If the current value is 0:\n    - Write the value 1.'), 'State B has no complete rule'],
      [`${good}\nIn state A:`, 'State A is described twice'],
    ] as const) {
      expect(() => run(input), message).toThrow(message);
    }
  });

  it('solves a real-size run of 12 million steps quickly', () => {
    for (const [count, seed] of [[3, 11], [6, 12]] as const) {
      const spec = machine(count, 12_000_000, seed);
      const t = Date.now();
      const { steps, answer: ones } = run(text(spec));
      expect(Date.now() - t).toBeLessThan(2000);
      expect(steps.length).toBeLessThan(500);
      expect(ones).toBeGreaterThan(0);
      // The Map reference is too slow for 12 million steps: compare a smaller run.
      const small = { ...spec, steps: 300_000 };
      expect(answer(text(small))).toBe(reference(small));
    }
  });

  it('uses pseudocode line names that exist', () => {
    const names = new Set(part1.map((l) => l.name));
    const { steps } = run(example);
    expect(steps[0].line).toBe('start');
    expect(steps.at(-1)!.line).toBe('done');
    for (const { line } of steps) expect(names).toContain(line);
    expect(part1.every((l) => l.text.length <= 34)).toBe(true);
    expect(part2.every((l) => l.text.length <= 34)).toBe(true);
  });

  it('has no part 2', () => {
    const { steps, answer: two } = run(example, 2);
    expect(steps.map((s) => s.line)).toEqual(['end']);
    expect(two).toBe(NO_PART_2);
    expect(new Set(part2.map((l) => l.name))).toContain('end');
  });
});
