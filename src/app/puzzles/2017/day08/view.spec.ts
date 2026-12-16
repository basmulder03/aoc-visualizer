import { Part } from '../../puzzle';
import { MAX_NAME, MAX_NUMBER, registers } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...registers(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2017 day 8 view', () => {
  it('marks the line and the registers and says what happens', () => {
    const frames = play(2, 'up inc 4 if on == 0');
    expect(frames[1]).toContain('> up inc 4 if on == 0\n');
    expect(frames[1]).toContain('0 == 0: true\nhighest ever: 0\n');
    expect(frames[1]).toMatch(/> up +0\n\? on +0\n/);
    expect(frames[2]).toContain('0 -> 4');
    expect(frames.at(-1)).toContain('highest ever: 4');
    expect(play(1, 'up inc 4 if on == 0').at(-1)).toContain('largest so far: 4');
  });

  it('windows long lists, keeping their height and at most 30 columns', () => {
    const name = (i: number) =>
      'z'.repeat(MAX_NAME - 2) + 'abcdefghij'[Math.floor(i / 10)] + 'abcdefghij'[i % 10];
    const input = Array.from(
      { length: 40 },
      (_, i) => `${name(i)} dec ${MAX_NUMBER} if ${name(i)} <= ${MAX_NUMBER}`,
    ).join('\n');
    for (const part of [1, 2] as const)
      for (const text of play(part, input)) {
        const rows = text.split('\n');
        expect(rows.length).toBe(18);
        expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(30);
      }
  });

  it('highlights the line being run', () => {
    const input = '\n a inc 1 if a == 0\n\nb dec 2 if a > 5 \n';
    const seen = (part: Part) =>
      [...registers(part)(input)].map(({ view }) => {
        const { focus } = draw(view, input);
        return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
      });
    expect(seen(1)).toEqual(['', ' a inc 1 if a == 0', ' a inc 1 if a == 0', 'b dec 2 if a > 5 ', '', '', '', '']);
    expect(seen(2)).toEqual(['', ' a inc 1 if a == 0', ' a inc 1 if a == 0', ' a inc 1 if a == 0', 'b dec 2 if a > 5 ', '']);
  });
});
