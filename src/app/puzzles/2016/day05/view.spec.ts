import { example } from './example';
import { door } from './solver';
import { draw } from './view';

describe('2016 day 5 view', () => {
  const steps = [...door(2)(example)];
  const text = (i: number) => draw(steps.at(i)!.view, example).panels[0].text;

  it('shows the door ID and index before and after hashing', () => {
    expect(text(1)).toContain('cocoa458 + 0\n');
    expect(text(1)).toContain('MD5  ????????????????');
    expect(text(1)).toContain('tried 0');
    expect(text(2)).toContain('tried 1');
    expect(text(2)).not.toContain('????');
  });

  it('marks the zeros, place and character of a hit, and fills the password', () => {
    expect(text(-1)).toContain('\n     ^^^^^pc\n');
    expect(text(-1)).toMatch(/place [0-7] gets [0-9a-f]\n/);
    expect(text(-1)).toContain('password  0 5 3 4 8 0 c c\n');
  });

  it('keeps the same height and stays narrow, even with a long door ID', () => {
    const rows = [undefined, ...steps.map((s) => s.view)].map((v) =>
      draw(v, 'k'.repeat(100)).panels[0].text.split('\n'),
    );
    expect(new Set(rows.map((r) => r.length))).toEqual(new Set([11]));
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(32);
  });
});
