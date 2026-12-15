import { Part } from '../../puzzle';
import { example } from './example';
import { STARTS, parse, toggling } from './solver';

function run(part: Part, input: string) {
  const solver = toggling(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
const answer = (input: string, part: Part = 1) => run(part, input).answer;

/** Independent: one instruction at a time, on text. Undefined if it has not halted after `limit`. */
function reference(source: string, a: number, limit = 1_000_000) {
  const code = source.split('\n').map((l) => l.split(' '));
  const r: Record<string, number> = { a, b: 0, c: 0, d: 0 };
  const read = (v: string) => (v in r ? r[v] : Number(v));
  const toggled: Record<string, string> = { inc: 'dec', dec: 'inc', tgl: 'inc', jnz: 'cpy', cpy: 'jnz' };
  let ran = 0;
  for (let pc = 0; pc >= 0 && pc < code.length; ran++) {
    if (ran === limit) return undefined;
    const [op, x, y] = code[pc];
    if (op === 'cpy' && y in r) r[y] = read(x);
    if (op === 'inc' && x in r) r[x]++;
    if (op === 'dec' && x in r) r[x]--;
    if (op === 'tgl') {
      const target = code[pc + read(x)];
      if (target) target[0] = toggled[target[0]];
    }
    pc += op === 'jnz' && read(x) !== 0 ? read(y) : 1;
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
/** Random instructions, add loops and multiply loops, some of them a toggle away from being one. */
function randomProgram(r: (n: number) => number) {
  const reg = () => 'abcd'[r(4)];
  const value = () => (r(2) ? reg() : String(r(7) - 2));
  const addition = (x: string, y: string) => {
    const pair = r(2) ? [`inc ${x}`, `dec ${y}`] : [`dec ${y}`, `inc ${x}`];
    return [...pair, `jnz ${r(6) ? y : reg()} -2`];
  };
  return Array.from({ length: 1 + r(6) }, () => {
    switch (r(9)) {
      case 0: return `cpy ${value()} ${reg()}`;
      case 1: return `inc ${reg()}`;
      case 2: return `dec ${reg()}`;
      case 3: return `jnz ${value()} ${r(2) ? r(11) - 5 : reg()}`;
      case 4: return `tgl ${value()}`;
      case 5: return addition(reg(), reg()).join('\n');
      default: {
        const names = ['a', 'b', 'c', 'd'];
        const [x, y, z] = [0, 1, 2].map(() => names.splice(r(names.length), 1)[0]);
        const lines = [`cpy ${r(2) ? r(5) : reg()} ${y}`, ...addition(x, y), `dec ${z}`, `jnz ${z} -5`];
        return (r(2) ? [`cpy ${r(4)} ${z}`, ...lines] : lines).join('\n');
      }
    }
  }).join('\n');
}

describe('2016 day 23', () => {
  it('solves the example', () => {
    expect([answer(example, 1), answer(example, 2)]).toEqual([6 * 6 + 6 + 32, 9 * 9 + 9 + 32]);
  });

  it('toggles, skips what became invalid, and multiplies the loop it made', () => {
    const { steps } = run(1, example);
    expect(steps.flatMap((s) => s.view.toggled?.was ?? [])).toEqual(['inc c', 'jnz 1 1']);
    expect(steps.filter((s) => s.line === 'skip')).toHaveLength(1);
    expect(steps.filter((s) => s.line === 'multiply')).toHaveLength(2);
  });

  it.each<[string, string]>([
    ['inc a', 'dec a'],
    ['dec a', 'inc a'],
    ['tgl a', 'inc a'],
    ['jnz 1 a', 'cpy 1 a'],
    ['cpy 1 a', 'jnz 1 a'],
  ])('toggles %s into %s', (from, to) => {
    expect(run(1, `tgl 1\n${from}`).steps[1].view.listing[1]).toBe(to);
  });

  it('toggles itself, and nothing outside the program', () => {
    expect(run(1, 'tgl 0').steps.at(-1)!.view.listing).toEqual(['inc 0']);
    for (const offset of [-1, 1]) expect(run(1, `tgl ${offset}`).steps.at(-1)!.view.toggled).toBeUndefined();
  });

  it("starts a where the input says, or with the puzzle's values", () => {
    expect([answer('inc b', 1), answer('inc b', 2)]).toEqual([STARTS[1], STARTS[2]]);
    const set = ' part 2 a: -4\r\ninc b\r\npart 1 a:31\r\n';
    expect([answer(set, 1), answer(set, 2)]).toEqual([31, -4]);
    expect([parse(set, 1).given, parse('inc b', 1).given]).toEqual([true, false]);
  });

  it('uses the puzzle starting values when only a program is pasted', () => {
    // a plus 3 × 4.
    const program = 'cpy 3 d\ncpy 4 c\ninc a\ndec c\njnz c -2\ndec d\njnz d -5';
    expect([answer(program, 1), answer(program, 2)]).toEqual([7 + 12, 12 + 12]);
  });

  it('agrees with a plain interpreter on random programs', () => {
    const r = random(23);
    let [halted, multiplied, toggled] = [0, 0, 0];
    for (let n = 0; n < 9000; n++) {
      const program = randomProgram(r);
      const start = r(6);
      const expected = reference(program, start, 2000);
      if (!expected) continue;
      const { steps, answer } = run(1, `part 1 a: ${start}\n${program}`);
      expect([program, start, answer, steps.at(-1)!.view.executed]).toEqual([program, start, expected.a, expected.ran]);
      halted++;
      if (steps.some((s) => s.line === 'multiply')) multiplied++;
      if (steps.some((s) => s.view.toggled)) toggled++;
    }
    expect(halted).toBeGreaterThan(2000);
    expect(multiplied).toBeGreaterThan(500);
    expect(toggled).toBeGreaterThan(500);
  });

  it('does not multiply when the registers are not all different', () => {
    for (const source of ['cpy a c', 'cpy d c']) {
      const program = `cpy 3 d\n${source}\ninc a\ndec c\njnz c -2\ndec d\njnz d -5`;
      const { steps } = run(1, `part 1 a: 2\n${program}`);
      expect(steps.map((s) => s.line)).not.toContain('multiply');
      expect(steps.at(-1)!.view.regs.a).toBe(reference(program, 2)!.a);
    }
  });

  it('does billions of instructions in a few steps', () => {
    const { steps, answer } = run(1, example.replace('part 1 a: 6', 'part 1 a: 1000000'));
    expect(answer).toBe(1_000_001_000_032);
    expect(steps.at(-1)!.view.executed).toBeGreaterThan(1e12);
    expect(steps.length).toBeLessThan(30);
  });

  it('stops a program that does not halt', () => {
    expect(() => run(1, 'jnz 1 0')).toThrow('without halting');
  }, 30_000); // A million steps.

  it('stops numbers that outgrow exactness', () => {
    expect(() => run(1, 'part 1 a: 9007199254740992\ninc a')).toThrow('2^53');
    const product = 'cpy 100000000 d\ncpy 100000000 c\ninc a\ndec c\njnz c -2\ndec d\njnz d -5';
    expect(() => run(1, product)).toThrow('2^53');
  });

  it.each([
    ['', 'empty'],
    ['part 1 a: 3', 'empty'],
    ['inc a\npart 1 a: x', 'whole number'],
    ['inc a\npart 2 a: 1\npart 2 a: 1', 'given again'],
    ['nop a', 'Unknown instruction "nop"'],
    ['cpy 1 2', '"2" is not a register'],
    ['tgl', '"tgl" takes 1 argument'],
    ['jnz a e', '"e" is not a number'],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
