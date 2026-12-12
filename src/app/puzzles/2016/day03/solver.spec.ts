import { Part } from '../../puzzle';
import { example } from './example';
import { triangles } from './solver';

function run(part: Part, input: string) {
  const solver = triangles(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** All three pairs written out, without sorting. */
const holds = ([a, b, c]: number[]) => a + b > c && a + c > b && b + c > a;

describe('2016 day 3', () => {
  // Worked out with a separate implementation.
  it.each([
    [example, 3, 4],
    ['1 2 3\n2 3 4\n9999 9999 9999', 2, 0],
  ])('solves both parts of %j', (input, rows, columns) => {
    expect(run(1, input).answer).toBe(rows);
    expect(run(2, input).answer).toBe(columns);
  });

  it('agrees with checking every pair on random triples', () => {
    let seed = 1;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 500; round++) {
      const rows = Array.from({ length: 3 * (1 + random(4)) }, () =>
        Array.from({ length: 3 }, () => 1 + random(20)),
      );
      const columns = rows.flatMap((_, i) =>
        i % 3 ? [] : [0, 1, 2].map((c) => [rows[i][c], rows[i + 1][c], rows[i + 2][c]]),
      );
      const input = rows.map((row) => row.join(' ')).join('\n');
      expect(run(1, input).answer).toBe(rows.filter(holds).length);
      expect(run(2, input).answer).toBe(columns.filter(holds).length);
    }
  });

  it('ignores blank lines and any whitespace between numbers', () => {
    expect(run(1, '\r\n\t3  4\t5 \r\n\r\n').answer).toBe(1);
  });

  it.each([
    ['', 'no numbers'],
    [' \n ', 'no numbers'],
    ['3 4 5\n3 4', 'Line 2 is not three'],
    ['3 4 5 6', 'Line 1 is not three'],
    ['3 0 5', 'Line 1 is not three'],
    ['3 -4 5', 'Line 1 is not three'],
    ['3 4.5 5', 'Line 1 is not three'],
    ['1'.repeat(100_001), 'More than 100000'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('needs blocks of three lines in part 2 only', () => {
    expect(run(1, '3 4 5\n3 4 5').answer).toBe(2);
    expect(() => run(2, '3 4 5\n3 4 5')).toThrow('there are 2 lines');
  });

  it('reports the state after each line of pseudocode', () => {
    const { steps } = run(2, '3 1 1\n4 1 1\n5 9 1');
    expect(steps.map(({ line }) => line)).toEqual([
      'start', 'block', 'check', 'count', 'check', 'check', 'count', 'done',
    ]);
    expect(steps[4]).toEqual({
      line: 'check',
      weight: 2,
      vars: { count: 1, a: 1, b: 1, c: 9 },
      view: {
        kind: 'triangles', part: 2, rows: [[3, 1, 1], [4, 1, 1], [5, 9, 1]],
        first: 1, lines: 3, pick: 1, checked: 2, count: 1, index: 2,
      },
    });
  });
});
