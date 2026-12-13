import { hex, md5 } from '../../../shared/algorithms/md5';
import { Part } from '../../puzzle';
import { example } from './example';
import { door } from './solver';

function digest(text: string) {
  const bytes = new TextEncoder().encode(text);
  const state = new Int32Array(4);
  md5(bytes, bytes.length, state);
  return hex(state);
}

function run(part: Part, input: string) {
  const solver = door(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2016 day 5', () => {
  const one = run(1, example);
  const two = run(2, `  ${example}\r\n`);

  it('solves both parts of the example, ignoring surrounding whitespace', () => {
    // Worked out with a separate implementation.
    expect(one.answer).toBe('10d50f43');
    expect(two.answer).toBe('053480cc');
  });

  it('shows every stage of the first attempts, starting at index 0', () => {
    expect(one.steps.slice(0, 5).map(({ line }) => line)).toEqual([
      'start', 'next', 'hash', 'check', 'next',
    ]);
    expect(one.steps[1].view).toMatchObject({ n: 0, digest: undefined });
    expect(one.steps[2].view).toMatchObject({ n: 0, digest: digest(`${example}0`) });
  });

  it('then skips attempts, saying how many, with the real digest at every stop', () => {
    let previous = 0;
    for (const { view } of two.steps) {
      if (view.n !== previous) expect(view.skipped).toBe(view.n - previous - 1);
      previous = view.n;
      if (view.digest) expect(view.digest).toBe(digest(`${example}${view.n}`));
    }
    expect(two.steps.length).toBeLessThan(2000);
  });

  it('takes the sixth digit of each hit in turn in part 1', () => {
    const taken = one.steps.filter(({ line }) => line === 'take').map(({ view }) => view);
    expect(taken.map((v) => v.digest!.slice(0, 5))).toEqual(Array(8).fill('00000'));
    expect(taken.map((v) => v.digest![5]).join('')).toBe(one.answer);
  });

  it('keeps the first character of each place and ignores the rest in part 2', () => {
    const password = [...'________'];
    let ignored = 0;
    for (const { line, view } of two.steps) {
      if (line !== 'place') continue;
      const [place, c] = [parseInt(view.digest![5], 16), view.digest![6]];
      expect(view.taken).toBe(password[place] === '_');
      if (view.taken) password[place] = c;
      else ignored++;
    }
    expect(password.join('')).toBe(two.answer);
    expect(ignored).toBeGreaterThan(0);
    expect(two.steps.at(-1)).toMatchObject({ line: 'done', view: { password: two.answer } });
  });

  it('rejects a door ID too long for one block, before the first step', () => {
    expect(door(1)(`  ${'k'.repeat(40)}\n`).next().value).toMatchObject({ line: 'start' });
    expect(() => door(1)('é'.repeat(21)).next()).toThrow('42 bytes long, but at most 40');
  });
});
