import { Part } from '../../puzzle';
import { example } from './example';
import { lock } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...lock(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2015 day 23 view', () => {
  it('shows the registers, the program counter and the step count', () => {
    const texts = play(1, example);
    expect(texts[0]).toContain('a 0\nb 0\npc 0  run 0');
    expect(texts[1]).toContain('a 1\nb 0\npc 1  run 1');
    expect(texts.at(-1)).toContain('b 2');
    expect(texts.at(-1)).toContain('halted');
  });

  it('marks the instruction just run in a window around it', () => {
    const texts = play(1, example);
    expect(texts[1]).toContain('>   0  inc a');
    expect(texts[1]).toContain('    1  tpl a');
    const late = texts.find((t) => t.includes('>  10  jmp -7'))!;
    expect(late).toContain('    8  hlf a');
    expect(late).not.toContain('    0  inc a');
  });

  it('starts part 2 with a = 1', () => {
    expect(play(2, example)[0]).toContain('a 1\nb 0');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    const long = `${'inc a\n'.repeat(20)}jmp +99999999999999999999999\njie a, -12345678901234567890\ninc b`;
    for (const input of [example, long, 'inc b']) {
      const rows = play(part, input).map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });

  it('highlights the line of the instruction just run', () => {
    const input = '\n  inc a\n\n jmp +1 \n';
    const seen = [...lock(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : [];
    });
    expect(seen).toEqual([[], ['  inc a'], [' jmp +1 '], []]);
  });
});
