import { Part } from '../../puzzle';
import { example } from './example';
import { groups, MAX_LINES, MAX_LINKS_PER_LINE, MAX_PROGRAMS } from './solver';

function run(part: Part, input: string) {
  const solver = groups(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const both = (input: string) => [run(1, input).answer, run(2, input).answer];

/** Random small inputs, every program with its own line, answers from an independent Python solution. */
const CASES: [string, number, number][] = [
  ['0 <-> 6\n1 <-> 1\n2 <-> 5\n3 <-> 3\n4 <-> 7\n5 <-> 2, 7\n6 <-> 0\n7 <-> 4, 5', 2, 4],
  ['0 <-> 1\n1 <-> 0, 2\n2 <-> 1, 3\n3 <-> 2', 4, 1],
  ['0 <-> 0\n1 <-> 1\n2 <-> 2\n3 <-> 3', 1, 4],
  ['0 <-> 0\n1 <-> 6, 7\n2 <-> 2\n3 <-> 8\n4 <-> 4\n5 <-> 5\n6 <-> 1\n7 <-> 1\n8 <-> 3', 1, 6],
  ['0 <-> 0\n1 <-> 1\n2 <-> 4\n3 <-> 3\n4 <-> 2, 4\n5 <-> 5\n6 <-> 6', 1, 6],
  ['0 <-> 0\n1 <-> 1\n2 <-> 2', 1, 3],
  ['0 <-> 0\n1 <-> 8\n2 <-> 2\n3 <-> 3\n4 <-> 4\n5 <-> 5\n6 <-> 6\n7 <-> 7\n8 <-> 1', 1, 8],
  ['0 <-> 6\n1 <-> 3, 4\n2 <-> 2\n3 <-> 1, 4\n4 <-> 1, 3, 5\n5 <-> 4, 5, 6\n6 <-> 0, 5\n7 <-> 7', 6, 3],
  ['0 <-> 1, 4\n1 <-> 0\n2 <-> 2\n3 <-> 3\n4 <-> 0, 4\n5 <-> 5', 3, 4],
  ['0 <-> 0', 1, 1],
  ['0 <-> 0\n1 <-> 1\n2 <-> 2\n3 <-> 3\n4 <-> 4\n5 <-> 5\n6 <-> 6', 1, 7],
  ['0 <-> 6\n1 <-> 4\n2 <-> 2\n3 <-> 3\n4 <-> 1, 6\n5 <-> 5\n6 <-> 0, 4', 4, 4],
  ['0 <-> 0\n1 <-> 1\n2 <-> 2', 1, 3],
  ['0 <-> 0\n1 <-> 1\n2 <-> 2\n3 <-> 3\n4 <-> 4', 1, 5],
  ['0 <-> 5\n1 <-> 1\n2 <-> 3\n3 <-> 2, 4\n4 <-> 3, 5\n5 <-> 0, 4\n6 <-> 6', 5, 3],
  ['0 <-> 0\n1 <-> 1\n2 <-> 2\n3 <-> 3\n4 <-> 4\n5 <-> 5', 1, 6],
  ['0 <-> 3, 4\n1 <-> 1\n2 <-> 5, 7\n3 <-> 0, 3, 7\n4 <-> 0\n5 <-> 2\n6 <-> 6\n7 <-> 2, 3', 6, 3],
  ['0 <-> 0\n1 <-> 1\n2 <-> 2\n3 <-> 3\n4 <-> 4\n5 <-> 5\n6 <-> 6\n7 <-> 7\n8 <-> 8', 1, 9],
  ['0 <-> 1, 2\n1 <-> 0\n2 <-> 0, 2\n3 <-> 3', 3, 2],
  ['0 <-> 4\n1 <-> 1\n2 <-> 7\n3 <-> 7\n4 <-> 0, 5, 7, 8\n5 <-> 4, 8\n6 <-> 6\n7 <-> 2, 3, 4, 7\n8 <-> 4, 5', 7, 3],
];

describe('2017 day 12', () => {
  it('solves the example', () => {
    // Groups: 0 4 6 / 1 9 11 / 2 5 7 / 3 8 10.
    expect(both(example)).toEqual([3, 4]);
    expect(both(`${example}\r\n\r\n`)).toEqual([3, 4]);
    expect(both(example.replaceAll('\n', '\r\n'))).toEqual([3, 4]);
  });

  it.each(CASES)('agrees with the other solution on %j', (input, one, two) => {
    expect(both(input)).toEqual([one, two]);
  });

  it('treats a pipe as going both ways and counts programs only named as a neighbour', () => {
    expect(both('0 <-> 5\n7 <-> 5, 9')).toEqual([4, 1]);
    expect(both('0 <-> 1\n4 <-> 6')).toEqual([2, 2]);
    expect(both('100 <-> 2000000, 5\n0 <-> 0')).toEqual([1, 2]);
  });

  it('tolerates spacing', () => {
    expect(both('  0<->1,2 \n 3 <-> 4  \n')).toEqual([3, 2]);
  });

  it('refers to lines of the pseudocode that exist', () => {
    const lines = new Set(run(1, example).steps.map((s) => s.line));
    expect([...lines].sort()).toEqual(['done', 'push', 'start', 'visit']);
    expect(new Set(run(2, example).steps.map((s) => s.line))).toEqual(
      new Set(['group', 'visit', 'push', 'done']),
    );
  });

  it('says what is wrong with the input', () => {
    expect(() => both('')).toThrow('one line per program');
    expect(() => both('\n  \n')).toThrow('one line per program');
    expect(() => both('0 <-> 1\r\n1 <-> x')).toThrow('Line 2 is not');
    expect(() => both('0 <-> 1\n\n\n2 -> 3')).toThrow('Line 4 is not');
    expect(() => both('0 <-> ')).toThrow('Line 1');
    expect(() => both('0 <-> 1,')).toThrow('Line 1');
    expect(() => both('1234567890 <-> 1')).toThrow('Line 1');
    expect(() => run(1, '1 <-> 2')).toThrow('no program 0');
    expect(run(2, '1 <-> 2').answer).toBe(1);
  });

  it('stops at too long input', () => {
    const many = Array.from({ length: MAX_LINES + 1 }, (_, i) => `${i} <-> ${i}`).join('\n');
    expect(() => both(many)).toThrow(`More than ${MAX_LINES} lines`);
    const wide = `0 <-> ${Array.from({ length: MAX_LINKS_PER_LINE + 1 }, (_, i) => i).join(', ')}`;
    expect(() => both(wide)).toThrow('Line 1 lists more than');
    const programs = Array.from({ length: MAX_PROGRAMS + 1 }, (_, i) => `${i} <-> 0`).join('\n');
    expect(() => both(programs)).toThrow();
  });

  it('is quick on the longest input', () => {
    // A ring and a path, the most lines allowed.
    const lines = Array.from({ length: MAX_LINES }, (_, i) => `${i} <-> ${(i + 1) % MAX_LINES}`);
    expect(both(lines.join('\n'))).toEqual([MAX_LINES, 1]);
    const alone = Array.from({ length: MAX_LINES }, (_, i) => `${i} <-> ${i}`);
    expect(both(alone.join('\n'))).toEqual([1, MAX_LINES]);
  });
});
