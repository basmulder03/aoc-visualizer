import { Part } from '../../puzzle';
import { example } from './example';
import { literals, TAIL } from './solver';

function run(part: Part, input: string) {
  const solver = literals(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 8', () => {
  it('solves both parts of the example', () => {
    expect(run(1, example).answer).toBe(22);
    expect(run(2, example).answer).toBe(34);
  });

  it.each([
    [String.raw`""`, 2, 4],
    [String.raw`"abc"`, 2, 4],
    [String.raw`"\\"`, 3, 6],
    [String.raw`"\""`, 3, 6],
    [String.raw`"\x41"`, 5, 5],
    [String.raw`"\xAf"`, 5, 5],
    [String.raw`"\\x41"`, 3, 6],
    [String.raw`"\\\x41"`, 6, 7],
    [String.raw`"\\\\"`, 4, 8],
    [String.raw`"\\\""`, 4, 8],
    ['  "a b" \r\n\r\n""\r\n', 4, 8],
    ['', 0, 0],
  ])('counts the difference in %j', (input, first, second) => {
    expect(run(1, input).answer).toBe(first);
    expect(run(2, input).answer).toBe(second);
  });

  it.each([
    'abc',
    '"',
    '"abc',
    'abc"',
    '"a"b"',
    String.raw`"\"`,
    String.raw`"\n"`,
    String.raw`"\x4"`,
    String.raw`"\xg0"`,
    '"a\tb"',
    '"é"',
  ])('rejects %j', (line) => {
    expect(() => run(1, `""\n\n${line}`)).toThrow(`Line 3 is not a string literal: ${line.trim()}`);
  });

  it('shortens a long bad line in the error', () => {
    expect(() => run(2, 'x'.repeat(1000))).toThrow(`literal: ${'x'.repeat(40)}…`);
  });

  it('takes one step per character in memory', () => {
    const { steps } = run(1, String.raw`"a\\\x41"`);
    expect(steps.map(({ line }) => line)).toEqual(['start', 'read', 'plain', 'escape', 'hex', 'done']);
    expect(steps.at(-2)!.view).toMatchObject({ tail: 'a\\A', lineCode: 9, lineOther: 3 });
  });

  it('wraps each encoded line in new quotes', () => {
    const { steps } = run(2, '"a"');
    expect(steps.map(({ line }) => line)).toEqual(
      ['start', 'read', 'open', 'escape', 'plain', 'escape', 'close', 'done'],
    );
    expect(steps.at(-2)!.view).toMatchObject({ tail: String.raw`"\"a\""`, lineOther: 7, at: -1 });
  });

  it.each([1, 2] as const)('starts each line of part %i afresh', (part) => {
    const { steps } = run(part, '"abc"\n"d"');
    for (const { view, vars } of steps.filter(({ line }) => line === 'read' || line === 'done')) {
      expect(view).toMatchObject({ at: -1, size: 0, piece: '', tail: '', lineOther: 0 });
      expect(Object.keys(vars)).toHaveLength(2);
    }
  });

  it('keeps steps small on a very long line', () => {
    const { steps, answer } = run(2, `"${'a'.repeat(100_000)}"`);
    expect(answer).toBe(4);
    expect(Math.max(...steps.map(({ view }) => view.tail.length))).toBe(TAIL);
  });
});
