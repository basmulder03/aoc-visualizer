import { Part } from '../../puzzle';
import { example } from './example';
import { balance } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...balance(part)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2015 day 24 view', () => {
  it('shows the target, the packages and the empty best at the start', () => {
    const text = play(1, example)[0];
    expect(text).toContain('3 groups of weight 44');
    expect(text).toContain('  21   20   18   17   16   12   10    9');
    expect(text).toContain('best  -');
  });

  it('marks the candidate group and shows the groups it leaves', () => {
    const texts = play(1, example);
    const checked = texts.find((t) => t.includes('group 2'))!;
    expect(checked).toMatch(/\* +\d+/);
    expect(checked).toContain('group 3');
    const failing = play(1, '4\n15\n13\n3\n14\n12\n10\n19\n18');
    expect(failing.some((t) => t.includes('the rest does not split'))).toBe(true);
  });

  it('shows the best group at the end', () => {
    const last = play(1, example).at(-1)!;
    expect(last).toContain('best  21 20 3');
    expect(last).toContain('product 1260');
  });

  it('has one group less in the others for part 2', () => {
    const texts = play(2, example);
    expect(texts[0]).toContain('4 groups of weight 33');
    expect(texts.some((t) => t.includes('group 4'))).toBe(true);
    expect(texts.some((t) => t.includes('group 5'))).toBe(false);
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 40 columns', (part) => {
    for (const input of [example, '5\n5\n5\n5\n5\n5\n5\n5\n5\n5\n5\n5', '1\n2\n4']) {
      const rows = play(part, input).map((t) => t.split('\n'));
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(40);
    }
  });
});
