import { hex, md5 } from '../../../shared/algorithms/md5';
import { MAX_PASSCODE, longest, parse, shortest, vault } from './solver';

const sample = 'kelp';

function run(solve: ReturnType<typeof shortest>, input: string) {
  const solver = solve(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** Independent: every path to the vault, each hashed from scratch. */
function every(passcode: string) {
  const state = new Int32Array(4);
  const found: string[] = [];
  const walk = (path: string, x: number, y: number) => {
    if (x === 3 && y === 3) {
      found.push(path);
      return;
    }
    const bytes = new TextEncoder().encode(passcode + path);
    md5(bytes, bytes.length, state);
    const digits = hex(state);
    [['U', 0, -1], ['D', 0, 1], ['L', -1, 0], ['R', 1, 0]].forEach(([move, dx, dy], door) => {
      const nx = x + Number(dx);
      const ny = y + Number(dy);
      if ('bcdef'.includes(digits[door]) && nx >= 0 && ny >= 0 && nx < 4 && ny < 4) walk(path + move, nx, ny);
    });
  };
  walk('', 0, 0);
  return found.map((path) => path.length).sort((a, b) => a - b);
}

describe('2016 day 17', () => {
  // Answers checked against a separate implementation.
  it.each([
    [sample, 'RRDLUDRRDLRD', 258],
    ['nettle', 'DDRRUDURLLRUDDDR', 20],
    ['vault29', 'RRDDDR', 20],
  ])('solves %j', (passcode, path, length) => {
    expect(run(vault(1), passcode).answer).toBe(path);
    expect(run(vault(2), passcode).answer).toBe(length);
  });

  it('agrees with hashing every path from scratch', () => {
    for (const passcode of [sample, 'lemon', 'vault23', 'teapot', 'x'.repeat(MAX_PASSCODE)]) {
      const lengths = every(passcode);
      const first = run(vault(1), passcode).answer;
      expect(typeof first === 'string' ? first.length : first).toBe(lengths[0] ?? null);
      expect(run(vault(2), passcode).answer).toBe(lengths.at(-1) ?? null);
    }
  });

  it('says when no path reaches the vault', () => {
    for (const part of [1, 2] as const) {
      const { steps, answer } = run(vault(part), 'teapot');
      expect(answer).toBeNull();
      expect(steps.at(-1)!.line).toBe('none');
    }
  });

  it('ends part 2 on the longest path, with few enough steps to watch', () => {
    const { steps } = run(vault(2), sample);
    expect(steps.at(-1)!.view).toMatchObject({ x: 3, y: 3, length: 258 });
    expect(steps.at(-1)!.view.tail.endsWith('D') || steps.at(-1)!.view.tail.endsWith('R')).toBe(true);
    expect(steps.length).toBeLessThan(2000);
  });

  it('gives up on a passcode with too many paths', () => {
    expect(() => run(shortest(5), sample)).toThrow('Gave up after 5 rooms');
    expect(() => run(longest(5), sample)).toThrow('Gave up after 5 rooms');
  });

  it.each([
    ['', 'empty'],
    ['two words', 'single word'],
    ['x'.repeat(MAX_PASSCODE + 1), 'at most'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });
});
