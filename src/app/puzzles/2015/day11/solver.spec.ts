import { Part } from '../../puzzle';
import { example } from './example';
import { countPairs, DETAIL_STEPS, hasStraight, increment, rotate } from './solver';

function run(part: Part, input: string) {
  const solver = rotate(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 11', () => {
  it('counts up like an odometer', () => {
    expect(increment('abcdefgh').next).toBe('abcdefgj');
    expect(increment('abcdeazz').next).toBe('abcdebaa');
    expect(increment('zzzzzzzz').next).toBe('aaaaaaaa');
  });

  it('jumps past forbidden letters and resets the tail', () => {
    expect(increment('abchzzzz')).toEqual({ next: 'abcjaaaa', jumped: 3 });
    expect(increment('abcnzzzz')).toEqual({ next: 'abcpaaaa', jumped: 3 });
    expect(increment('abckzzzz')).toEqual({ next: 'abcmaaaa', jumped: 3 });
  });

  it('knows a straight and two different pairs', () => {
    expect(hasStraight('xxabcxxx')).toBe(true);
    expect(hasStraight('acegikmo')).toBe(false);
    expect(countPairs('aabb')).toBe(2);
    expect(countPairs('aaaa')).toBe(1);
    expect(countPairs('aaabcdef')).toBe(1);
  });

  it('finds the next valid password, and the one after', () => {
    expect(run(1, 'abcdefgh').answer).toBe('abcdffaa');
    expect(run(2, 'abcdefgh').answer).toBe('abcdffbb');
    expect(run(1, 'ghijklmn').answer).toBe('ghjaabcc');
  });

  it('solves the example', () => {
    expect(run(1, example).answer).toBe('abcdffaa');
  });

  it('records a bounded number of steps and sums up the rest', () => {
    const { steps } = run(1, 'ghijklmn');
    expect(steps.length).toBeLessThan(2 * DETAIL_STEPS + 10);
    expect(steps.at(-1)!.line).toBe('done');
    const { steps: long } = run(2, 'zzzzzzzz');
    expect(long.length).toBeLessThan(2 * DETAIL_STEPS + 10);
    expect(long.some((s) => s.view.summary)).toBe(true);
  });

  it('ignores whitespace around the input and rejects anything but eight lowercase letters', () => {
    expect(run(1, ` ${example}\n`).answer).toBe(run(1, example).answer);
    for (const bad of ['', 'abc', 'abcdefghi', 'abcdefgH', 'abcdefg1']) {
      expect(() => run(1, bad)).toThrow('eight lowercase letters');
    }
  });
});
