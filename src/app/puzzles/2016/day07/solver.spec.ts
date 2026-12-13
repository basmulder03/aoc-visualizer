import { Part } from '../../puzzle';
import { example } from './example';
import { addresses } from './solver';

function run(part: Part, input: string) {
  const solver = addresses(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2016 day 7', () => {
  it('solves both parts of the example', () => {
    expect(run(1, example).answer).toBe(2);
    expect(run(2, example).answer).toBe(3);
  });

  it.each([
    [1, 'kwwk[mm]z', 1],
    [1, 'kwwk[hvvh]z', 0],
    [1, 'vvvv', 0],
    [1, 'kw[x]wk', 0],
    [1, 'kww[k]', 0],
    [2, 'lol[olo]', 1],
    [2, '[olo]lol', 1],
    [2, 'lolo[olo]', 1],
    [2, 'zlol[lol]', 0],
    [2, 'lo[l]x[olo]', 0],
    [2, 'ooo[ooo]', 0],
  ] as const)('part %i counts %s as %i', (part, input, count) => {
    expect(run(part, input).answer).toBe(count);
  });

  it('ignores blank lines, CRLF and a trailing newline', () => {
    expect(run(1, '\r\nkwwk\r\n\r\nabcd\r\nxiix\r\n').answer).toBe(2);
  });

  it.each([
    ['', 'no addresses'],
    ['abc\naBc', 'Line 2 is not lowercase'],
    ['ab[cd', 'Line 1'],
    ['ab]cd', 'Line 1'],
    ['a[b[c]d]', 'Line 1'],
    ['a'.repeat(1_000_001), 'More than 1000000'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('shows every window of the first addresses, then one step for each', () => {
    const { steps } = run(1, Array(10).fill('kwwk').join('\n'));
    const first = steps.filter(({ view }) => view.number === 1).map(({ line }) => line);
    expect(first).toEqual(['read', 'window', 'outside', 'check', 'count']);
    expect(steps.filter(({ view }) => view.number === 9).map(({ line }) => line)).toEqual([
      'count',
    ]);
  });

  it('stays quick and short on a large input', () => {
    const line = 'abcdefgh'.repeat(10) + '[' + 'ijklmnop'.repeat(3) + ']' + 'qrstuvwx'.repeat(10);
    const { steps } = run(2, Array(2000).fill(line).join('\n'));
    expect(steps.length).toBeLessThan(4000);
  });
});
