import { Part } from '../../puzzle';
import { example } from './example';
import { parse, wrap } from './solver';

function run(part: Part, input: string) {
  const solver = wrap(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 2', () => {
  it.each([
    ['', 0, 0],
    ['4x3x2', 58, 34],
    ['5x5x5', 175, 145],
    ['1x8x2', 54, 22],
    ['4x3x2\n1x8x2', 112, 56],
  ])('solves both parts of %j', (input, paper, ribbon) => {
    expect(run(1, input).answer).toBe(paper);
    expect(run(2, input).answer).toBe(ribbon);
  });

  it('solves the example', () => {
    expect(run(1, example).answer).toBe(704);
    expect(run(2, example).answer).toBe(487);
  });

  it('skips blank and malformed lines, and accepts CRLF', () => {
    const input = '\r\n4x3x2\r\n\r\nhello\n4x3\n4x3x2x1\n-4x3x2\n4.5x3x2\n  1x8x2  \r\n';
    expect(parse(input).map(({ text }) => text)).toEqual(['4x3x2', '1x8x2']);
    expect(run(1, input).answer).toBe(112);
  });

  it.each([
    [1, [12, 6, 8], 58],
    [2, [14, 10, 12], 34],
  ] as const)('part %i reports each stage of a box', (part, faces, total) => {
    const { steps } = run(part, '4x3x2');
    expect(steps.map(({ line }) => line)).toEqual([
      'start',
      'read',
      'sides',
      'smallest',
      'add',
      'done',
    ]);
    expect(steps[2].view.faces).toEqual(faces);
    expect(steps[2].view.smallest).toBeUndefined();
    expect(steps[3].view.smallest).toBe(1);
    expect(steps[4].view).toMatchObject({ added: total, total });
    expect(steps.at(-1)!.view).toEqual({ kind: 'box', part, index: 1, count: 1, total });
  });
});
