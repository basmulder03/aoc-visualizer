import { example } from './example';
import { circle, MAX_ELVES, parse, SMALL } from './solver';

function run(part: 1 | 2, input: string) {
  const solver = circle(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** Independent: every take, on a list of the elves still in. */
function naive(part: 1 | 2, n: number) {
  const elves = Array.from({ length: n }, (_, i) => i + 1);
  let turn = 0;
  while (elves.length > 1) {
    const from = (turn + (part === 1 ? 1 : Math.floor(elves.length / 2))) % elves.length;
    elves.splice(from, 1);
    if (from < turn) turn--;
    turn = (turn + 1) % elves.length;
  }
  return elves[0];
}

describe('2016 day 19', () => {
  it('knows the example', () => {
    expect(run(1, example).answer).toBe(145);
    expect(run(2, example).answer).toBe(157);
  });

  it.each([1, 2] as const)('agrees with taking one by one, part %i', (part) => {
    // Past 2^9 and 3^6.
    for (let n = 1; n <= 800; n++) expect([n, run(part, String(n)).answer]).toEqual([n, naive(part, n)]);
  });

  it.each([1, 2] as const)('gets every small circle right, part %i', (part) => {
    const { winners } = run(part, '1000').steps.at(-1)!.view;
    expect(winners).toEqual(Array.from({ length: SMALL }, (_, i) => naive(part, i + 1)));
  });

  it('jumps to a large circle in few steps', () => {
    for (const [part, n, answer] of [
      [1, 2 ** 40, 1],
      [1, 2 ** 40 - 1, 2 ** 40 - 1],
      [2, 3 ** 25, 3 ** 25],
      [2, 3 ** 25 + 1, 1],
      [2, 2 * 3 ** 25, 3 ** 25],
      [2, 2 * 3 ** 25 + 1, 3 ** 25 + 2],
    ] as const) {
      const result = run(part, String(n));
      expect([n, result.answer]).toEqual([n, answer]);
      expect(result.steps.length).toBeLessThan(150);
    }
  });

  it.each(['', 'x', '1.5', '-3', '0', '5\n6', String(MAX_ELVES + 1)])('rejects %j', (input) => {
    expect(() => parse(input)).toThrow();
  });
});
