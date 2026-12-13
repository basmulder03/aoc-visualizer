import { Part } from '../../puzzle';
import { example } from './example';
import { bots } from './solver';

function run(part: Part, input: string) {
  const solver = bots(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const rule = (bot: number, low: string, high: string) =>
  `bot ${bot} gives low to ${low} and high to ${high}`;

describe('2016 day 10', () => {
  it('solves the example', () => {
    expect([run(1, example).answer, run(2, example).answer]).toEqual([2, 17 * 5 * 42]);
  });

  it('stops part 1 at the comparison, and runs part 2 until no bot is ready', () => {
    const lines = (part: Part) => run(part, example).steps.map(({ line }) => line);
    const turn = ['take', 'low', 'high'];
    expect(lines(1)).toEqual(['start', ...turn, ...turn, ...turn, 'take', 'done']);
    expect(lines(2)).toEqual(['start', ...Array(5).fill(turn).flat(), 'done']);
  });

  it('takes bots in the order they got their second chip', () => {
    const taken = run(2, example).steps.filter(({ line }) => line === 'take');
    expect(taken.map(({ vars }) => vars['b'])).toEqual([3, 1, 4, 2, 0]);
  });

  it('accepts blank lines, extra spaces and Windows line ends', () => {
    const spaced = `\r\n ${example.replaceAll(' ', '  ').replaceAll('\n', '\r\n\r\n')}\r\n`;
    expect(run(1, spaced).answer).toBe(2);
  });

  const two = 'value 1 goes to bot 0\nvalue 2 goes to bot 0\n';

  it.each<[Part, string, string]>([
    [1, ' \n', 'No value'],
    [1, `${two}bot 0 sleeps`, 'Line 3 is not'],
    [1, `${two}value 1000 goes to bot 1`, 'Line 3 is not'],
    [1, `${two}value 100000 goes to bot 1`, 'Line 3 is not'],
    [1, 'x'.repeat(100_001), 'More than 100000'],
    [1, `${two}${rule(0, 'output 0', 'output 1')}\n${rule(0, 'output 2', 'output 3')}`, 'again'],
    [1, two, 'Bot 0 holds two chips but has no instruction'],
    [1, `${two}value 3 goes to bot 0`, 'Bot 0 is given a third chip'],
    // Chips that would go round for ever.
    [2, `${two}${rule(0, 'bot 0', 'bot 0')}`, 'Bot 0 is given a third chip'],
    [1, `${two}${rule(0, 'output 0', 'output 1')}`, 'No bot ever compares'],
    [2, `${two}${rule(0, 'output 0', 'output 1')}`, 'Output 2 never gets a chip'],
    [2, `${two}${rule(0, 'output 0', 'output 0')}`, 'Output 0 gets a second chip'],
  ])('part %i rejects %#', (part, input, message) => {
    expect(() => run(part, input)).toThrow(message);
  });
});
