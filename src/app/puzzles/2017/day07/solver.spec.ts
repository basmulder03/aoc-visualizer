import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_PROGRAMS, MAX_WEIGHT, tower } from './solver';

function run(part: Part, input: string) {
  const solver = tower(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** `count` programs, each holding the next, the last one holding `top`. */
const chain = (count: number, top: string) =>
  Array.from({ length: count }, (_, i) => `${name(i)} (1) -> ${i + 1 < count ? name(i + 1) : top}`);
const name = (i: number) => `c${[...String(i)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;

describe('2017 day 7', () => {
  it('finds the bottom program and the right weight', () => {
    expect(run(1, example).answer).toBe('oak');
    const { steps, answer } = run(2, example.replaceAll('\n', '\r\n'));
    expect(answer).toBe(12);
    expect(steps.slice(-5).map((s) => s.line)).toEqual([
      'climb',
      'sibling',
      'pick',
      'verify',
      'done',
    ]);
  });

  it('picks the one unlike the others, at the deepest unbalanced program', () => {
    const input = 'r (1) -> a, b, c\na (4) -> d, e, f\nb (10)\nc (10)\nd (2)\ne (5)\nf (2)';
    const { steps, answer } = run(2, input);
    // e: 5 -> 2, so that a totals 10 like b and c.
    expect(answer).toBe(2);
    expect(steps.map((s) => s.line)).toContain('odd');
  });

  it('decides between two programs from the level below', () => {
    // b and c differ by 3; a needs 3 more, or 3 less, to match z.
    expect(run(2, 'r (1) -> a, z\na (1) -> b, c\nb (5)\nc (8)\nz (17)').answer).toBe(8);
    expect(run(2, 'r (1) -> a, z\na (1) -> b, c\nb (5)\nc (8)\nz (11)').answer).toBe(5);
    // Through programs that hold only one.
    expect(run(2, 'r (1) -> m, z\nm (2) -> a\na (1) -> b, c\nb (5)\nc (8)\nz (19)').answer).toBe(8);
  });

  it('decides between two programs with nothing below, only if one stays positive', () => {
    expect(() => run(2, 'a (1) -> b, c\nb (5)\nc (8)')).toThrow('Two answers');
    // c cannot lose 7, so b gains it.
    expect(run(2, 'a (1) -> b, c\nb (1) -> d, e\nd (4)\ne (4)\nc (2)').answer).toBe(9);
  });

  it('accepts a program and the one it alone holds when both give the same weight', () => {
    // a or d is wrong; either way it should weigh 2.
    expect(run(2, 'r (1) -> a, b, c\na (3) -> d\nd (3)\nb (5)\nc (5)').answer).toBe(2);
    // a cannot lose 4, d can.
    expect(run(2, 'r (1) -> a, b, c\na (1) -> d\nd (8)\nb (5)\nc (5)').answer).toBe(4);
  });

  it('rejects when a program and the one it alone holds would give different weights', () => {
    // a would weigh 7 and d 5 after the change: no single answer.
    expect(() => run(2, 'r (1) -> a, b, c\na (3) -> d\nd (5)\nb (10)\nc (10)')).toThrow(
      'Two answers',
    );
  });

  it('climbs a chain thousands high without recursion', () => {
    const count = MAX_PROGRAMS - 4;
    const input = [...chain(count, 'f'), 'f (1) -> x, y, z', 'x (2)', 'y (2)', 'z (3)'].join('\n');
    expect(run(1, input).answer).toBe(name(0));
    expect(run(2, input).answer).toBe(2);
    const two = [...chain(count, 'f'), 'f (1) -> x, y', 'x (1)', 'y (3)'].join('\n');
    expect(() => run(2, two)).toThrow('Two answers');
  });

  it('rejects what is not one tower with one wrong weight', () => {
    const bad: [string, string][] = [
      ['', 'one program per line'],
      ['a 1', 'Not "name'],
      ['a (1) ->', 'Not "name'],
      ['a (0)', 'Not "name'],
      [`a (${MAX_WEIGHT + 1})`, 'Not "name'],
      ['a (1)\na (2)', 'Listed twice'],
      ['a (1) -> b', 'No line for b'],
      ['a (1) -> c\nb (1) -> c\nc (1)', 'held twice'],
      ['a (1) -> b, b\nb (1)', 'held twice'],
      ['a (1)\nb (1)', 'More than one bottom'],
      ['a (1) -> b\nb (1) -> a', 'circle'],
      ['r (1)\na (1) -> b\nb (1) -> a', 'circle'],
    ];
    for (const [input, message] of bad) {
      expect(() => run(1, input)).toThrow(message);
      expect(() => run(2, input)).toThrow(message);
    }
    expect(() => run(2, 'a (1) -> b, c\nb (2)\nc (2)')).toThrow('already balanced');
    for (const two of [
      'r (1) -> a, b, c, d\na (1)\nb (1)\nc (2)\nd (3)',
      'r (1) -> a, z\na (1) -> b, c\nb (5)\nc (8)\nz (30)',
      'r (1) -> a, b, c\na (1) -> d, e, f\nd (1)\ne (1)\nf (2)\nb (5)\nc (9)',
    ])
      expect(() => run(2, two)).toThrow('No single weight');
    const many = Array.from({ length: MAX_PROGRAMS + 1 }, (_, i) => `${name(i)} (1)`).join('\n');
    expect(() => run(1, many)).toThrow('Too many');
  });
});
