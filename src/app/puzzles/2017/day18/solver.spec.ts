import { Part } from '../../puzzle';
import { example } from './example';
import { duet, MAX_LINES, MAX_RUN } from './solver';

function run(part: Part, input: string) {
  const solver = duet(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const lines = (...rows: string[]) => rows.join('\n');

/** Made-up programs. Where the other (Python) solution finishes, its answers are the ones given, except that
 * it returns the last sound where nothing is recovered, which we call null. */
const programs: [string, string, number | null, number][] = [
  ['recover', lines('set a 4', 'snd a', 'mul a 2', 'add a -1', 'snd a', 'set b 0', 'rcv b', 'rcv a', 'jgz a -6'), 7, 3],
  ['deadlock', lines('rcv a', 'snd 5'), null, 0],
  ['ping-pong', lines('set a 3', 'add a p', 'snd a', 'rcv b', 'add b 10', 'snd b', 'rcv c', 'mul c 2', 'snd c', 'rcv d', 'rcv e'), null, 3],
  ['number first', lines('jgz 1 2', 'snd 99', 'snd 5', 'jgz -1 4', 'jgz 0 -2', 'rcv a', 'rcv b'), null, 1],
  [
    'mod and mul loop',
    lines('set i 2000', 'set a 1', 'mul a 7', 'add a p', 'mod a 10007', 'snd a', 'rcv b', 'add i -1', 'jgz i -6', 'snd i', 'rcv z', 'rcv z'),
    null,
    2001,
  ],
  // The other solution never stops when a program ends, so these are worked out by hand.
  ['both end', lines('snd 1', 'snd 2', 'rcv a', 'rcv b', 'add a b', 'snd a'), null, 3],
  ['one ends', lines('set a 7', 'snd a', 'rcv a', 'snd a'), 7, 2],
];

/** Each program sends 100 values, takes 100, and does that 500 times: 50 000 values each way. */
const exchange = lines(
  ...['set o 500', 'set j 100', 'add a 7', 'mul a 31', 'mod a 1000003', 'snd a', 'add j -1', 'jgz j -5'],
  ...['set j 100', 'rcv b', 'add j -1', 'jgz j -2', 'set j 100', 'add o -1', 'jgz o -13'],
);

describe('2017 day 18', () => {
  it.each(programs)('solves %s', (_name, input, one, two) => {
    expect(run(1, input).answer).toBe(one);
    expect(run(2, input).answer).toBe(two);
  });

  it('solves the example', () => {
    expect(run(1, example).answer).toBe(4);
    expect(run(2, example).answer).toBe(5);
  });

  it('keeps the order of the queue and runs one program until it waits', () => {
    // p0 sends 1, 2, 3 and then waits; p1 reads them in order and sends back the sum of the first two.
    const input = lines('jgz p 5', 'snd 1', 'snd 2', 'snd 3', 'jgz 1 5', 'rcv a', 'rcv b', 'rcv c', 'mul b 100', 'add a b', 'snd a', 'rcv d');
    expect(run(2, input).answer).toBe(1);
  });

  it('handles the real size quickly, with few steps', { timeout: 10_000 }, () => {
    const start = performance.now();
    const part2 = run(2, exchange);
    expect(performance.now() - start).toBeLessThan(3000);
    expect(part2.answer).toBe(50_000);
    expect(part2.steps.length).toBeLessThan(3000);
    expect(run(1, exchange).steps.length).toBeLessThan(3000);
  });

  it('says what is wrong with the input', () => {
    expect(() => run(1, '')).toThrow('one instruction per line');
    expect(() => run(1, 'snd a\n\nfoo a')).toThrow('Line 3: unknown instruction');
    expect(() => run(1, 'snd')).toThrow('Line 1: snd takes 1 operand');
    expect(() => run(1, 'set a')).toThrow('Line 1: set takes 2');
    expect(() => run(1, 'snd a b')).toThrow('Line 1');
    expect(() => run(1, 'snd a\nset a A')).toThrow('Line 2: "A" is not a register');
    expect(() => run(1, 'set 3 4')).toThrow('Line 1: set needs a register first');
    expect(() => run(2, 'rcv 3')).toThrow('rcv needs a register first');
    expect(() => run(1, 'mod a 0')).toThrow('Line 1: mod needs');
    expect(() => run(1, 'set a -3\nmod a 5')).toThrow('Line 2: mod needs');
    expect(() => run(1, 'set a 3\nmod a -5')).toThrow('Line 2: mod needs');
    expect(() => run(1, 'rcv 1')).toThrow('before any sound');
    expect(() => run(1, 'set a 99999999999999999')).toThrow('Line 1');
    expect(() => run(1, 'set a 3000000000\nmul a a\nmul a a')).toThrow('Line 2: a value leaves');
    expect(() => run(1, 'jgz 1 0')).toThrow('runs too long');
    expect(() => run(2, 'rcv a\n'.repeat(MAX_LINES + 1))).toThrow('too long');
    expect(MAX_RUN).toBe(20_000_000);
  });
});
