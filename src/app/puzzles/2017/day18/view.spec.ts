import { Part } from '../../puzzle';
import { example } from './example';
import { duet } from './solver';
import { part1, part2 } from './pseudocode';
import { draw, WIDTH } from './view';

const frames = (part: Part, input: string) =>
  [...duet(part)(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 18 view', () => {
  it('marks the instruction, the registers and the last sound in part 1', () => {
    const rows = frames(1, 'set a 4\nsnd a\nrcv a');
    expect(rows[1]).toContain('> snd a');
    expect(rows[1]).toContain('a=4');
    expect(rows[2]).toContain('last sound: 4');
    expect(rows.at(-1)).toContain('last sound: 4');
  });

  it('shows both programs in part 2', () => {
    const rows = frames(2, 'snd p\nrcv a');
    expect(rows[2].join('\n')).toContain('program 0: waiting, line 2');
    const text = rows.at(-1)!.join('\n');
    expect(text).toContain('program 0: done, line 3');
    expect(text).toContain('program 1: done, line 3');
    expect(text).toContain('queue 0, sent 1');
    expect(rows.at(-1)).toContain('program 1 sent 1');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow enough', (part) => {
    const long = Array.from({ length: 30 }, (_, i) => `set ${String.fromCharCode(97 + (i % 26))} -${'9'.repeat(15)}`);
    for (const input of [example, 'snd p\nrcv a', long.join('\n')]) {
      const all = frames(part, input);
      expect(new Set(all.map((r) => r.length)).size).toBe(1);
      for (const rows of all) expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(WIDTH);
    }
  });

  it('refers to lines of the pseudocode that exist', () => {
    for (const [part, code] of [[1, part1], [2, part2]] as const) {
      const names = new Set(code.map((l) => l.name));
      for (const input of [example, 'snd 1\nsnd p\nrcv a\nrcv b\njgz a -2'])
        for (const { line } of duet(part)(input)) expect(names).toContain(line);
    }
  });

  it('highlights the instruction just run', () => {
    const input = '\n  set a 1\n\n snd a \nrcv a\n';
    const one = [...duet(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    const two = [...duet(2)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(one).toEqual(['', '  set a 1', ' snd a ', 'rcv a']);
    expect(two).toEqual(['', '  set a 1', ' snd a ', '  set a 1', ' snd a ', 'rcv a', 'rcv a', '']);
  });
});
