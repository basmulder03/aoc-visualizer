import { Part } from '../../puzzle';
import { example } from './example';
import { containerCombinations } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...containerCombinations(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

describe('2015 day 17 view', () => {
  it('shows the target and the containers in the combination', () => {
    const text = play(1, example)[1];
    expect(text).toContain('target  25');
    expect(text).toContain('sum     25');
    expect(text.split('\n').slice(3, 5)).toEqual(['  10   15    5   10   20', ' [#]  [#]  [ ]  [ ]  [ ]']);
    expect(text).toContain('combinations  1');
  });

  it('counts the combinations, and marks the end', () => {
    const texts = play(1, example);
    expect(texts[0]).toContain('combinations  0');
    expect(texts.at(-1)).toContain('combinations  4  (all)');
  });

  it('shows the fewest containers only in part 2', () => {
    expect(play(1, example).at(-1)).not.toContain('fewest');
    const text = play(2, example).at(-1)!;
    expect(text).toContain('fewest used  2');
    expect(text).toContain('with that few 3');
    expect(play(2, example)[0]).toContain('fewest used  -');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    const input = Array.from({ length: 20 }, (_, k) => 10 + k * 3).join('\n');
    const rows = play(part, input).map((t) => t.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
  });

  it('highlights the containers of the combination, the last taken first', () => {
    const input = `\n${example.replaceAll('\n', '\n\n')}`;
    const seen = [...containerCombinations(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : focus;
    });
    expect(seen[0]).toBeUndefined();
    expect(seen[1]).toEqual(['15', '10']);
    expect(seen.at(-1)).toBeUndefined();
  });
});
