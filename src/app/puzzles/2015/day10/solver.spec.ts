import { Part } from '../../puzzle';
import { example } from './example';
import { lookAndSay, MAX_INPUT } from './solver';

function run(part: Part, input: string) {
  const solver = lookAndSay(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The sequence after each round, as seen in the steps that end a round. */
const writings = (input: string) =>
  run(1, input)
    .steps.filter((s) => s.line === 'next')
    .map((s) => s.view.writing);

describe('2015 day 10', () => {
  it('follows the known transitions', () => {
    expect(writings('1').slice(0, 5)).toEqual(['11', '21', '1211', '111221', '312211']);
  });

  it('says counts of ten or more with all their digits', () => {
    expect(writings('1111111111')[0]).toBe('101');
  });

  it('gives the length after 40 and 50 rounds', () => {
    // Known for the sequence that starts at 1: 82350 after 40 rounds, 1166642 after 50.
    expect(run(1, '1').answer).toBe(82350);
    expect(run(2, '1').answer).toBe(1166642);
  });

  it('solves the example', () => {
    expect(run(1, example).answer).toBeGreaterThan(0);
    expect(run(2, example).answer).toBeGreaterThan(run(1, example).answer as number);
  });

  it('records a bounded number of steps', () => {
    const { steps } = run(2, example);
    expect(steps.length).toBeLessThan(500);
    expect(steps.at(-1)!.line).toBe('done');
    expect(steps.filter((s) => s.line === 'next')).toHaveLength(50);
  });

  it('ignores whitespace around the input and rejects what is not digits', () => {
    expect(run(1, ` ${example}\n`).answer).toBe(run(1, example).answer);
    expect(() => run(1, '12a')).toThrow('digits');
    expect(() => run(1, '')).toThrow('digits');
    expect(() => run(1, '1'.repeat(MAX_INPUT + 1))).toThrow('too long');
  });
});
