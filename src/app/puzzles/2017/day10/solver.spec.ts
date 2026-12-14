import { Part } from '../../puzzle';
import { example } from './example';
import { knot, MAX_CHARACTERS, MAX_SIZE, parse, ROUNDS, SIZE, SUFFIX } from './solver';

function run(part: Part, input: string) {
  const solver = knot(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const both = (input: string) => [run(1, input).answer, run(2, input).answer];

const EXAMPLE_ANSWERS = [13806, '1b4f485f284c496e'];

describe('2017 day 10', () => {
  it('solves the example', () => {
    expect(both(`${example}\r\n`)).toEqual(EXAMPLE_ANSWERS);
  });

  it('uses our own size and suffix when the input gives none', () => {
    const line = example.split('\n')[2];
    expect(both(line)).toEqual(EXAMPLE_ANSWERS);
    expect(parse(line, 2)).toMatchObject({ size: SIZE, suffix: SUFFIX });
    expect(run(2, `suffix: 8,1\n${line}`).answer).not.toBe(EXAMPLE_ANSWERS[1]);
  });

  it('multiplies the first two numbers after reversals that go around the end', () => {
    // 012345, then 321045, then 4 at the end and the start: 541023.
    expect(run(1, 'size: 6\n 4, 4 ').answer).toBe(20);
  });

  it('XORs a short last block too', () => {
    // 35 numbers: two blocks of 16, then one of 3.
    expect(run(2, 'size: 35\nsuffix: 0\n!').answer).toBe('103003');
  });

  it('shows each length of the first round, then each round and block', () => {
    const lines = run(2, 'size: 40\nsuffix: 1\n#').steps.map(({ line }) => line);
    expect(lines).toEqual([
      'codes',
      'suffix',
      'start',
      ...['reverse', 'move', 'reverse', 'move'],
      ...Array<string>(ROUNDS).fill('round'),
      ...['block', 'block', 'block'],
      'done',
    ]);
  });

  it.each([
    [1, ' \n', 'no line'],
    [1, '1,2\n3', 'Only one line'],
    [1, '1,,2', 'commas between'],
    [1, '1,-2', 'commas between'],
    [1, `${SIZE + 1}`, 'longer than the list'],
    [2, 'size: 50\nabc', 'longer than the list'],
    [2, 'é', 'plain ASCII'],
    [1, 'size: 1\n0', 'from 2 to'],
    [1, `size: ${MAX_SIZE + 1}\n0`, 'from 2 to'],
    [1, 'size: 9\nsize: 9\n0', 'twice'],
    [1, 'suffix: 1\nsuffix: 1\n0', 'twice'],
    [1, 'suffix: a\n0', 'commas between'],
    [1, `suffix: ${'1,'.repeat(40)}1\n0`, 'has over'],
    [1, '1'.repeat(MAX_CHARACTERS + 1), 'More than'],
  ] as const)('rejects %#', (part, input, message) => {
    expect(() => run(part, input)).toThrow(message);
  });

  it('copes with the longest input', () => {
    const input = `size: ${MAX_SIZE}\n${'~'.repeat(MAX_CHARACTERS)}`;
    // 63 blocks of three hex digits.
    expect(run(2, input).answer).toMatch(/^[0-9a-f]{189}$/);
  });
});
