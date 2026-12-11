import { Part } from '../../puzzle';
import { example } from './example';
import { parse, TARGET, whichSue } from './solver';

function run(part: Part, input: string) {
  const solver = whichSue(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

// Made-up inputs with the answers of the reference solution (the user's Python, run on them).
const B = `Sue 1: cats: 7, trees: 3, goldfish: 5
Sue 2: cats: 8, trees: 4, goldfish: 4, children: 3
Sue 3: cars: 2, perfumes: 1
Sue 4: vizslas: 0, akitas: 0`;
const C = `Sue 10: pomeranians: 2, cats: 9
Sue 20: cars: 3, children: 3
Sue 30: goldfish: 5, trees: 2, samoyeds: 2`;
const NONE = `Sue 1: cats: 1, trees: 1
Sue 2: cars: 5`;

describe('2015 day 16', () => {
  it.each([
    ['the example', example, 6, 5],
    ['exact matches against ranges', B, 1, 2],
    ['only part 2 has a match', C, undefined, 10],
    ['no match', NONE, undefined, undefined],
  ])('agrees with the reference on %s', (_, input, one, two) => {
    for (const [part, answer] of [[1, one], [2, two]] as const) {
      if (answer === undefined) expect(() => run(part, input)).toThrow('No Sue fits the target');
      else expect(run(part, input).answer).toBe(answer);
    }
  });

  it('has the ten target properties', () => {
    expect(Object.keys(TARGET)).toHaveLength(10);
  });

  it('steps per Sue and per property checked, by pseudocode line name', () => {
    const { steps } = run(1, example);
    // Sue 1: cars 9 fails at once. Sue 2: akitas ok, goldfish ok, perfumes 6 fails.
    expect(steps.slice(0, 7).map((s) => s.line)).toEqual(
      ['sue', 'check', 'eliminate', 'sue', 'check', 'check', 'check']);
    expect(steps[1].vars).toEqual({ property: 'cars', value: 9, target: 2 });
    expect(steps[1].view.verdicts).toEqual({ cars: false });
    expect(steps.filter((s) => s.line === 'sue')).toHaveLength(6);
    const last = steps.at(-1)!;
    expect(last.line).toBe('found');
    expect(last.view).toMatchObject({ sue: 6, eliminated: 5, total: 8, found: true });
    expect(last.view.verdicts).toEqual({ cats: true, akitas: true, children: true });
  });

  it('stops checking a Sue at her first mismatch, and ignores missing properties', () => {
    const { steps } = run(2, example);
    const sue2 = steps.filter((s) => s.view.sue === 2 && s.line === 'check');
    expect(sue2.map((s) => s.vars['property'])).toEqual(['akitas', 'goldfish']);
    expect(sue2.map((s) => s.view.verdicts['goldfish'])).toEqual([undefined, false]);
    expect(steps.at(-1)!.view.sue).toBe(5);
  });

  it('is deterministic', () => {
    expect(run(2, B)).toEqual(run(2, B));
  });

  it('tolerates spacing, blank lines and CRLF', () => {
    expect(parse('\r\n  Sue  3:  cats: 7,   cars: 2\r\n\r\n')).toEqual([{ number: 3, properties: [['cats', 7], ['cars', 2]] }]);
  });

  it.each([
    ['', 'The input has no Sues'],
    ['Sue 1: cats 7', 'Line 1 is not a Sue'],
    ['Sue 1: cats: 7\nAunt 2: cars: 1', 'Line 2 is not a Sue'],
    ['Sue 1: ferrets: 7', 'Line 1: unknown property "ferrets"'],
    ['Sue 1: cats: 7, cats: 7', 'Line 1: "cats" is listed twice'],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
