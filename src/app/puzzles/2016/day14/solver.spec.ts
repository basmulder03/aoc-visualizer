import { hex, md5 } from '../../../shared/algorithms/md5';
import { Part } from '../../puzzle';
import { AHEAD, KEYS, MAX_SALT, PROGRESS, oneTimePad, parse } from './solver';

function run(part: Part, salt: string) {
  const solver = oneTimePad(part)(salt);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The digest by way of strings and the shared `md5`, to check the fast way. */
function digest(text: string, extra: number) {
  const state = new Int32Array(4);
  for (let i = 0; i <= extra; i++) {
    const bytes = new TextEncoder().encode(text);
    md5(bytes, bytes.length, state);
    text = hex(state);
  }
  return text;
}

function check(part: Part, salt: string, expected: number) {
  const { steps, answer } = run(part, salt);
  expect(answer).toBe(expected);

  const found = steps.filter((s) => s.line === 'key');
  expect(found.length).toBe(KEYS);
  expect(steps.at(-1)).toMatchObject({ line: 'done', view: { index: expected } });
  expect(steps.at(-1)!.view.keys.map((k) => k.index)).toEqual(found.map((s) => s.view.index));
  for (const { view } of found) {
    const { index, candidate, confirm } = view;
    expect(candidate!.digest.match(/(.)\1\1/)![1]).toBe(candidate!.char);
    expect(confirm!.digest).toContain(candidate!.char.repeat(5));
    expect(confirm!.index).toBeGreaterThan(index);
    expect(confirm!.index).toBeLessThanOrEqual(index + AHEAD);
  }

  const { index, candidate, confirm } = found[0].view;
  const extra = part === 1 ? 0 : 2016;
  expect(candidate!.digest).toBe(digest(salt + index, extra));
  expect(confirm!.digest).toBe(digest(salt + confirm!.index, extra));

  // One step for each candidate and each stretch of hashing, not one for each hash.
  const progress = steps.filter((s) => s.line === 'hash');
  expect(progress.length).toBe(Math.floor((expected + AHEAD) / PROGRESS) + 1);
  expect(steps.length).toBeLessThan(expected / 4);
}

// The expected indexes agree with a separate solution in Python.
describe('2016 day 14', () => {
  it.each([
    ['lantern', 34666],
    ['quibble', 23980],
    ['marmalade', 23257],
  ])('finds the 64th key for the salt %j', (salt, expected) => {
    check(1, salt, expected);
  }, 30_000);

  it('finds the 64th key with stretched hashes', () => {
    check(2, 'lantern', 14501);
  }, 60_000); // Over 30 million hashes, about 5 s.

  it('trims the salt', () => {
    expect(parse(' lantern\n')).toBe('lantern');
  });

  it.each([
    ['  \n', 'empty'],
    ['two words', 'single word'],
    ['a'.repeat(MAX_SALT + 1), 'at most'],
  ])('rejects %j', (input, message) => {
    expect(() => parse(input)).toThrow(message);
  });
});
