import { Part } from '../../puzzle';
import { example } from './example';
import { checksum } from './solver';
import { draw } from './view';

const frames = (part: Part, input: string) =>
  [...checksum(part)(input)].map(({ line, view }) => ({ line, text: draw(view, input).panels[0].text.split('\n') }));

describe('2017 day 25 view', () => {
  const all = frames(1, example);

  it('shows the counts, the tape around the cursor and the rule', () => {
    expect(all[0].text.slice(0, 3)).toEqual(['step 0 / 45', 'state P', 'ones on the tape: 0']);
    expect(all[0].text[4]).toBe('.'.repeat(31));
    expect(all[0].text[5]).toBe(`${' '.repeat(15)}^`);
    const read = all.find(({ line }) => line === 'read')!;
    expect(read.text.at(-1)).toBe('P,0: write 1, left, Q');
    const write = all[2];
    expect(write.line).toBe('write');
    expect(write.text[4]).toBe(`${'.'.repeat(15)}#${'.'.repeat(15)}`);
    expect(all.at(-1)!.text[0]).toBe('step 45 / 45');
  });

  it('keeps the same height and at most 36 columns', () => {
    const long = example.replaceAll('state P', 'state PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP').replaceAll('state Q', 'state Q');
    for (const input of [example, long, example.replace('45 steps', '12000000 steps')]) {
      const rows = frames(1, input).map(({ text }) => text);
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(36);
    }
  });

  it('says there is no part 2', () => {
    expect(frames(2, example)[0].text).toContain('There is no part 2.');
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, '').panels).toHaveLength(1);
  });

  it('highlights the line of the rule being run, then all of the blueprint', () => {
    const seen = [...checksum(1)(example)].map(({ view }) => {
      const { focus } = draw(view, example);
      return focus && focus !== 'all' ? example.slice(...focus.ranges[0]).trim() : focus;
    });
    expect(seen.slice(0, 5)).toEqual([
      undefined,
      'If the current value is 0:',
      '- Write the value 1.',
      '- Move one slot to the left.',
      '- Continue with state Q.',
    ]);
    expect(seen.at(-2)).toBe('all');
    expect(seen.at(-1)).toBeUndefined();
  });
});
