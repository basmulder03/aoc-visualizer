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
    // A snake: 100 rows of 198 columns, joined at alternating ends.
    const size = 200;
    const rows = Array.from({ length: size }, () => Array<string>(size).fill(' '));
    rows[0][0] = '|';
    for (let r = 1; r < size; r++) {
      if (r % 2 === 1) {
        rows[r][0] = '+';
        for (let c = 1; c < size - 1; c++) rows[r][c] = '-';
        rows[r][size - 1] = '+';
      } else rows[r][size - 1] = '|';
    }
    rows[size - 1][size - 1] = 'Z';
    // Odd rows run across, even rows hold only the joining column, so the snake needs the column at the right edge.
    const t = Date.now();
    const text = rows.map((r) => r.join('')).join('\n');
    const out = run(2, text);
    expect(Date.now() - t).toBeLessThan(3000);
    expect(out.answer).toBeGreaterThan(size);
  });
});
