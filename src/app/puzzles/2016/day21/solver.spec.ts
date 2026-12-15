import { Part } from '../../puzzle';
import { example } from './example';
import { parse, scramble, WORDS } from './solver';

function run(part: Part, input: string) {
  const solver = scramble(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2016 day 21', () => {
  it('solves the example', () => {
    expect([run(1, example).answer, run(2, example).answer]).toEqual(['bchdgafe', 'behadgfc']);
  });

  it('takes both ways through the rotation by a letter', () => {
    const indexes = (part: Part, line: string) =>
      run(part, example).steps.flatMap((s) => (s.line === line ? [s.vars] : []));
    expect(indexes(1, 'extra').length).toBeGreaterThan(0);
    expect(indexes(1, 'extra').length).toBeLessThan(indexes(1, 'based').length);
    const found = run(2, example).steps.flatMap(({ line, view }) =>
      line === 'found' ? [view.trial!.i >= 4] : [],
    );
    expect(new Set(found)).toEqual(new Set([true, false]));
  });

  it.each<[string, string]>([
    ['swap position 0 with position 7', 'ghbfaced'],
    ['swap letter d with letter g', 'ghbfaced'],
    ['rotate left 1 step', 'hbfacegd'],
    ['rotate right 3 steps', 'cegdhbfa'],
    ['rotate based on position of letter b', 'cegdhbfa'],
    ['rotate based on position of letter a', 'bfacegdh'],
    ['reverse positions 2 through 4', 'dhafbceg'],
    ['move position 6 to position 1', 'dehbfacg'],
  ])('applies %s', (instruction, answer) => {
    expect(run(1, `scramble: dhbfaceg\n${instruction}`).answer).toBe(answer);
  });

  it('undoes what it does, for random instructions and words', () => {
    let seed = 1;
    const random = (below: number) => (seed = (seed * 48271) % 2147483647) % below;
    for (let round = 0; round < 300; round++) {
      const pool = [...'zyxwvutsrqponmlkjihgfedcba'];
      const word = Array.from({ length: 8 }, () => pool.splice(random(pool.length), 1)[0]).join('');
      const lines = Array.from({ length: 1 + random(12) }, () => {
        const [x, y] = [random(8), random(8)];
        const [p, q] = [word[x], word[y]];
        return [
          `swap position ${x} with position ${y}`,
          `swap letter ${p} with letter ${q}`,
          `rotate ${x % 2 ? 'left' : 'right'} ${y} steps`,
          `rotate based on position of letter ${p}`,
          `reverse positions ${Math.min(x, y)} through ${Math.max(x, y)}`,
          `move position ${x} to position ${y}`,
        ][random(6)];
      }).join('\n');
      const scrambled = run(1, `scramble: ${word}\n${lines}`).answer;
      const input = `unscramble: ${scrambled}\n${lines}`;
      expect([input, run(2, input).answer]).toEqual([input, word]);
    }
  });

  it('uses the puzzle\'s words unless the input gives them', () => {
    const still = 'rotate left 0 steps';
    expect([run(1, still).answer, run(2, still).answer]).toEqual([WORDS[1], WORDS[2]]);
    const set = `scramble:  qrstuvwx\r\n\r\n ${still}\r\nunscramble: mnopqrst\r\n`;
    expect([run(1, set).answer, run(2, set).answer]).toEqual(['qrstuvwx', 'mnopqrst']);
    expect([parse(set, 1).given, parse(still, 1).given]).toEqual([true, false]);
  });

  it('starts from the real words when the paste has no setting lines', () => {
    const pasted = 'swap position 0 with position 1\nrotate left 1 step';
    expect([run(1, pasted).answer, run(2, pasted).answer]).toEqual(['acdefghb', 'fhbgdcea']);
    expect([WORDS[1], WORDS[2]]).toEqual(['abcdefgh', 'fbgdceah']);
  });

  const still = 'rotate left 0 steps\n';

  it.each<[string, string]>([
    ['', 'no instructions'],
    ['scramble: qrstuvwx', 'no instructions'],
    [`${still}spin`, 'Line 2 is not'],
    [`${still}swap position 0 with position 8`, 'Line 2 has a number above 7'],
    [`${still}rotate left 8 steps`, 'Line 2 has a number above 7'],
    [`${still}move position 9 to position 0`, 'Line 2 has'],
    [`${still}reverse positions 4 through 3`, 'Line 2 ends before'],
    [`${still}swap letter a with letter z`, 'Line 2 names "z"'],
    [`${still}rotate based on position of letter z`, 'Line 2 names "z"'],
    [`${still}scramble: qrstuvw`, 'Line 2 needs'],
    [`${still}scramble: qrstuvww`, 'Line 2 needs'],
    [`${still}unscramble: QRSTUVWX`, 'Line 2 needs'],
    [`${still}scramble: qrstuvwx\nscramble: qrstuvwx`, 'Line 3 gives'],
    [still.repeat(6000), 'characters'],
  ])('rejects bad input %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
