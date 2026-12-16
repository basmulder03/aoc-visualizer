import { Part } from '../../puzzle';
import { example } from './example';
import { judge } from './solver';
import { draw } from './view';

/** The picture after each step of a run. */
const play = (part: Part, input: string) =>
  [...judge(part)(input)].map(({ line, view }) => ({ line, text: draw(view, input).panels[0].text }));

const last = (part: Part, input: string, name: string) =>
  play(part, input).findLast(({ line }) => line === name)!.text;

describe('2015 day 5 view', () => {
  it('ticks off the rules of part 1 and gives the verdict', () => {
    const text = last(1, 'aeett', 'nice');
    expect(text).toContain('[+] 3 vowels: 3');
    expect(text).toContain('[+] double letter tt');
    expect(text).toContain('[+] no ab cd pq xy');
    expect(text).toContain('=> NICE');
    expect(text).toContain('nice so far: 1');
  });

  it('crosses out the broken rules', () => {
    const text = last(1, 'xy', 'check');
    expect(text).toContain('[-] 3 vowels: 0');
    expect(text).toContain('[-] double letter');
    expect(text).toContain('[-] contains xy');
    expect(text).toContain('=> naughty');
  });

  it('marks both copies of a pair, and says when they overlap', () => {
    expect(last(2, 'abxab', 'twice')).toContain(' abxab\n == ^^\nseen before, no overlap');
    expect(last(2, 'aaa', 'twice')).toContain('overlaps: does not count');
    expect(last(2, 'xyx', 'around')).toContain(' xyx\n ^ ^\n');
  });

  it('highlights the string, then the letters being looked at', () => {
    const input = '\n  abxab \r\n';
    const seen = [...judge(2)(input)].map(({ line, view }) => {
      const { focus } = draw(view, input);
      const letters = focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : [];
      return `${line} ${letters.join('')}`;
    });
    expect(seen.slice(0, 4)).toEqual(['start ', 'read abxab', 'reset abxab', 'letter a']);
    // The current letter comes first.
    expect(seen).toContain('remember ba');
    expect(seen).toContain('twice baba');
    expect(seen).toContain('check abxab');
    expect(seen.at(-1)).toBe('done ');
  });

  it('scrolls a long string with the cursor', () => {
    const input = `${'a'.repeat(500)}z${'b'.repeat(500)}`;
    const step = [...judge(1)(input)].find(({ view }) => view.at === 500)!;
    const [, , letters, cursor] = draw(step.view, input).panels[0].text.split('\n');
    expect(letters).toMatch(/^…a+zb+…$/);
    expect(letters[cursor.indexOf('^')]).toBe('z');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow', (part) => {
    const rows = play(part, `${example}\n${'xy'.repeat(100)}`).map(({ text }) => text.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(28);
  });
});
