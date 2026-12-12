import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_COORDINATE, NO_PART_2, SHOWN_CELLS, codeGrid, parse } from './solver';

function run(part: Part, input: string) {
  const solver = codeGrid(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}
const say = (row: number, column: number) => `row ${row}, column ${column}`;

/** Independent: walks the diagonals cell by cell, in BigInt, up to the given diagonal. */
function naive(diagonals: number): Map<string, number> {
  const codes = new Map<string, number>();
  let code = 20151125n;
  for (let d = 1; d <= diagonals; d++) {
    for (let row = d, column = 1; row >= 1; row--, column++) {
      codes.set(say(row, column), Number(code));
      code = (code * 252533n) % 33554393n;
    }
  }
  return codes;
}

describe('2015 day 25', () => {
  const codes = naive(300);

  it('knows the example', () => {
    expect(codes.get(say(5, 6))).toBe(run(1, example).answer);
  });

  it('agrees with a naive walk on every cell of the first 30 diagonals', () => {
    for (const [cell, code] of naive(30)) expect(run(1, cell).answer, cell).toBe(code);
  });

  it('agrees with a naive walk on far cells', () => {
    let seed = 25;
    const random = (n: number) => (seed = (seed * 1664525 + 1013904223) >>> 0) % n;
    for (let i = 0; i < 300; i++) {
      const d = 31 + random(270);
      const column = 1 + random(d);
      const cell = say(d + 1 - column, column);
      expect(run(1, cell).answer, cell).toBe(codes.get(cell));
    }
  });

  it('takes few steps at the largest coordinates', () => {
    const { steps } = run(1, say(MAX_COORDINATE, MAX_COORDINATE));
    expect(steps.at(-1)!.view).toMatchObject({ diagonal: 199_999, index: 19_999_800_001 });
    expect(steps.length).toBeLessThan(200);
  });

  it('fills the first cells, then exponentiates', () => {
    const lines = run(1, say(1, 1)).steps.map((s) => s.line);
    expect(lines).toEqual(['start', ...Array(SHOWN_CELLS).fill('fill'), 'diagonal', 'index', 'init', 'found']);
    expect(new Set(run(1, example).steps.map((s) => s.line))).toContain('multiply');
  });

  it('has no part 2', () => {
    const { steps, answer } = run(2, example);
    expect(steps.map((s) => s.line)).toEqual(['end']);
    expect(answer).toBe(NO_PART_2);
  });

  it('reads row and column from a sentence', () => {
    expect(parse('Please: Column 7.\r\nThen ROW 12, thanks')).toEqual({ row: 12, column: 7 });
  });

  it.each([
    ['', '"row"'],
    ['row 3', '"column"'],
    ['row 3, column 4, row 5', '"row"'],
    ['row 0, column 4', 'not "0"'],
    ['row 3, column -4', 'not "-4"'],
    ['row 2.5, column 4', 'not "2.5"'],
    ['row x, column 4', 'not "x"'],
    [`row 3, column ${MAX_COORDINATE + 1}`, 'column must be'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });
});
