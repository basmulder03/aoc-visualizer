import { Part } from '../../puzzle';
import { example } from './example';
import { hex, leadingZeros, md5 } from './md5';
import { isCheckpoint, mine } from './solver';

function digest(text: string) {
  const bytes = new TextEncoder().encode(text);
  const state = new Int32Array(4);
  md5(bytes, bytes.length, state);
  return hex(state);
}

function run(part: Part, input: string) {
  const solver = mine(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 4 MD5', () => {
  // The test suite of RFC 1321.
  it.each([
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    [
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      'd174ab98d277d9f5a5611c2c9f419d9f',
    ],
    ['1234567890'.repeat(8), '57edf4a22be3c955ac49da2e2107b67a'],
  ])('hashes %j', (text, expected) => {
    expect(digest(text)).toBe(expected);
  });

  // Where the padding spills into another block. Expected values from Node's `crypto`.
  it.each([
    [55, 'ef1772b6dff9a122358552954ad0df65'],
    [56, '3b0c8ac703f828b04c6c197006d17218'],
    [64, '014842d480b571495a4a0363793f7367'],
  ])('hashes %i bytes', (length, expected) => {
    expect(digest('a'.repeat(length))).toBe(expected);
  });

  it.each([
    ['', 0],
    ['a', 1],
  ])('counts the leading zeros of the digest of %j', (text, zeros) => {
    const state = new Int32Array(4);
    md5(new TextEncoder().encode(text), text.length, state);
    expect(leadingZeros(state)).toBe(zeros);
  });
});

describe('2015 day 4', () => {
  const one = run(1, example);
  const two = run(2, `  ${example}\r\n`);

  it('solves both parts of the example, ignoring surrounding whitespace', () => {
    expect(one.answer).toBe(41442);
    expect(two.answer).toBe(96585);
    expect(digest(`${example}41442`)).toMatch(/^00000[^0]/);
    expect(digest(`${example}96585`)).toMatch(/^000000/);
  });

  it('accepts a key of 64 bytes, not counting surrounding whitespace', () => {
    expect(mine(1)(`  ${'k'.repeat(64)}\n`).next().value).toMatchObject({ line: 'start' });
  });

  it.each([
    ['k'.repeat(65), 65],
    ['é'.repeat(33), 66],
  ])('rejects a longer key before the first step: %j', (key, bytes) => {
    expect(() => mine(1)(key).next()).toThrow(`${bytes} bytes long, but at most 64`);
  });

  it('shows every stage of the first attempts', () => {
    expect(one.steps.slice(0, 4).map(({ line }) => line)).toEqual(['start', 'next', 'hash', 'count']);
    expect(one.steps[1].view).toMatchObject({ n: 1, digest: undefined });
    expect(one.steps[2].view).toMatchObject({ n: 1, digest: digest(`${example}1`) });
  });

  it('then skips attempts, saying how many, with the real digest at every stop', () => {
    let previous = 0;
    for (const { view } of two.steps) {
      if (view.n !== previous) expect(view.skipped).toBe(view.n - previous - 1);
      previous = view.n;
      if (view.digest) expect(view.digest).toBe(digest(`${example}${view.n}`));
    }
    expect(two.steps.length).toBeLessThan(1100);
  });

  it('stops at each new best and ends on the hit', () => {
    const bests = two.steps.filter(({ line }) => line === 'best').map(({ view }) => view.best);
    expect(bests).toEqual([...new Set(bests)].sort((a, b) => a - b));
    expect(bests.at(-1)).toBe(5);
    expect(two.steps.at(-1)).toMatchObject({ line: 'done', view: { n: 96585, zeros: 6, best: 6 } });
  });

  it('has under 3000 checkpoints in ten million attempts', () => {
    let checkpoints = 0;
    for (let n = 1; n <= 10_000_000; n++) if (isCheckpoint(n)) checkpoints++;
    expect(checkpoints).toBeLessThan(2600);
  });
});
