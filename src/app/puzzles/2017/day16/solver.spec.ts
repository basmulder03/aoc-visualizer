import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_MOVES, PROGRAMS, promenade } from './solver';

function run(part: Part, input: string, dances?: number) {
  const solver = promenade(part, dances)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The plain way: every dance, move by move, on a string. */
function reference(input: string, dances: number): string {
  let line = PROGRAMS;
  for (let d = 0; d < dances; d++) {
    for (const move of input.split(',')) {
      const [a, b] = move.slice(1).split('/');
      const chars = [...line];
      if (move[0] === 's') line = line.slice(line.length - Number(a)) + line.slice(0, line.length - Number(a));
      else if (move[0] === 'x') {
        [chars[+a], chars[+b]] = [chars[+b], chars[+a]];
        line = chars.join('');
      } else line = [...line].map((c) => (c === a ? b : c === b ? a : c)).join('');
    }
  }
  return line;
}

/** A made-up dance of `count` random moves, from a small generator so that it is repeatable. */
function random(count: number, seed: number): string {
  let s = seed;
  const next = (n: number) => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), s % n);
  return Array.from({ length: count }, () => {
    const kind = next(3);
    if (kind === 0) return `s${next(17)}`;
    if (kind === 1) return `x${next(16)}/${next(16)}`;
    return `p${PROGRAMS[next(16)]}/${PROGRAMS[next(16)]}`;
  }).join(',');
}

describe('2017 day 16', () => {
  /** Made-up dances, answers from an independent Python solution (the last three have cycles of 2310, 1260 and 30). */
  it.each([
    ['s0', PROGRAMS, PROGRAMS],
    ['x1/1,pc/c,s16', PROGRAMS, PROGRAMS],
    ['s0',
     'abcdefghijklmnop', 'abcdefghijklmnop'],
    ['x1/1,pc/c,s16',
     'abcdefghijklmnop', 'abcdefghijklmnop'],
    ['x15/15,x13/7,x0/13',
     'hbcdefgnijklmaop', 'hbcdefgnijklmaop'],
    ['pi/h,ph/a,x9/10,pe/j,s7',
     'kelmnophbcdjfgia', 'ijlknmpobchedgfa'],
    ['pi/a,s0,x14/9,s9,x8/13,s11,x13/5,pj/b',
     'mnbeiocdpfghajkl', 'abkdecohigflmnjp'],
    ['x2/0,pl/h,x4/9,x10/14,x2/5,pp/a,x15/0,x3/14,pc/p,pa/e,ph/m,x1/1',
     'ebfkjcgliaomhndp', 'abckefglijomhndp'],
    ['pm/k,x2/7,x3/2,pd/h,s12,pb/d,pb/m,s8,s5,pa/h,ph/d,s4,x12/13,s12,x14/14,x1/1,s6,x8/12,s6,s13',
     'odphamefgcinblkj', 'oapbdfehgcilknmj'],
    ['pd/j,s14,x4/12,s4,s12,x7/12,s11,pp/f,x6/13,s15,x9/3,s9,pp/h,pp/g,po/e,x2/3,pk/b,x2/15,pb/k,pf/d,pl/m,x12/2,s6,x6/0,pa/h,x12/6,s8,pa/m,pb/e,ph/g,pi/a,pg/p,pp/l,s14,pf/d,s0,s11,pj/d,s1,s3',
     'ngbhafkjpocmleid', 'lecdomghajkipnbf'],
    ['pi/d,pm/l,pn/n,po/f,pg/l,x13/4,s7,s8,pm/d,s14,s0,s5,x1/4,pk/o,pb/n,pe/f,x6/0,s16,s9,x6/9,pf/d,pp/l,x7/12,pn/p,pb/b,pj/j,pk/n,x11/5,s1,x9/1',
     'edkhmjabpnfcogli', 'molpdfcebjignhak'],
    ['s7,s15,pm/o,po/d,s14,pb/l,s8,pe/m,x0/2,x8/12,s14,x2/0,pg/a,pg/n,x0/7,x9/13,pd/h,pb/e,x6/15,s6,x9/1,s8,pi/p,ph/d,pb/l,x0/8,s16,s13,pp/e,pa/f',
     'paelomjcifnghdbk', 'obpmifgcljanhedk'],
    ['s9,x9/6,x15/15,pp/k,s4',
     'defghijplmaoknbc', 'ocdbfgeijhlmknpa'],
  ])('agrees with the other solution on %s', (input, one, two) => {
    expect(run(1, input).answer).toBe(one);
    expect(run(2, input).answer).toBe(two);
  });

  it('solves the example', () => {
    expect(run(1, example).answer).toBe('bngjclfmoapikdeh');
    expect(run(2, example).answer).toBe('jpclneghaidkmfbo');
  });

  it('reads the example, spaces and a newline at the end', () => {
    expect(run(1, `${example}\n`).answer).toBe(run(1, example).answer);
    expect(run(2, ' s1 , x0/1\n').answer).toBe(run(2, 's1,x0/1').answer);
  });

  it('does what the three kinds of move say', () => {
    expect(run(1, 's3').answer).toBe('nopabcdefghijklm');
    expect(run(1, 'x0/15').answer).toBe('pbcdefghijklmnoa');
    expect(run(1, 'pa/p').answer).toBe('pbcdefghijklmnoa');
    expect(run(1, 'x0/15,s1,pa/c').answer).toBe('cpbadefghijklmno');
  });

  it('agrees with dancing every dance for small numbers of dances', () => {
    for (const [count, seed, dances] of [[10, 1, 1], [10, 1, 7], [25, 2, 100], [5, 3, 333], [40, 4, 1000]]) {
      const input = random(count, seed);
      expect(run(2, input, dances).answer).toBe(reference(input, dances));
    }
  });

  it('finds the cycle and jumps over the rest', () => {
    const { steps } = run(2, example);
    const jump = steps.find((s) => s.line === 'jump')!.view;
    expect(jump.cycle).toBeGreaterThan(0);
    expect(jump.left).toBe((1_000_000_000 - jump.dances) % jump.cycle);
    expect(steps.at(-1)!.view.dances).toBe(jump.dances + jump.left);
  });

  it('copes with a cycle of one', () => {
    const { steps } = run(2, 's0');
    expect(steps.find((s) => s.line === 'cycle')!.view.cycle).toBe(1);
  });

  it('handles a dance of real size, with a modest number of steps', { timeout: 15_000 }, () => {
    const input = random(10_000, 99);
    expect(run(1, input).answer).toBe(reference(input, 1));
    const start = performance.now();
    const part2 = run(2, input);
    expect(part2.answer).toHaveLength(16);
    expect([...part2.answer as string].sort().join('')).toBe(PROGRAMS);
    expect(performance.now() - start).toBeLessThan(5000);
    expect(run(1, input).steps.length).toBeLessThan(400);
    expect(part2.steps.length).toBeLessThan(3000);
  });

  it('refers to lines of the pseudocode that exist', () => {
    const lines = (part: Part) => new Set(run(part, example).steps.map((s) => s.line));
    expect(lines(1)).toEqual(new Set(['start', 'spin', 'exchange', 'partner', 'done']));
    expect(lines(2)).toEqual(
      new Set(['start', 'check', 'remember', 'dance', 'cycle', 'jump', 'finish', 'done']),
    );
  });

  it('says what is wrong with the input', () => {
    expect(() => run(1, '')).toThrow('no dance moves');
    expect(() => run(1, 's1,q2')).toThrow('Move 2 ("q2") is not a spin');
    expect(() => run(1, 's17')).toThrow('from 0 to 16');
    expect(() => run(1, 'x3/16')).toThrow('from 0 to 15');
    expect(() => run(1, 'pa/q')).toThrow('named a to p');
    expect(() => run(1, 's1,,s2')).toThrow('Move 2 ("")');
    expect(() => run(1, Array(MAX_MOVES + 1).fill('s1').join(','))).toThrow('more than');
    expect(run(1, Array(MAX_MOVES).fill('s16').join(',')).answer).toBe(PROGRAMS);
  });
});
