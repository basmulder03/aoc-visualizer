import { example } from './example';
import { MAX_INPUT, checksumOf, dragon, parse } from './solver';

function run(solve: ReturnType<typeof checksumOf>, input: string) {
  const solver = solve(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** Independent: builds the data and halves it pair by pair. */
function naive(length: number, a: string) {
  let data = a;
  while (data.length < length) data += '0' + [...data].reverse().map((c) => (c === '1' ? '0' : '1')).join('');
  let sum = data.slice(0, length);
  while (sum.length % 2 === 0) sum = sum.replace(/../g, (pair) => (pair[0] === pair[1] ? '1' : '0'));
  return sum;
}

describe('2016 day 16', () => {
  it('knows the example', () => {
    expect(run(dragon(1), example).answer).toBe(naive(272, example));
    expect(run(dragon(1), example).answer).toBe('00110000100011100');
    expect(run(dragon(2), example).answer).toBe('11110110101111111');
  });

  it('counts a prefix by folding it back into the input', () => {
    const { steps, answer } = run(checksumOf(12), '110');
    expect(answer).toBe(naive(12, '110'));
    expect(steps.map((s) => s.line)).toEqual([
      'start',
      'call', 'fold', 'base', 'one',
      'call', 'fold', 'fold', 'base', 'zero',
      'call', 'fold', 'base', 'zero',
      'done',
    ]);
  });

  it('agrees with building the data, for every even length', () => {
    let seed = 16;
    const bit = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) >>> 31);
    for (let length = 2; length <= 600; length += 2) {
      const a = Array.from({ length: 1 + (length % 23) }, bit).join('');
      expect([length, a, run(checksumOf(length), a).answer]).toEqual([length, a, naive(length, a)]);
    }
  });

  it('takes few steps for the large disk', () => {
    expect(run(dragon(2), '1').steps.length).toBeLessThan(1000);
  });

  it.each([
    ['', 'no starting digits'],
    ['10\n01', 'Only the digits'],
    ['102', 'Only the digits'],
    ['1'.repeat(MAX_INPUT + 1), 'at most'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });
});
