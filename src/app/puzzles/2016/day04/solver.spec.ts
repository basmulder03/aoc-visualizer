import { Part } from '../../puzzle';
import { example } from './example';
import { rooms, shift } from './solver';

function run(part: Part, input: string) {
  const solver = rooms(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2016 day 4', () => {
  it('solves both parts of the example', () => {
    // Worked out with a separate implementation.
    expect(run(1, example).answer).toBe(2114);
    expect(run(2, example).answer).toBe(620);
  });

  it('breaks ties alphabetically', () => {
    expect(run(1, 'fedcba-7[abcde]').answer).toBe(7);
    expect(run(1, 'fedcba-7[fedcb]').answer).toBe(0);
    expect(run(1, 'zz-yy-a-b-c-d-9[yzabc]').answer).toBe(9);
  });

  it('wraps round the alphabet', () => {
    expect(shift('az-za', 1)).toBe('ba ab');
    expect(shift('az', 26 * 40)).toBe('az');
  });

  it('passes over a decoy that decrypts to the north', () => {
    expect(run(2, 'north-26[zzzzz]\nnorth-52[hnort]').answer).toBe(52);
  });

  it('has no part 2 answer without a real room of the north', () => {
    const { steps, answer } = run(2, 'north-26[zzzzz]\nabcde-1[abcde]');
    expect(answer).toBeNull();
    expect(steps.at(-1)!.line).toBe('none');
  });

  it('agrees with a plain count on random rooms', () => {
    let seed = 1;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 500; round++) {
      const letters = Array.from({ length: 5 + random(12) }, () => 'abcdefg'[random(7)]);
      const sector = 100 + random(900);
      const top = [...'abcdefg']
        .map((c) => ({ c, n: letters.filter((l) => l === c).length }))
        .filter(({ n }) => n)
        .sort((x, y) => y.n - x.n)
        .map(({ c }) => c)
        .slice(0, 5);
      const real = top.length === 5 && random(2) === 0;
      const checksum = real ? top.join('') : 'zzzzz';
      const input = `${letters.join('')}-${sector}[${checksum}]`;
      expect(run(1, input).answer).toBe(real ? sector : 0);
    }
  });

  it('ignores blank lines and surrounding whitespace', () => {
    expect(run(1, '\r\n abcde-3[abcde] \r\nabcde-4[abcde]\r\n\r\n').answer).toBe(7);
  });

  it.each([
    ['', 'no rooms'],
    ['abcde-3[abcde]\nabcde[abcde]', 'Line 2 is not a room'],
    ['abcde-3[abcd]', 'Line 1 is not a room'],
    ['Abcde-3[abcde]', 'Line 1 is not a room'],
    ['a--b-3[abcde]', 'Line 1 is not a room'],
    [`${'a'.repeat(101)}-3[abcde]`, 'Line 1 is not a room'],
    ['a'.repeat(100_001), 'More than 100000'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('reports the state after each line of pseudocode', () => {
    const input = 'abcde-3[abcde]\nabcde-4[zzzzz]';
    expect(run(1, input).steps.map(({ line }) => line)).toEqual([
      'start', 'tally', 'check', 'add', 'tally', 'check', 'done',
    ]);
    expect(run(2, input).steps.map(({ line }) => line)).toEqual([
      'start', 'check', 'decrypt', 'check', 'none',
    ]);
  });
});
