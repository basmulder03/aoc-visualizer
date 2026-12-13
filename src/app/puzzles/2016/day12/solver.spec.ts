import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_LENGTH, bunny, parse } from './solver';

function run(part: Part, input: string) {
  const solver = bunny(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
const answer = (input: string, part: Part = 1) => run(part, input).answer;

/** Independent: one instruction at a time. Undefined if it has not halted after `limit` instructions. */
function reference(source: string, c: number, limit = 1_000_000) {
  const code = source.split('\n').map((l) => l.split(' '));
  const r: Record<string, number> = { a: 0, b: 0, c, d: 0 };
  const read = (v: string) => (v in r ? r[v] : Number(v));
  let ran = 0;
  for (let pc = 0; pc >= 0 && pc < code.length; ran++) {
    if (ran === limit) return undefined;
    const [op, x, y] = code[pc];
    if (op === 'cpy') r[y] = read(x);
    if (op === 'inc') r[x]++;
    if (op === 'dec') r[x]--;
    pc += op === 'jnz' && read(x) !== 0 ? Number(y) : 1;
  }
  return { a: r['a'], ran };
}

/** A small deterministic random generator. */
function random(seed: number) {
  return (n: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) % n;
  };
}
/** Random instructions and add loops, with jumps both ways, also into the middle of a loop. */
function randomProgram(r: (n: number) => number) {
  const reg = () => 'abcd'[r(4)];
  const value = () => (r(2) ? reg() : String(r(7) - 2));
  return Array.from({ length: 1 + r(6) }, () => {
    switch (r(6)) {
      case 0: return `cpy ${value()} ${reg()}`;
      case 1: return `inc ${reg()}`;
      case 2: return `dec ${reg()}`;
      case 3: return `jnz ${value()} ${r(11) - 5}`;
      default: {
        const [x, y] = [reg(), reg()];
        const pair = r(2) ? [`inc ${x}`, `dec ${y}`] : [`dec ${y}`, `inc ${x}`];
        return [...pair, `jnz ${r(4) ? y : reg()} -2`].join('\n');
      }
    }
  }).join('\n');
}

describe('2016 day 12', () => {
  it('knows the example', () => {
    expect(answer(example, 1)).toBe(16);
    expect(answer(example, 2)).toBe(46);
  });

  it('does an add loop in one step, in either order', () => {
    for (const body of ['inc a\ndec b', 'dec b\ninc a']) {
      const { steps, answer } = run(1, `cpy 1000000000 b\n${body}\njnz b -2`);
      expect(answer).toBe(1_000_000_000);
      expect(steps.map((s) => s.line)).toEqual(['start', 'cpy', 'add', 'done']);
      expect(steps[2].view).toMatchObject({ at: 1, pc: 4, executed: 3_000_000_001 });
    }
  });

  it('steps plainly through a loop entered in the middle, then adds the rest', () => {
    const program = 'cpy 3 b\njnz 1 2\ninc a\ndec b\njnz b -2';
    expect(run(1, program).steps.map((s) => s.line)).toEqual(['start', 'cpy', 'jnz', 'dec', 'jnz', 'add', 'done']);
    expect(answer(program)).toBe(2);
  });

  it('does not treat a loop on a single register as an addition', () => {
    expect(() => run(1, 'inc a\ninc a\ndec a\njnz a -2')).toThrow('without halting');
  }, 30_000); // A million steps, about 4 s.

  it('agrees with a plain interpreter on random programs', () => {
    const r = random(12);
    let halted = 0;
    for (let n = 0; n < 3000; n++) {
      const program = randomProgram(r);
      for (const part of [1, 2] as const) {
        const expected = reference(program, part - 1, 2000);
        if (!expected) continue;
        const { steps, answer } = run(part, program);
        expect([program, answer, steps.at(-1)!.view.executed]).toEqual([program, expected.a, expected.ran]);
        halted++;
      }
    }
    expect(halted).toBeGreaterThan(2000);
  });

  it('runs tens of millions of plain instructions in a few hundred steps', () => {
    // Made-up: doubles and adds 1, 23 times over.
    const program = 'cpy 1 a\ncpy 23 c\ncpy a b\ninc a\ndec b\njnz b -2\ninc a\ndec c\njnz c -6';
    const { steps, answer } = run(1, program);
    expect(answer).toBe(2 ** 24 - 1);
    expect(steps.at(-1)!.view.executed).toBeGreaterThan(20_000_000);
    expect(steps.length).toBeLessThan(200);
  });

  it('stops numbers that outgrow exactness', () => {
    expect(() => run(1, 'cpy 9007199254740991 a\ninc a')).toThrow('2^53');
    expect(() => run(1, 'cpy 9007199254740992 a')).toThrow('2^53');
  });

  it.each([
    ['', 'empty'],
    ['nop a', 'Unknown instruction "nop"'],
    ['inc e', '"e" is not a register'],
    ['cpy 1 2', '"2" is not a register'],
    ['jnz a b', '"b" is not a number'],
    ['inc', '"inc" takes 1 argument'],
    ['jnz a', '"jnz" takes 2 arguments'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });

  it('rejects a program that is too long', () => {
    expect(() => parse('inc a\n'.repeat(MAX_LENGTH + 1))).toThrow('at most');
  });
});
