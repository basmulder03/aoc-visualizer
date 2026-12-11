import { day201501 } from '../puzzles/2015/day01';
import { BLOCK_SIZE, Session } from './session';

const { solve } = day201501.parts[1];

describe('Session', () => {
  const input = '(()'.repeat(2000);
  const all = [...solve(input)];

  it('knows the total and the answer up front', () => {
    const session = new Session(() => solve(input));
    expect(session.total).toBe(all.length);
    expect(session.answer).toBe(2000);
  });

  it('returns the same steps in any order', () => {
    const session = new Session(() => solve(input));
    const last = all.length - 1;
    for (const i of [0, last, 1, BLOCK_SIZE, BLOCK_SIZE - 1, 9000, 5, 9001, last, 0]) {
      expect(session.step(i)).toEqual(all[i]);
    }
  });

  it('returns blocks across boundaries, cut off at the end', () => {
    const session = new Session(() => solve(input));
    expect(session.steps(BLOCK_SIZE - 2, 5)).toEqual(all.slice(BLOCK_SIZE - 2, BLOCK_SIZE + 3));
    expect(session.steps(all.length - 2, 5)).toEqual(all.slice(-2));
    expect(session.steps(all.length, 5)).toEqual([]);
  });

  it('rejects steps outside the run', () => {
    const session = new Session(() => solve(input));
    for (const i of [-1, 0.5, all.length]) expect(() => session.step(i)).toThrow(RangeError);
  });

  it('handles a million characters, replaying rarely when stepping backwards', () => {
    let runs = 0;
    const session = new Session(() => {
      runs++;
      return solve('('.repeat(1_000_000));
    });
    expect(session.total).toBe(3_000_002);
    expect(session.answer).toBe(1_000_000);

    const last = session.total - 1;
    expect(session.step(last).view.floor).toBe(1_000_000);
    runs = 0;
    for (let i = last; i > last - 10 * BLOCK_SIZE; i--) session.step(i);
    expect(runs).toBeLessThanOrEqual(3);
  }, 30_000);
});
