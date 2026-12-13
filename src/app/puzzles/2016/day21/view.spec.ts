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
    expect(frames(1, still)[0].text.slice(0, 4)).toEqual([
      'scramble: dhbfaceg',
      '(our own word)',
      'set it with an input line',
      '"scramble: <word>"',
    ]);
    expect(frames(2, `unscramble: qrstuvwx\n${still}`)[0].text.slice(0, 4)).toEqual([
      'unscramble: qrstuvwx',
      '(set by your input)',
      'set it with an input line',
      '"unscramble: <word>"',
    ]);
  });

  it('marks what an instruction changed', () => {
    const [, , swapped] = frames(1, 'swap position 0 with position 2');
    expect(swapped.text.slice(9, 12)).toEqual([
      'before   d h b f a c e g',
      'w        b h d f a c e g',
      '         ^   ^',
    ]);
  });

  it('says which tried rotation passes', () => {
    for (const { line, text } of frames(2, example)) {
      if (line === 'found') expect(text[16]).toBe('u = w: v it is');
      if (line !== 'try' && line !== 'found') expect(text[16]).toBe('');
    }
    const tries = frames(2, example).filter(({ line }) => line === 'try');
    expect(tries.some(({ text }) => text[16] === 'u ≠ w')).toBe(true);
  });

  it('keeps the same height and stays narrow', () => {
    for (const part of [1, 2] as const) {
      for (const { text } of frames(part, example)) {
        expect(text).toHaveLength(19);
        expect(Math.max(...text.map((line) => line.length))).toBeLessThanOrEqual(32);
      }
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(1);
  });
});
