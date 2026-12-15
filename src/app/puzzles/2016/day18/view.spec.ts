import { example } from './example';
import { MAX_WIDTH, traps } from './solver';
import { draw } from './view';

const play = (input: string) => [...traps(1)(input)].map(({ view }) => draw(view, input).panels[0]);

describe('2016 day 18 view', () => {
  it('draws each row below the one before', () => {
    const rows = play('..^..')[3].text.split('\n');
    expect(rows.slice(0, 3)).toEqual(['..^..', '.^.^.', '']);
  });

  it('keeps the same height and fits wide rows across', () => {
    for (const width of [1, 40, 41, MAX_WIDTH]) {
      const panels = play('^'.padEnd(width, '.'));
      expect(new Set(panels.map((p) => p.text.split('\n').length))).toEqual(new Set([16]));
      expect(Math.max(...panels.flatMap((p) => p.text.split('\n')).map((r) => r.length))).toBeLessThanOrEqual(
        Math.min(width, 100),
      );
      expect(panels[0].columns).toBe(width > 40 ? Math.min(width, 100) : undefined);
    }
  });

  it('gives a phone wide rows in two labelled blocks, with every tile', () => {
    for (const width of [51, 100, MAX_WIDTH]) {
      const input = Array.from({ length: width }, (_, i) => (i % 3 ? '.' : '^')).join('');
      for (const panel of play(input)) {
        const rows = panel.text.split('\n');
        const phone = panel.narrow!.text.split('\n');
        const end = Math.min(width, 100);
        expect(panel.narrow!.columns).toBe(50);
        expect([phone[0], phone[17], phone[18]]).toEqual(['tiles 1-50', '', `tiles 51-${end}`]);
        expect(rows.map((_, i) => phone[1 + i] + phone[19 + i])).toEqual(rows);
        expect(Math.max(...phone.map((r) => r.length))).toBeLessThanOrEqual(50);
      }
    }
  });

  it('shrinks rows of 31 to 40 tiles across on a phone, and leaves the others as they are', () => {
    for (const width of [31, 40]) {
      const panel = play('^'.padEnd(width, '.'))[3];
      expect(panel.narrow).toEqual({ text: panel.text, columns: width });
    }
    for (const width of [1, 30, 41, 50]) {
      expect(play('^'.padEnd(width, '.'))[3].narrow).toBeUndefined();
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined, example).panels).toHaveLength(1);
  });
});
