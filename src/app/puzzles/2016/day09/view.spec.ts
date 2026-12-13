import { Part } from '../../puzzle';
import { decompress } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...decompress(part)(input)].map((step) => draw(step.view, input).panels[0].text);

describe('2016 day 9 view', () => {
  it('marks the marker and its data', () => {
    const [, , repeat] = frames(1, 'a (3x2)\nbcd');
    expect(repeat.split('\n').slice(0, 2)).toEqual(['a(3x2)bcd', ' ^^^^^---']);
    expect(repeat).toContain('3 characters x 2 = 6');
  });

  it('says how deep part 2 is', () => {
    const [, , , plain] = frames(2, '(6x2)(1x3)b');
    expect(plain).toContain('1 character x 6 = 6\ninside 2 markers');
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
