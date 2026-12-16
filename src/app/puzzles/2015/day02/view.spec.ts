import { Part } from '../../puzzle';
import { example } from './example';
import { wrap } from './solver';
import { draw } from './view';

/** The picture after each step of a run. */
const play = (part: Part, input: string) =>
  [...wrap(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2015 day 2 view', () => {
  it('shows the areas, then the smallest, then the running total', () => {
    const [start, read, sides, smallest, add, , , , second, done] = play(1, '4x3x2\n4x3x2');
    expect(start).toContain('2 boxes');
    expect(read).toContain('box 1 of 2: 4x3x2');
    expect(read).not.toContain('=');
    expect(sides).toContain('B 3×2=6');
    expect(sides).not.toContain('<');
    expect(smallest).toContain('B 3×2=6 <');
    expect(add).toContain('all sides 52');
    expect(add).toContain('+ smallest 6');
    expect(add).toContain('paper total 58 (+58)');
    expect(second).toContain('paper total 116 (+58)');
    expect(done).toContain('2 boxes done');
    expect(done).toContain('paper total 116');
  });

  it('shows perimeters and the volume in part 2', () => {
    const add = play(2, '4x3x2')[4];
    expect(add).toContain('B 2(3+2)=10 <');
    expect(add).toContain('volume 24');
    expect(add).toContain('ribbon total 34 (+34)');
  });

  it('shades only the smallest face', () => {
    expect(play(1, '4x3x2')[2]).toContain('/  A   /|');
    expect(play(1, '2x3x9')[3]).toContain('/::A:::/|');
    expect(play(1, '9x3x2')[3]).toContain('+------+:|');
    expect(play(1, '3x9x2')[3]).toContain('|::C:::|');
  });

  it.each([1, 2] as const)('keeps part %i the same height and narrow', (part) => {
    const rows = play(part, `${example}\n${'30x30x30\n'.repeat(200)}`).map((text) => text.split('\n'));
    expect(new Set(rows.map((r) => r.length))).toEqual(new Set([9]));
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
  });

  it('highlights the line of the current box', () => {
    const input = '\n  4x3x2\r\n\nnot a box\n \n1x1x1\n';
    const frames = [...wrap(1)(input)].map(({ view }) => draw(view, input));
    const seen = frames.map(({ focus }) =>
      focus && focus !== 'all' ? input.slice(...focus.ranges[0]).trim() : '',
    );
    expect(seen).toEqual(['', ...Array(4).fill('4x3x2'), ...Array(4).fill('1x1x1'), '']);
    expect(frames[1].input).toBeUndefined();
    expect(draw(undefined, input).input).toBe('0 boxes');
  });
});
