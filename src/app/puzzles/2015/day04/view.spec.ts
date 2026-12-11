import { example } from './example';
import { mine } from './solver';
import { draw } from './view';

describe('2015 day 4 view', () => {
  const views = [...mine(1)(example)].map(({ view }) => view);
  const text = (i: number) => draw(views.at(i), example).panels[0].text;

  it('shows the key and number before and after hashing', () => {
    expect(text(1)).toContain('pudding3 + 1\n');
    expect(text(1)).toContain('MD5  ????????????????');
    expect(text(1)).toContain('tried 0');
    expect(text(2)).toContain('tried 1');
  });

  it('marks the zeros found against those needed, and says what was skipped', () => {
    expect(text(-1)).toContain('MD5  00000');
    expect(text(-1)).toContain('\n     ^^^^^\n');
    expect(text(-1)).toContain('5 of 5 zeros: found!');
    expect(text(-1)).toMatch(/tried 41442 \(\d+ skipped\)/);
    expect(text(2)).not.toContain('????');
    expect(text(3)).toMatch(/\n {5}[\^-]{5}\n/);
  });

  it('keeps the same height and stays narrow, even with a long key', () => {
    const rows = [undefined, ...views].map((v) => draw(v, 'k'.repeat(100)).panels[0].text.split('\n'));
    expect(new Set(rows.map((r) => r.length))).toEqual(new Set([9]));
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(32);
  });
});
