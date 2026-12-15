import { Part } from '../../puzzle';
import { example } from './example';
import { disk, MAX_KEY, SIDE } from './solver';

function run(part: Part, input: string) {
  const solver = disk(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const both = (input: string) => [run(1, input).answer, run(2, input).answer];

describe('2017 day 14', () => {
  it('solves the example', () => {
    expect(both(example)).toEqual([8120, 1124]);
    expect(both(`  ${example}\r\n\r\n`)).toEqual([8120, 1124]);
  });

  /** Made-up keys, answers from an independent Python solution. */
  it.each([
    ['a', 7894, 1238],
    ['qzvbnmkl', 8036, 1127],
    ['made up key', 8150, 1128],
    ['x'.repeat(MAX_KEY), 8202, 1116],
  ])('agrees with the other solution on %j', (key, used, regions) => {
    expect(both(key)).toEqual([used, regions]);
  });

  it('takes every used square once, each region joined side by side', () => {
    const { steps, answer } = run(2, example);
    const { rows, order, starts } = steps.at(-1)!.view;
    const grid = rows.join('');
    expect(new Set(order).size).toBe(order.length);
    expect(order.length).toBe(grid.replaceAll('0', '').length);
    expect(order.every((square) => grid[square] === '1')).toBe(true);
    expect(starts.length).toBe(answer);
    const region = new Map<number, number>();
    starts.forEach((start, r) => {
      for (const square of order.slice(start, starts[r + 1])) region.set(square, r);
    });
    for (const [square, r] of region) {
      if (square % SIDE < SIDE - 1) expect(region.get(square + 1) ?? r).toBe(r);
      expect(region.get(square + SIDE) ?? r).toBe(r);
    }
  });

  it('refers to lines of the pseudocode that exist', () => {
    const lines = (part: Part) => new Set(run(part, example).steps.map((s) => s.line));
    expect(lines(1)).toEqual(new Set(['start', 'hash', 'count', 'done']));
    expect(lines(2)).toEqual(new Set(['start', 'hash', 'region', 'take', 'done']));
  });

  it('says what is wrong with the input', () => {
    expect(() => run(1, ' \n')).toThrow('no key');
    expect(() => run(1, 'x'.repeat(MAX_KEY + 1))).toThrow('over');
    expect(() => run(1, 'ab\ncd')).toThrow('one line');
    expect(() => run(2, 'é')).toThrow('plain ASCII');
  });
});
