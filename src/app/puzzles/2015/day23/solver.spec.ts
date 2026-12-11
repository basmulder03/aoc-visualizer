import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_LENGTH, MAX_STEPS, lock, parse } from './solver';

function run(part: Part, input: string) {
  const solver = lock(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
const answer = (input: string, part: Part = 1) => run(part, input).answer;

/** Independent: a tiny interpreter on split words, with the registers in an array. */
function reference(source: string, a: number) {
  const code = source.split('\n').map((l) => l.split(/[ ,]+/));
  const r = [a, 0];
  const at = (name: string) => name.charCodeAt(0) - 97;
  for (let pc = 0; pc >= 0 && pc < code.length; ) {
    const [op, x, y] = code[pc];
    if (op === 'jmp') pc += Number(x);
    else if (op === 'jie' && r[at(x)] % 2 === 0) pc += Number(y);
    else if (op === 'jio' && r[at(x)] === 1) pc += Number(y);
    else {
      if (op === 'hlf') r[at(x)] = (r[at(x)] - (r[at(x)] % 2)) / 2;
      if (op === 'tpl') r[at(x)] += 2 * r[at(x)];
      if (op === 'inc') r[at(x)] += 1;
      pc++;
    }
  }
  return r[1];
}

/** A small deterministic random generator. */
function random(seed: number) {
  return (n: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) % n;
  };
}
/** Programs that jump only forward, so they always halt. */
function forwardProgram(r: (n: number) => number) {
  const reg = () => 'ab'[r(2)];
  const jump = () => `${r(2) ? '+' : ''}${1 + r(6)}`;
  return Array.from({ length: 1 + r(12) }, () => {
    switch (r(6)) {
      case 0: return `hlf ${reg()}`;
      case 1: return `tpl ${reg()}`;
      case 2: return `inc ${reg()}`;
      case 3: return `jmp ${jump()}`;
      case 4: return `jie ${reg()}, ${jump()}`;
      default: return `jio ${reg()}, ${jump()}`;
    }
  }).join('\n');
}

describe('2015 day 23', () => {
  it('knows the example', () => {
    expect(answer(example, 1)).toBe(2);
    expect(answer(example, 2)).toBe(16);
    expect(reference(example, 0)).toBe(2);
    expect(reference(example, 1)).toBe(16);
  });

  it('runs each instruction', () => {
    expect(answer('inc a\nhlf a\ninc b', 2)).toBe(1);
    expect(answer('inc a\ntpl a\ninc a\nhlf a\ninc b', 1)).toBe(1);
    expect(run(1, 'inc a\ninc a\ntpl a\ntpl a\ntpl a\nhlf a\nhlf a\nhlf a\nhlf a\nhlf a\ninc b').steps.at(-2)!.view.a).toBe(1);
    expect(answer('inc b\ntpl b\ntpl b\nhlf b\ninc b')).toBe(5);
    expect(answer('inc b\nhlf b\ninc b', 1)).toBe(1);
    expect(run(1, 'inc a\ntpl a\nhlf a\nhlf a').steps.at(-2)!.view.a).toBe(0);
  });

  it('jumps by jmp, forward and back', () => {
    expect(answer('jmp +2\ninc b\ninc b')).toBe(1);
    expect(answer('jmp 2\ninc b\ninc b')).toBe(1);
    // a = 1: inc b, then jio sees 1 and skips the back jump, then inc b again.
    expect(answer('inc b\njio a, +2\njmp -1\ninc b', 2)).toBe(2);
    // a = 1 is odd, so jie falls through to jmp +2, which skips the back jump.
    expect(answer('inc a\ninc b\njie a, +2\njmp +2\njmp -3\ninc b')).toBe(2);
  });

  it('jumps by jie when even and jio only at exactly one', () => {
    expect(answer('jie a, +2\ninc b\ninc b')).toBe(1);
    expect(answer('jie a, +2\ninc b\ninc b', 2)).toBe(2);
    expect(answer('jio a, +2\ninc b\ninc b', 2)).toBe(1);
    expect(answer('jio a, +2\ninc b\ninc b', 1)).toBe(2);
    expect(answer('inc a\ninc a\njio a, +2\ninc b\ninc b')).toBe(2);
  });

  it('counts a loop with a negative jump', () => {
    // a = 5 is halved down to 0, one b per halving: 5, 2, 1, 0.
    const loop = 'inc a\ninc a\ninc a\ninc a\ninc a\ninc b\nhlf a\njio a, +2\njmp -3\ninc b';
    expect(answer(loop)).toBe(reference(loop, 0));
  });

  it('halts when pc goes past the end or before the start', () => {
    expect(run(1, 'inc b\njmp +100\ninc b').answer).toBe(1);
    expect(run(1, 'jmp -1\ninc b').answer).toBe(0);
    expect(run(1, 'inc b\njmp -2\ninc b').answer).toBe(1);
    expect(run(1, 'inc b\njmp -100').answer).toBe(1);
    expect(run(1, 'jmp +1').steps.at(-1)!.line).toBe('done');
    expect(run(1, 'inc b\njie a, -5\ninc b').answer).toBe(1);
  });

  it('yields a step per executed instruction between a start and a done step', () => {
    const { steps } = run(1, 'inc a\njmp +2\ninc b\ninc a');
    expect(steps.map((s) => s.line)).toEqual(['start', 'inc', 'jmp', 'inc', 'done']);
    expect(steps.map((s) => s.view.executed)).toEqual([0, 1, 2, 3, 3]);
    expect(steps.map((s) => s.view.pc)).toEqual([0, 1, 3, 4, 4]);
    expect(steps[3].view).toMatchObject({ at: 3, a: 2, b: 0 });
  });

  it('agrees with an independent interpreter on random terminating programs', () => {
    const r = random(23);
    for (let n = 0; n < 500; n++) {
      const program = forwardProgram(r);
      expect(answer(program, 1)).toBe(reference(program, 0));
      expect(answer(program, 2)).toBe(reference(program, 1));
    }
  });

  it('is deterministic', () => {
    expect(run(2, example).steps).toEqual(run(2, example).steps);
  });

  it('stops a program that never halts', () => {
    const spin = () => {
      for (const _ of lock(1)('inc b\njmp -1')) void _; // not kept: millions of steps
    };
    expect(spin).toThrow(`ran ${MAX_STEPS} instructions without halting`);
  }, 60_000);

  it('stops a register that outgrows exact numbers', () => {
    expect(() => run(1, 'inc a\ntpl a\njmp -1')).toThrow('2^53');
    expect(() => run(1, 'inc b\ntpl b\njmp -1')).toThrow('2^53');
  });

  it('reads signs, commas, blank lines and Windows line ends', () => {
    expect(parse('\n  inc a\r\njie a,+3\n\njmp -1 \n')).toEqual([
      { op: 'inc', reg: 'a' },
      { op: 'jie', reg: 'a', offset: 3 },
      { op: 'jmp', offset: -1 },
    ]);
  });

  it.each([
    ['', 'empty'],
    ['  \n\n', 'empty'],
    ['nop a', 'Unknown instruction "nop"'],
    ['inc c', '"c" is not a register'],
    ['inc', '"inc" takes 1 argument'],
    ['jie a, x', '"x" is not an offset'],
    ['jmp 1.5', 'is not an offset'],
    ['jmp', '"jmp" takes 1 argument'],
    ['jmp +', 'is not an offset'],
    ['jie a', '"jie" takes 2 arguments'],
    ['hlf a, b', '"hlf" takes 1 argument'],
    ['jmp 1,2', '"jmp" takes 1 argument'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });

  it('rejects a program that is too long', () => {
    expect(() => parse('inc a\n'.repeat(MAX_LENGTH))).not.toThrow();
    expect(() => parse('inc a\n'.repeat(MAX_LENGTH + 1))).toThrow('at most');
  });
});
