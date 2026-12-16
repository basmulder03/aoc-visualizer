import { deliver } from './solver';

function run(couriers: 1 | 2, input: string) {
  const solver = deliver(couriers)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 3', () => {
  it.each([
    ['', 1],
    ['>', 2],
    ['><><><', 2],
    ['^>v<', 4],
    ['>>>', 4],
  ])('part 1 counts the houses on the route %j', (input, houses) => {
    expect(run(1, input).answer).toBe(houses);
  });

  it.each([
    ['', 1],
    ['>', 2],
    ['><', 3],
    ['>>>>', 3],
    ['^>v<', 3],
    ['><><><', 7],
  ])('part 2 counts the houses either courier visits on %j', (input, houses) => {
    expect(run(2, input).answer).toBe(houses);
  });

  it.each([1, 2] as const)('ignores other characters with %i couriers', (couriers) => {
    expect(run(couriers, ' >x\n<constructor^\n').answer).toBe(run(couriers, '><^').answer);
  });

  it('reports the state after each line', () => {
    const { steps } = run(2, '>\n^');
    expect(steps.map(({ line }) => line)).toEqual([
      'start',
      'first',
      ...['forEach', 'turn', 'move', 'deliver'],
      ...['forEach', 'turn', 'move', 'deliver'],
      'done',
    ]);
    expect(steps.at(-1)).toEqual({
      line: 'done',
      vars: { position: '(0, 1)', '|visited|': 3, move: '^', courier: 'B' },
      view: { kind: 'grid', couriers: 2, moved: 2, delivered: 2, active: 1, index: 2, done: true },
    });
  });
});
