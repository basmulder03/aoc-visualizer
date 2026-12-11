import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_CITIES, routes } from './solver';

function run(part: Part, input: string) {
  const solver = routes(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** Every pair of `n` cities, all 1 apart. */
function complete(n: number): string {
  const names = [...'abcdefghijklmnop'].slice(0, n);
  return names.flatMap((a, i) => names.slice(i + 1).map((b) => `${a} to ${b} = 1`)).join('\n');
}

describe('2015 day 9', () => {
  it('solves both parts of the example', () => {
    expect(run(1, example).answer).toBe(120);
    expect(run(2, example).answer).toBe(307);
  });

  it('finds the best route of three cities', () => {
    const input = ' A to B = 5\r\n\r\nA  to C = 1\r\nB to C = 2\r\n';
    expect(run(1, input).answer).toBe(3);
    expect(run(2, input).answer).toBe(7);
    // Cities are lettered in order of appearance: A, B, C.
    expect(run(1, input).steps.at(-1)!.view.answer).toEqual({ route: [1, 2, 0], length: 3 });
  });

  it('shows only what is known so far', () => {
    const { steps } = run(1, 'A to B = 5\nA to C = 1\nB to C = 2');
    expect(steps[1]).toMatchObject({ line: 'try', vars: { S: 'AB', c: 'A', p: 'B', d: 5 } });
    expect(steps[1].view.best).toEqual([undefined, undefined, undefined]);
    expect(steps[2]).toMatchObject({ line: 'keep', view: { best: [5, undefined, undefined] } });
  });

  it.each([
    ['', 'The input has no distances'],
    ['A to B 5', 'Line 1 is not a distance between two cities: "A to B 5"'],
    ['\nA to A = 5', 'Line 2 is not a distance'],
    ['A to B = -5', 'Line 1 is not a distance'],
    ['A to B = 1234567', 'Line 1 is not a distance'],
    ['A to B = 5\nB to A = 5', 'Line 2 gives a distance a second time'],
    ['A to B = 5\nC to B = 5', 'No distance between A and C'],
    [complete(MAX_CITIES + 1), 'Too many cities: at most 12'],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('solves as many cities as it allows', () => {
    expect(run(2, complete(MAX_CITIES)).answer).toBe(MAX_CITIES - 1);
  });
});
