import { Part } from '../../puzzle';
import { day201501 } from '.';

function run(part: Part, input: string) {
  const solver = day201501.parts[part].solve(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 1', () => {
  it('part 1 returns the final floor', () => {
    expect(run(1, '(((').answer).toBe(3);
    expect(run(1, '())').answer).toBe(-1);
    expect(run(1, '').answer).toBe(0);
  });

  it('part 2 returns the position that first reaches the basement', () => {
    expect(run(2, ')').answer).toBe(1);
    expect(run(2, '())((').answer).toBe(3);
  });

  it('part 2 has no answer if the basement is never reached', () => {
    expect(run(2, '(()').answer).toBeNull();
    expect(run(2, '').answer).toBeNull();
  });

  it('ignores other characters, also when counting positions', () => {
    expect(run(1, '( x(\n').answer).toBe(2);
    expect(run(2, '( x))\n').answer).toBe(3);
  });

  it.each([1, 2] as const)('part %i only points at existing pseudocode lines', (part) => {
    const { pseudocode } = day201501.parts[part];
    for (const input of ['())', '((']) {
      for (const { line } of run(part, input).steps) expect(pseudocode[line]).toBeDefined();
    }
  });

  it('reports the state after each line', () => {
    expect(run(1, '\n)').steps.at(-1)).toEqual({
      line: 6,
      vars: { floor: -1, position: 1, instruction: ')' },
      view: { kind: 'floor', floor: -1, index: 1 },
    });
  });
});
