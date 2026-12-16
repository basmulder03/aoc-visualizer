import { example } from './example';
import { ADDRESSES, blocklist } from './solver';
import { draw } from './view';

const play = (part: 1 | 2, input: string) =>
  [...blocklist(part)(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2016 day 20 view', () => {
  it('shades the address line and marks the current range', () => {
    const frames = play(2, `0-${2 ** 28}\n${2 ** 31}-${ADDRESSES - 1}`);
    expect(frames.at(-1)!.slice(1, 3)).toEqual([
      '##+.............################',
      ' '.repeat(16) + '^'.repeat(16),
    ]);
  });

  it('keeps the same height and stays narrow', () => {
    const many = Array.from({ length: 20 }, (_, i) => `${i * 2e8}-${i * 2e8 + 1}`).join('\n');
    for (const part of [1, 2] as const)
      for (const input of [example, many, `0-${ADDRESSES - 1}`]) {
        const frames = play(part, input);
        expect(new Set(frames.map((f) => f.length))).toEqual(new Set([18]));
        expect(Math.max(...frames.flat().map((r) => r.length))).toBeLessThanOrEqual(32);
      }
  });

  it.each([
    [1, ['', ' 0-4', ' 0-4', '9-9', '9-9', '']],
    [2, ['', ' 0-4', ' 0-4', '9-9', '9-9', '9-9', '20-30', '20-30', '20-30', '']],
  ] as const)('highlights the ranges in sorted order in part %i', (part, expected) => {
    const input = '\n20-30\n\n 0-4\n9-9\n';
    const seen = [...blocklist(part)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : '';
    });
    expect(seen).toEqual(expected);
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
