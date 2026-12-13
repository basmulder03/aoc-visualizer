import { Part } from '../../puzzle';
import { example } from './example';
import { hex, md5 } from '../../../shared/algorithms/md5';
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
