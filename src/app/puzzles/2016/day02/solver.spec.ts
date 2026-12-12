import { Part } from '../../puzzle';
import { example } from './example';
import { keypad, press } from './solver';

function run(part: Part, input: string) {
  const solver = press(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The keypads written out, with a border of dots, to check the generated ones against. */
const DRAWN = {
  1: ['.....', '.123.', '.456.', '.789.', '.....'],
  2: ['.......', '...1...', '..234..', '.56789.', '..ABC..', '...D...', '.......'],
};

function byDrawing(part: Part, input: string): string {
  const pad = DRAWN[part];
  let row = pad.findIndex((r) => r.includes('5'));
  let column = pad[row].indexOf('5');
  return input
    .split('\n')
    .map((line) => {
      for (const move of line) {
        const r = row + (move === 'D' ? 1 : move === 'U' ? -1 : 0);
        const c = column + (move === 'R' ? 1 : move === 'L' ? -1 : 0);
        if (pad[r][c] !== '.') [row, column] = [r, c];
      }
      return pad[row][column];
    })
    .join('');
}

describe('2016 day 2', () => {
  it('generates both keypads from their shape', () => {
    expect(keypad(1).keys.join('')).toBe('123456789');
    expect(keypad(2).keys.join('')).toBe('  1   234 56789 ABC   D  ');
  });

  // Worked out with a separate implementation.
  it.each([
    [example, '56585', '63CD7'],
    ['U', '2', '5'],
    ['LLLLL', '4', '5'],
    ['RRRRR\nDDDDD', '69', '99'],
  ])('solves both parts of %j', (input, square, diamond) => {
    expect(run(1, input).answer).toBe(square);
    expect(run(2, input).answer).toBe(diamond);
  });

  it('agrees with keypads drawn by hand on random moves', () => {
    let seed = 1;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 500; round++) {
      const input = Array.from({ length: 1 + random(5) }, () =>
        Array.from({ length: 1 + random(30) }, () => 'UDLR'[random(4)]).join(''),
      ).join('\n');
      for (const part of [1, 2] as const) {
        expect(run(part, input).answer).toBe(byDrawing(part, input));
      }
    }
  });

  it('ignores blank lines and spaces around a line', () => {
    expect(run(1, '\r\n U \r\n\r\nL\r\n').answer).toBe('21');
  });

  it.each([
    ['', 'no moves'],
    [' \n ', 'no moves'],
    ['UD\nUX', 'Line 2 has "X"'],
    ['U D', 'Line 1 has " "'],
    ['u', 'Line 1 has "u"'],
    ['U'.repeat(100_001), 'More than 100000'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('reports the state after each line of pseudocode', () => {
    const { steps } = run(1, 'UU');
    expect(steps.map(({ line }) => line)).toEqual([
      'start', 'forEach', 'move', 'stay', 'press', 'done',
    ]);
    expect(steps[3]).toEqual({
      line: 'stay',
      vars: { key: '2', code: '""', move: 'U' },
      view: {
        kind: 'keypad', part: 1, key: '2', code: '',
        line: 1, lines: 1, move: 2, blocked: true, index: 1,
      },
    });
  });
});
