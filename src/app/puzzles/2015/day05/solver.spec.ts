import { Part } from '../../puzzle';
import { example } from './example';
import { judge, parse } from './solver';

function run(part: Part, input: string) {
  const solver = judge(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 5', () => {
  it.each([
    ['aei' + 'tt', 1], // all rules met
    ['aaa', 1], // repeated vowels count
    ['aett', 0], // two vowels
    ['aeiou', 0], // no double
    ['aeettab', 0],
    ['aeettcd', 0],
    ['aeettpq', 0],
    ['aeettxy', 0],
    ['aeettba', 1], // only in that order
  ])('part 1 judges %j', (input, nice) => {
    expect(run(1, input).answer).toBe(nice);
  });

  it.each([
    ['abab' + 'a', 1],
    ['aaa', 0], // the two aa overlap
    ['aaaa', 1],
    ['xyx', 0], // no pair twice
    ['abcab', 0], // nothing repeats around one letter
    ['aaaxyx', 0], // overlapping pair, even with a repeat around one
    ['aabaa', 1],
  ])('part 2 judges %j', (input, nice) => {
    expect(run(2, input).answer).toBe(nice);
  });

  it('solves the example', () => {
    expect(run(1, example).answer).toBe(3);
    expect(run(2, example).answer).toBe(2);
  });

  it('keeps the first place of a pair, so a third copy counts', () => {
    const twice = run(2, 'aaaa').steps.filter(({ line }) => line === 'twice');
    expect(twice.map(({ view }) => [view.at, view.first, view.twice])).toEqual([
      [2, 1, undefined],
      [3, 1, 'aa'],
    ]);
  });

  it('does not carry anything over to the next string', () => {
    expect(run(1, 'aei\ntt').answer).toBe(0);
    expect(run(2, 'abxyx\nab').answer).toBe(0);
  });

  it('skips blank lines and accepts CRLF', () => {
    const input = '\r\naaa\r\n\r\n   \r\n  aaaa  \r\n';
    expect(parse(input).map(({ start, end }) => input.slice(start, end))).toEqual(['aaa', 'aaaa']);
    expect(run(1, input).answer).toBe(2);
    expect(run(2, input).answer).toBe(1);
    expect(run(1, '').answer).toBe(0);
  });

  it.each([1, 2] as const)('part %i handles a very long line in linear time', (part) => {
    let steps = 0;
    for (const _ of judge(part)('ab'.repeat(100_000))) steps++;
    expect(steps).toBeLessThan(1_000_000);
  });
});
