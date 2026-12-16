import { Part } from '../../puzzle';
import { example } from './example';
import { scramble } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...scramble(part)(input)].map(({ line, view }) => ({
    line,
    text: draw(view).panels[0].text.split('\n'),
  }));

describe('2016 day 21 view', () => {
  it('shows the word in use and how to set it', () => {
    const still = 'rotate left 0 steps';
    expect(frames(1, still)[0].text.slice(0, 2)).toEqual([
      "scramble: abcdefgh (puzzle's)",
      'set by line "scramble: <word>"',
    ]);
    expect(frames(2, `unscramble: qrstuvwx\n${still}`)[0].text.slice(0, 2)).toEqual([
      'unscramble: qrstuvwx (input)',
      'set by line "unscramble: <word>"',
    ]);
  });

  it('marks what an instruction changed', () => {
    const [, , swapped] = frames(1, 'scramble: dhbfaceg\nswap position 0 with position 2');
    expect(swapped.text.slice(7, 10)).toEqual([
      'before   d h b f a c e g',
      'w        b h d f a c e g',
      '         ^   ^',
    ]);
  });

  it('says which tried rotation passes', () => {
    for (const { line, text } of frames(2, example)) {
      if (line === 'found') expect(text[13]).toBe('u = w: v it is');
      if (line !== 'try' && line !== 'found') expect(text[13]).toBe('');
    }
    const tries = frames(2, example).filter(({ line }) => line === 'try');
    expect(tries.some(({ text }) => text[13] === 'u ≠ w')).toBe(true);
  });

  it('keeps the same height and stays narrow', () => {
    for (const part of [1, 2] as const) {
      for (const { text } of frames(part, example)) {
        expect(text).toHaveLength(15);
        expect(Math.max(...text.map((line) => line.length))).toBeLessThanOrEqual(32);
      }
    }
  });

  it.each([
    [1, ['', 'a', 'a', 'b', 'b', '']],
    [2, ['', 'b', 'b', 'a', 'a', '']],
  ] as const)('highlights the instruction in part %i', (part, expected) => {
    const a = '  rotate left 1 step';
    const b = 'swap position 0 with position 1';
    const input = `\nscramble: abcdefgh\n${a}\n\n${b}\n`;
    const seen = [...scramble(part)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : '';
    });
    expect(seen).toEqual(expected.map((key) => ({ a, b, '': '' })[key]));
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(1);
  });
});
