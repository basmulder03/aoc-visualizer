import { Part } from '../../puzzle';
import { example } from './example';
import { circuit } from './solver';

function run(part: Part, input: string) {
  const solver = circuit(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 7', () => {
  it('solves both parts of the example', () => {
    expect(run(1, example).answer).toBe(9727);
    expect(run(2, example).answer).toBe(24575);
  });

  it.each([
    ['123 -> a', 123],
    ['b -> a\n7 -> b', 7],
    ['NOT b -> a\n0 -> b', 65535],
    ['NOT b -> a\n65535 -> b', 0],
    ['b LSHIFT 1 -> a\n65535 -> b', 65534],
    ['c RSHIFT 1 -> a\nb LSHIFT 1 -> c\n32768 -> b', 0],
    ['b LSHIFT 15 -> a\n3 -> b', 32768],
    ['b LSHIFT 32 -> a\n3 -> b', 0],
    ['b RSHIFT 32 -> a\n3 -> b', 0],
    ['1 AND b -> a\n3 -> b', 1],
    ['b OR c -> a\n12 -> b\n10 -> c', 14],
    ['b AND b -> a\n5 -> b', 5],
    ['  NOT   b -> a \r\n\r\n1 -> b\r\n', 65534],
  ])('finds the signal on a in %j', (input, signal) => {
    expect(run(1, input).answer).toBe(signal);
  });

  it('feeds the first signal of a into b for part 2', () => {
    expect(run(2, 'b LSHIFT 1 -> a\n5 -> b').answer).toBe(20);
    // Whatever drove b before is replaced.
    expect(run(2, 'NOT b -> a\nc -> b\n1 -> c').answer).toBe(1);
  });

  it('does not show the old signal of b beside its new gate', () => {
    const { steps } = run(2, 'NOT b -> a\n1 -> b');
    const { view } = steps.find(({ line }) => line === 'override')!;
    expect(view.gate).toMatchObject({ text: '65534 -> b', signal: undefined });
    expect(view.solved).toBe(2);
  });

  it('handles a chain far deeper than recursion could', () => {
    // Wires za, zb, …, named by number in letters.
    const name = (i: number) => `z${[...String(i)].map((d) => 'abcdefghij'[+d]).join('')}`;
    const length = 50_000;
    const chain = Array.from({ length }, (_, i) => `${name(i + 1)} -> ${name(i)}`);
    const input = [`${name(0)} -> a`, ...chain, `42 -> ${name(length)}`].join('\n');
    expect(run(1, input).answer).toBe(42);
  });

  it.each([
    ['', 'No gate drives wire "a"'],
    ['1 -> b', 'No gate drives wire "a"'],
    ['b -> a', 'Wire "a" reads wire "b", which no gate drives'],
    ['a -> a', 'The wires form a loop: a needs a'],
    ['b -> a\nc AND 1 -> b\nNOT b -> c', 'The wires form a loop: b needs c needs b'],
    ['1 -> a\nhello', 'Line 2 is not a gate: "hello"'],
    ['b XOR c -> a', 'Line 1 is not a gate'],
    ['1x -> a', 'Line 1 is not a gate'],
    ['1 -> a\n2 -> a', 'Line 2 connects wire "a" a second time'],
  ])('explains what is wrong with %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('only evaluates the wires that a depends on', () => {
    const { steps, answer } = run(1, '1 -> a\nx -> y\ny -> x');
    expect(answer).toBe(1);
    expect(steps.map(({ line }) => line)).toEqual(['start', 'visit', 'compute', 'done']);
  });

  it('pushes the missing wires, then computes on the way back', () => {
    const { steps } = run(2, 'NOT b -> a\n1 -> b');
    const once = ['start', 'visit', 'need', 'visit', 'compute', 'visit', 'compute'];
    expect(steps.map(({ line }) => line)).toEqual([...once, 'override', ...once, 'done']);
    expect(steps[2].view.stack).toEqual(['b', 'a']);
    expect(steps.at(-1)!.view).toMatchObject({ run: 2, solved: 2, depth: 0 });
  });
});
