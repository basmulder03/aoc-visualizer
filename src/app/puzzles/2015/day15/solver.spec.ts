import { Part } from '../../puzzle';
import { example } from './example';
import { countSplits, DETAIL_STEPS, MAX_BETTER_STEPS, MAX_INGREDIENTS, parse, PROGRESS, recipe } from './solver';

function run(part: Part, input: string) {
  const solver = recipe(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const line = (name: string, p: number[], calories: number) =>
  `${name}: capacity ${p[0]}, durability ${p[1]}, flavor ${p[2]}, texture ${p[3]}, calories ${calories}`;

// Made-up inputs with the answers of the reference solution (the user's Python, run on them).
const B = `Ash: capacity 3, durability -1, flavor 4, texture -2, calories 5
Elm: capacity -2, durability 5, flavor 0, texture 3, calories 8
Fir: capacity 0, durability 2, flavor -3, texture 6, calories 2
Oak: capacity 4, durability -3, flavor 2, texture 1, calories 6`;
const C = `Sun: capacity 5, durability 3, flavor -2, texture 0, calories 9
Sky: capacity -3, durability 2, flavor 4, texture 7, calories 1`;
const NONE = `Oat: capacity 2, durability 1, flavor -1, texture 0, calories 300
Fig: capacity -1, durability 3, flavor 2, texture 1, calories 120
Nut: capacity 1, durability -2, flavor 3, texture 2, calories 500`;

describe('2015 day 15', () => {
  it.each([
    ['the example', example, 63395514, 63358350],
    ['four ingredients', B, 224316000, 195312500],
    ['two ingredients', C, 875000000, 875000000],
    ['no recipe with 500 calories', NONE, 63395514, 0],
  ])('agrees with the reference on %s', (_, input, one, two) => {
    expect(run(1, input).answer).toBe(one);
    expect(run(2, input).answer).toBe(two);
  });

  it('shows the best recipe at the end', () => {
    const { steps } = run(1, example);
    const { view, line } = steps.at(-1)!;
    expect(line).toBe('done');
    expect(view.amounts.reduce((a, b) => a + b)).toBe(100);
    expect(view).toMatchObject({ score: 63395514, best: 63395514, checked: 5151, splits: 5151 });
    expect(view.totals.reduce((a, b) => a * b)).toBe(63395514);
  });

  it('only improves on a better score, and part 2 only accepts 500 calories', () => {
    for (const part of [1, 2] as const) {
      const better = run(part, B).steps.filter((s) => s.line === 'better');
      expect(better.length).toBeGreaterThan(1);
      const scores = better.map((s) => s.view.score);
      expect(scores).toEqual([...scores].sort((a, b) => a - b));
      if (part === 2) expect(better.every((s) => s.view.calories === 500)).toBe(true);
    }
  });

  it('counts the splits', () => {
    expect([1, 2, 3, 4].map(countSplits)).toEqual([1, 101, 5151, 176851]);
  });

  it('keeps the steps few and deterministic', () => {
    const input = Array.from({ length: MAX_INGREDIENTS }, (_, i) => line(`I${i}`, [i, 2 - i, 3, i - 1], 4 + i)).join('\n');
    const { steps, answer } = run(2, input);
    const tries = steps.filter((s) => s.line === 'try').length;
    expect(tries).toBeLessThanOrEqual(DETAIL_STEPS + countSplits(MAX_INGREDIENTS) / PROGRESS);
    expect(steps.length).toBeLessThanOrEqual(2 + tries + MAX_BETTER_STEPS);
    expect(run(2, input)).toEqual({ steps, answer });
  }, 30_000);

  it('tolerates spacing and blank lines, and one ingredient', () => {
    const input = `\r\n  ${line('A', [1, 2, 3, 4], 5).replace('capacity', 'capacity ')}\r\n\r\n`;
    expect(parse(input).map((i) => i.name)).toEqual(['A']);
    expect(run(1, input).answer).toBe(100 * 200 * 300 * 400);
    expect(run(2, input).answer).toBe(100 * 200 * 300 * 400);
  });

  it.each([
    ['', 'The input has no ingredients'],
    ['A: capacity 1, durability 1, flavor 1, texture 1', 'Line 1 is not an ingredient'],
    [`${line('A', [1, 1, 1, 1], 1)}\nA: sweet 1`, 'Line 2 is not an ingredient'],
    [line('A', [91, 1, 1, 1], 1), 'Line 1: a property must be between -90 and 90'],
    [Array.from({ length: MAX_INGREDIENTS + 1 }, (_, i) => line(`I${i}`, [1, 1, 1, 1], 1)).join('\n'), `Line ${MAX_INGREDIENTS + 1}: too many ingredients`],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
