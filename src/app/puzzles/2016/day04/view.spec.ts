import { Part } from '../../puzzle';
import { example } from './example';
import { rooms } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...rooms(part)(input)].map((step) => draw(step.view, input));

describe('2016 day 4 view', () => {
  it('marks the five most frequent letters and gives the verdict', () => {
    const lines = frames(1, 'bbb-aa-c-d-e-f-5[bacde]')[2].panels[0].text.split('\n');
    expect(lines.slice(4, 10)).toEqual([
      '> b  3 ###', '> a  2 ##', '> c  1 #', '> d  1 #', '> e  1 #', '  f  1 #',
    ]);
    expect(lines.at(-2)).toBe('bacde = bacde: a real room');
  });

  it('shows the shifted alphabet and the decrypted name', () => {
    const { text } = frames(2, 'abcde-27[abcde]')[2].panels[0];
    expect(text).toContain('each letter moves 1 on\n');
    expect(text).toContain('\nbcdefghijklmnopqrstuvwxyza\n\nbcdef');
  });

  it('stays narrow with the longest names', () => {
    for (const part of [1, 2] as const) {
      for (const input of [example, `${'a'.repeat(100)}-999999999[aaaaa]`]) {
        for (const { panels } of frames(part, input)) {
          for (const { text } of panels) {
            expect(Math.max(...text.split('\n').map((row) => row.length))).toBeLessThanOrEqual(36);
          }
        }
      }
    }
  });

  it.each([
    [1, ['', 'bbb-1[abcde]', 'bbb-1[abcde]', '  a-2[axxxx]', '  a-2[axxxx]', '']],
    [2, ['', 'bbb-1[abcde]', '  a-2[axxxx]', '']],
  ] as const)('highlights the room being read in part %i', (part, expected) => {
    const input = '\nbbb-1[abcde]\n\n  a-2[axxxx]\n';
    const seen = [...rooms(part)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(seen).toEqual(expected);
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, 'nonsense').panels).toHaveLength(1);
  });
});
