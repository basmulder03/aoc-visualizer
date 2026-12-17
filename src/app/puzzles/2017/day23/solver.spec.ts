import { Answer, Solver } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { countComposites, countMuls } from './solver';

function run(solver: Solver<unknown>, input: string) {
  const gen = solver(input);
  const steps = [];
  let next = gen.next();
  for (; !next.done; next = gen.next()) steps.push(next.value);
  return { steps, answer: next.value as Answer };
}

/** Runs the whole program literally. Parsed once into numbers, so that millions of steps stay quick. */
function reference(input: string, a: number) {
  const registers = 'abcdefgh';
  const program = input.split('\n').filter(Boolean).map((l) => {
    const [op, x, y] = l.split(' ');
    // An operand is a register index, or a number when it is not a letter (flagged by `reg`).
    const operand = (t: string) => (/^-?\d+$/.test(t) ? { reg: -1, n: Number(t) } : { reg: registers.indexOf(t), n: 0 });
    return { op, x: operand(x), y: y === undefined ? { reg: -1, n: 0 } : operand(y) };
  });
  const r = new Float64Array(8);
  r[0] = a;
  let pc = 0;
  let muls = 0;
  while (pc >= 0 && pc < program.length) {
    const { op, x, y } = program[pc];
    const yv = y.reg < 0 ? y.n : r[y.reg];
    if (op === 'set') r[x.reg] = yv;
    else if (op === 'sub') r[x.reg] -= yv;
    else if (op === 'mul') (r[x.reg] *= yv, muls++);
    if (op === 'jnz' && (x.reg < 0 ? x.n : r[x.reg]) !== 0) pc += yv;
    else pc++;
  }
  return { muls, h: r[7] };
}

const isComposite = (n: number) => n > 3 && Array.from({ length: n - 2 }, (_, i) => i + 2).some((d) => n % d === 0);

/** The example's shape with other numbers: first b, step, and number of steps. */
function program(first: number, step: number, steps: number) {
  return example
    .replace('set b 41', `set b ${first}`)
    .replace('sub c -520', `sub c -${step * steps}`)
    .replace('sub b -13', `sub b -${step}`);
}

describe('2017 day 23', () => {
  it('agrees with the literal interpreter on the example', () => {
    const literal = reference(example, 0);
    expect(run(countMuls, example).answer).toBe(literal.muls);
    expect(literal.muls).toBe(39 * 39);
    expect(run(countComposites, example).answer).toBe(reference(example, 1).h);
  });

  it('agrees with the literal interpreter and a naive count on other made-up programs', () => {
    for (const [first, step, steps] of [[41, 13, 12], [50, 17, 10], [57, 15, 8], [60, 14, 5], [44, 16, 0]]) {
      const input = program(first, step, steps);
      const literal = reference(input, 1);
      const candidates = Array.from({ length: steps + 1 }, (_, i) => first + i * step);
      expect(run(countComposites, input).answer, `${first} ${step}`).toBe(literal.h);
      expect(literal.h).toBe(candidates.filter(isComposite).length);
      expect(run(countMuls, input).answer).toBe(reference(input, 0).muls);
    }
  });

  it('keeps the number of steps bounded', () => {
    expect(run(countMuls, example).steps.length).toBeLessThan(300);
    expect(run(countComposites, example).steps.length).toBeLessThan(300);
    expect(run(countComposites, program(1001, 17, 4000)).steps.length).toBeLessThan(300);
  });

  it('rejects programs of the wrong shape', () => {
    const noLoop = example.replace('jnz 1 -23', 'jnz a -23');
    expect(() => run(countComposites, noLoop)).toThrow(/jump back/);
    expect(() => run(countComposites, example.replace('sub b -13', 'sub e -13'))).toThrow(/sub b/);
    expect(() => run(countComposites, program(41, 13, 2).replace('sub b -13', 'sub b -5'))).toThrow(/never reaches/);
    expect(() => run(countComposites, 'set b 5\njnz 1 -4')).toThrow(/before the start/);
    expect(() => run(countComposites, 'jnz 1 9\nsub b -2\njnz 1 -1')).toThrow(/set-up does not reach/);
    expect(() => run(countMuls, 'jnz 1 0')).toThrow(/without ending/);
    expect(() => run(countMuls, 'nop a 1')).toThrow(/Line 1/);
    expect(() => run(countMuls, '')).toThrow(/empty/);
  });

  it('uses pseudocode line names that exist', () => {
    for (const [solver, code] of [[countMuls, part1], [countComposites, part2]] as const) {
      const names = new Set(code.map((l) => l.name));
      const { steps } = run(solver, example);
      expect(steps.at(-1)!.line).toBe('done');
      for (const { line: name } of steps) expect(names).toContain(name);
      expect(new Set(steps.map((s) => s.line))).toEqual(new Set(code.flatMap((l) => l.name ?? [])));
    }
  });
});
