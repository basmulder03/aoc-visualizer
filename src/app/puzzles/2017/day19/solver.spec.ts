import { Part } from '../../puzzle';
import { part1, part2 } from './pseudocode';
import { example } from './example';
import { follow, parse } from './solver';

function run(part: Part, input: string) {
  const solver = follow(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2017 day 19', () => {
  it('solves our example, which crosses itself twice', () => {
    expect(run(1, example).answer).toBe('ABCDE');
    expect(run(2, example).answer).toBe(49);
  });

  it('handles CRLF, ragged lines, a final newline and leading spaces', () => {
    const lf = '  |\n  A\n  +-B\n';
    const messy = '  |\r\n  A\r\n  +-B';
    for (const part of [1, 2] as const) expect(run(part, messy).answer).toBe(run(part, lf).answer);
    expect(run(1, lf).answer).toBe('AB');
    expect(run(2, lf).answer).toBe(5);
  });

  it('turns at a dead end without a +, and stops where nothing goes on', () => {
    expect(run(1, ' |\n A-B').answer).toBe('AB');
    expect(run(2, '|').answer).toBe(1);
  });

  it('rejects input without a | in the top row', () => {
    expect(() => parse('  \n |')).toThrow();
  });

  it('uses pseudocode line names that exist', () => {
    for (const [part, code] of [[1, part1], [2, part2]] as const) {
      const names = new Set(code.map((l) => l.name));
      const { steps } = run(part, example);
      expect(steps[0].line).toBe('start');
      for (const { line } of steps) expect(names).toContain(line);
    }
  });

  it('runs a long generated path quickly', () => {
    // A snake of 50 runs across 200 columns, on rows 1, 3, 5... (100 rows in all). Each run ends in a
    // corner (+) and turns down through a | in the blank row below it, at the right edge after a run
    // going right, and at the left edge after a run going left.
    const width = 200;
    const runs = 50;
    const height = 2 * runs;
    const rows = Array.from({ length: height }, () => Array<string>(width).fill(' '));
    rows[0][0] = '|';
    for (let i = 0; i < runs; i++) {
      const r = 2 * i + 1;
      rows[r].fill('-');
      rows[r][0] = '+';
      rows[r][width - 1] = '+';
      if (i < runs - 1) rows[r + 1][i % 2 === 0 ? width - 1 : 0] = '|';
    }
    // Every cell of the snake: the top |, each run, and each connecting |.
    const cells = 1 + runs * width + (runs - 1);
    const t = Date.now();
    const text = rows.map((r) => r.join('')).join('\n');
    const out = run(2, text);
    expect(Date.now() - t).toBeLessThan(3000);
    expect(out.answer).toBe(cells);
  });
});
