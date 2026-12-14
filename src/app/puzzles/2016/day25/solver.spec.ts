import { Part } from '../../puzzle';
import { MAX_START, MAX_STEPS, NO_PART_2, clockSignal, divideLoop, parse } from './solver';

function run(input: string, part: Part = 1) {
  const solver = clockSignal(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
/** Runs without keeping the steps: giving up takes millions of them. */
function drain(input: string) {
  const solver = clockSignal(1)(input);
  while (!solver.next().done);
}
const lines = (input: string) => run(input).steps.map((s) => s.line);

/** Sends the bits of a + factor × times, lowest first, again and again. Made up by us. */
function program(factor: number, times: number) {
  return `cpy a d
cpy ${times} c
cpy ${factor} b
inc d
dec b
jnz b -2
dec c
jnz c -5
cpy d a
cpy a b
cpy 0 a
cpy 2 c
jnz b 2
jnz 1 6
dec b
dec c
jnz c -4
inc a
jnz 1 -7
cpy 2 b
jnz c 2
jnz 1 4
dec b
dec c
jnz 1 -4
out b
jnz a -17
jnz 1 -19`;
}

/** Independent: the lowest a that makes a + product read 1010...10 in binary. */
function lowest(product: number) {
  let pattern = 2;
  while (pattern <= product) pattern = pattern * 4 + 2;
  return pattern - product;
}

/** Independent: one instruction at a time, on text, until `count` values are sent or `limit` is passed. */
function reference(source: string, a: number, count: number, limit = 100_000) {
  const code = source.split('\n').map((l) => l.split(' '));
  const r: Record<string, number> = { a, b: 0, c: 0, d: 0 };
  const read = (v: string) => (v in r ? r[v] : Number(v));
  const sent: number[] = [];
  let pc = 0;
  for (let ran = 0; pc >= 0 && pc < code.length && sent.length < count; ran++) {
    if (ran === limit) break;
    const [op, x, y] = code[pc];
    if (op === 'cpy') r[y] = read(x);
    if (op === 'inc') r[x]++;
    if (op === 'dec') r[x]--;
    if (op === 'out') sent.push(read(x));
    pc += op === 'jnz' && read(x) !== 0 ? Number(y) : 1;
  }
  return { sent, regs: r, pc };
}
const alternates = (sent: number[]) => sent.every((v, i) => v === i % 2);

describe('2016 day 25', () => {
  it.each([
    [7, 23],
    [1, 1],
    [6, 7],
    [37, 71],
    [100, 100],
  ])('finds the lowest start for %i × %i', (factor, times) => {
    expect(run(program(factor, times)).answer).toBe(lowest(factor * times));
  });

  it('agrees with a plain interpreter on every start up to the answer', () => {
    const source = program(6, 7);
    const answer = run(source).answer as number;
    for (let a = 1; a <= answer; a++) expect(alternates(reference(source, a, 40).sent), `a = ${a}`).toBe(a === answer);
  });

  it('leaves the registers as a plain interpreter does at each value sent', () => {
    const source = program(7, 23);
    const sends = run(source).steps.filter((s) => s.line === 'out' && s.view.part === 1 && s.view.start === 9);
    expect(sends.length).toBeGreaterThan(5);
    sends.forEach((s, i) => expect(s.vars).toMatchObject(reference(source, 9, i + 1).regs));
  });

  it('uses all three shortcuts and takes few steps on big numbers', () => {
    const { steps } = run(program(37, 71));
    expect(new Set(steps.map((s) => s.line))).toContain('multiply');
    expect(steps.map((s) => s.line)).toContain('divide');
    expect(lines('cpy 3 d\ninc a\ndec d\njnz d -2\nout 0\nout 1\njnz 1 -2')).toContain('add');
    expect(steps.length).toBeLessThan(5000);
  });

  it('proves the signal goes on for ever by a repeated state', () => {
    const { steps, answer } = run('out 0\nout 1\njnz 1 -2');
    expect(answer).toBe(1);
    expect(steps.map((s) => s.line)).toEqual(['try', 'out', 'out', 'jnz', 'repeat']);
    expect(steps.at(-1)!.view).toMatchObject({ period: 2, sent: 3 });
  });

  it('is not fooled by a long right start', () => {
    // With a = 1: a thousand right values, then a 1 where a 0 is due.
    const source = 'cpy 500 c\nout 0\nout 1\ndec c\njnz c -3\ndec a\njnz a 2\nout 1\nout 0\nout 1\njnz 1 -2';
    const { steps, answer } = run(source);
    expect(answer).toBe(2);
    expect(steps.filter((s) => s.line === 'wrong').map((s) => s.view)).toMatchObject([{ start: 1, sent: 1000 }]);
  });

  it('rejects a start at its first wrong value, and one that halts', () => {
    const wrong = run('dec a\njnz a 2\nout 1\nout 0\nout 1\njnz 1 -2');
    expect(wrong.answer).toBe(2);
    expect(wrong.steps.map((s) => s.line).slice(0, 5)).toEqual(['try', 'dec', 'jnz', 'wrong', 'try']);
    const halt = run('dec a\njnz a 2\njnz 1 4\nout 0\nout 1\njnz 1 -2');
    expect(halt.answer).toBe(2);
    expect(halt.steps.map((s) => s.line).slice(0, 6)).toEqual(['try', 'dec', 'jnz', 'jnz', 'halt', 'try']);
  });

  it.each([
    ['', 'empty'],
    ['inc a', 'no "out"'],
    ['jnz 1 0\nout 0', `With a = 1 the program ran ${MAX_STEPS} steps, without sending`],
    ['out 0\nout 1\ninc d\njnz 1 -3', 'no repeated state'],
    ['out 0', `no start from 1 to ${MAX_START} works`],
    ['tgl a\nout 0', 'Unknown instruction "tgl"'],
    ['jnz 1 a\nout 0', 'not a number'],
  ])('refuses %j', (input, message) => {
    expect(() => drain(input)).toThrow(message);
  });

  const division = 'cpy d c\njnz b 2\njnz 1 6\ndec b\ndec c\njnz c -4\ninc a\njnz 1 -7';

  it('divides as a plain interpreter does', () => {
    for (let value = 0; value <= 12; value++) {
      for (let by = 1; by <= 5; by++) {
        const source = `cpy ${value} b\ncpy ${by} d\n${division}\nout 0\nout 1\njnz 1 -2`;
        const { steps } = run(source);
        expect(steps.map((s) => s.line)).toContain('divide');
        expect(steps.find((s) => s.line === 'out')!.vars).toMatchObject(reference(source, 1, 1).regs);
      }
    }
  });

  it.each([
    ['cpy d c', 'cpy b c'],
    ['cpy d c', 'cpy a c'],
    ['dec c', 'dec b'],
    ['inc a', 'inc c'],
    ['jnz c -4', 'jnz c -3'],
    ['jnz 1 6', 'jnz d 6'],
  ])('is no division loop with %s changed to %s', (from, to) => {
    expect(divideLoop(parse(division), 0)).toBeDefined();
    expect(divideLoop(parse(division.replace(from, to)), 0)).toBeUndefined();
  });

  it('has no part 2', () => {
    const { steps, answer } = run('out 0', 2);
    expect(steps.map((s) => s.line)).toEqual(['end']);
    expect(answer).toBe(NO_PART_2);
  });
});
