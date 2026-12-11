import { Part } from '../../puzzle';
import { example } from './example';
import { containerCombinations, MAX_FOUND_STEPS, parse, targetFor } from './solver';

function run(part: Part, input: string) {
  const solver = containerCombinations(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const lines = (sizes: number[]) => sizes.join('\n');

// Made-up inputs with the answers of the reference solution (the user's Python, run on them).
// Five containers aim for 25, every other count for 150.
const FIVE = lines([20, 15, 10, 5, 5]); // 4, 3
const EIGHT = lines([50, 40, 30, 20, 10, 60, 70, 90]); // 12, 1
const DUPLICATES = lines([30, 30, 30, 30, 60, 60, 20, 40, 50, 10, 50, 100]); // 98, 2
const NONE = lines([7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77]); // 150 is not a multiple of 7

describe('2015 day 17', () => {
  it.each([
    ['the example', example, 4, 3],
    ['five containers', FIVE, 4, 3],
    ['eight containers', EIGHT, 12, 1],
    ['equal sizes counted apart', DUPLICATES, 98, 2],
    ['no combination', NONE, 0, 0],
  ])('agrees with the reference on %s', (_, input, one, two) => {
    expect(run(1, input).answer).toBe(one);
    expect(run(2, input).answer).toBe(two);
  });

  it('aims for 25 with five containers and 150 otherwise', () => {
    expect(targetFor([1, 2, 3, 4, 5])).toBe(25);
    expect(targetFor([1, 2, 3, 4])).toBe(150);
    expect(targetFor(Array(6).fill(1))).toBe(150);
  });

  it('steps at the start, on each combination found, and at the end, by pseudocode line name', () => {
    const { steps } = run(1, example);
    expect(steps.map((s) => s.line)).toEqual(['start', 'found', 'found', 'found', 'found', 'done']);
    expect(steps[0].vars).toEqual({ target: 25 });
    // The first combination in depth first order: 10 + 15.
    expect(steps[1].view).toMatchObject({ chosen: [true, true, false, false, false], sum: 25, found: 1, fewest: 2, atFewest: 1 });
    expect(steps[1].vars).toEqual({ found: 1, containers: 2 });
    // Then 10 + 5 + 10, which uses three containers and does not change the fewest.
    expect(steps[2].view).toMatchObject({ chosen: [true, false, true, true, false], found: 2, fewest: 2, atFewest: 1 });
    const last = steps.at(-1)!;
    expect(last.view).toMatchObject({ found: 4, fewest: 2, atFewest: 3, done: true, sum: 0 });
    expect(last.vars).toEqual({ found: 4 });
    expect(run(2, example).steps.at(-1)!.vars).toEqual({ fewest: 2, atFewest: 3 });
  });

  it('counts every combination but gives only some a step of their own', () => {
    const sizes = Array.from({ length: 20 }, (_, k) => 6 + (k % 4) * 2); // 180 in all, so 150 is reached in many ways
    const input = lines(sizes);
    const { steps, answer } = run(1, input);
    expect(answer).toBe(536); // the reference agrees
    expect(steps.filter((s) => s.line === 'found')).toHaveLength(MAX_FOUND_STEPS);
    expect(steps).toHaveLength(MAX_FOUND_STEPS + 2);
    expect(steps.at(-1)!.view.found).toBe(answer);
  });

  it('is deterministic', () => {
    expect(run(2, EIGHT)).toEqual(run(2, EIGHT));
  });

  it('handles a list of the most containers', () => {
    expect(run(1, lines(Array(25).fill(10))).answer).toBe(3268760); // choose 15 of 25
  });

  it('tolerates blank lines and CRLF', () => {
    expect(parse('\r\n 20\r\n\r\n15 \r\n')).toEqual([20, 15]);
  });

  it.each([
    ['', 'The input has no containers'],
    ['20\nabc', 'Line 2 is not a container size'],
    ['20\n0', 'Line 2 is not a container size'],
    ['-5', 'Line 1 is not a container size'],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
    [lines(Array(26).fill(1)), 'At most 25 containers, not 26'],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
