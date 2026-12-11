import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_GUESTS, seating } from './solver';

function run(part: Part, input: string) {
  const solver = seating(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const line = (a: string, value: number, b: string) =>
  `${a} would ${value < 0 ? 'lose' : 'gain'} ${Math.abs(value)} happiness units by sitting next to ${b}.`;

/** Every guest likes every other 1, so any seating of `n` guests totals `2n`. */
function complete(n: number): string {
  const names = [...'abcdefghijklmnop'].slice(0, n);
  return names.flatMap((a) => names.filter((b) => b !== a).map((b) => line(a, 1, b))).join('\n');
}

/** A port of the reference: fix the first guest, try every order of the rest, add up both neighbours. */
function brute(part: Part, input: string): number {
  const h = new Map<string, number>();
  const names: string[] = [];
  for (const text of input.split('\n').filter(Boolean)) {
    const [, a, sign, value, b] = /^(\w+) would (gain|lose) (\d+) happiness units by sitting next to (\w+)\.$/.exec(text)!;
    for (const name of [a, b]) if (!names.includes(name)) names.push(name);
    h.set(`${a},${b}`, (sign === 'gain' ? 1 : -1) * Number(value));
  }
  if (part === 2) names.push('Me');
  const total = (p: string[]) =>
    p.reduce((sum, a, i) => {
      const left = p[(i + p.length - 1) % p.length];
      const right = p[(i + 1) % p.length];
      return sum + (h.get(`${a},${left}`) ?? 0) + (h.get(`${a},${right}`) ?? 0);
    }, 0);
  const orders = (rest: string[]): string[][] =>
    rest.length <= 1
      ? [rest]
      : rest.flatMap((x, i) => orders([...rest.slice(0, i), ...rest.slice(i + 1)]).map((o) => [x, ...o]));
  return Math.max(...orders(names.slice(1)).map((o) => total([names[0], ...o])));
}

/** A small seeded generator, so that failures can be repeated. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

describe('2015 day 13', () => {
  it('solves both parts of the example', () => {
    // Together: A-B 14, A-C 1, A-D 10, B-C 7, B-D 3, C-D 9. The best circle is A-B-C-D (14+7+9+10).
    expect(run(1, example).answer).toBe(40);
    // Me joins for 0 and sits between the two guests whose pair is worth least (B and C, 7): B-A-D-C = 14+10+9.
    expect(run(2, example).answer).toBe(33);
  });

  it('seats the best circle and Me where it costs least', () => {
    expect(run(1, example).steps.at(-1)!.view.answer).toEqual({ seats: [0, 3, 2, 1], total: 40 });
    const { seats } = run(2, example).steps.at(-1)!.view.answer!;
    expect(seats).toHaveLength(5);
    const me = seats.indexOf(4);
    expect([seats.at(me - 1), seats.at((me + 1) % 5)].sort()).toEqual([1, 2]);
  });

  it('counts a pair twice when there are two guests, and tolerates spacing and blank lines', () => {
    const input = ` ${line('A', 5, 'B')}\r\n\r\n${line('B', -2, 'A')}\r\n`.replace('would gain', 'would  gain');
    expect(run(1, input).answer).toBe(6);
    // With Me: A-B-Me circle, A-B once, B-Me and Me-A are 0.
    expect(run(2, input).answer).toBe(3);
  });

  it('counts a missing pair as 0', () => {
    const input = line('A', 4, 'B');
    expect(run(1, input).answer).toBe(8);
  });

  it('shows only what is known so far', () => {
    const { steps } = run(1, example);
    expect(steps[0]).toMatchObject({ line: 'start', view: { best: [undefined, 14, 1, 10] } });
    expect(steps[1]).toMatchObject({ line: 'try', vars: { S: 'BC', c: 'B', p: 'C', t: 8 } });
    expect(steps[1].view.best).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('adds Me as a step of part 2 only', () => {
    expect(run(2, example).steps[0]).toMatchObject({ line: 'me', view: { guests: ['Alma', 'Bram', 'Cora', 'Dane', 'Me'] } });
    expect(run(1, example).steps[0].line).toBe('start');
  });

  it('agrees with trying every seating on random inputs', () => {
    const next = random(13);
    for (let round = 0; round < 60; round++) {
      const n = 2 + (round % 6);
      const names = [...'ABCDEFG'].slice(0, n);
      const lines = names.flatMap((a) =>
        names
          .filter((b) => b !== a && next() < 0.8)
          .map((b) => line(a, Math.floor(next() * 41) - 20, b)),
      );
      if (!lines.length) continue;
      const input = lines.join('\n');
      for (const part of [1, 2] as const) {
        expect(run(part, input).answer, `part ${part} of\n${input}`).toBe(brute(part, input));
      }
    }
  });

  it.each([
    ['', 'The input has no feelings'],
    ['A would gain 5 happiness units by sitting next to B', 'Line 1 is not a feeling about another guest'],
    ['\nA would win 5 happiness units by sitting next to B.', 'Line 2 is not a feeling'],
    ['A would gain 5 happiness units by sitting next to A.', 'Line 1 is not a feeling'],
    ['A would lose -5 happiness units by sitting next to B.', 'Line 1 is not a feeling'],
    ['A would gain 1234567 happiness units by sitting next to B.', 'Line 1 is not a feeling'],
    [`${line('A', 5, 'B')}\n${line('A', 6, 'B')}`, 'Line 2 gives a feeling a second time'],
    [complete(MAX_GUESTS + 1), 'Too many guests: at most 12'],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('solves as many guests as it allows, counting Me in part 2', () => {
    expect(run(1, complete(MAX_GUESTS)).answer).toBe(2 * MAX_GUESTS);
    expect(run(2, complete(MAX_GUESTS - 1)).answer).toBe(2 * (MAX_GUESTS - 2));
    expect(() => run(2, complete(MAX_GUESTS))).toThrow('Too many guests: at most 12 can be solved here, counting Me');
  });
});
