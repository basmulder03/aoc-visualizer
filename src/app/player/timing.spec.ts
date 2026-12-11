import { formatDuration, secondsLeft, speedAt } from './timing';

describe('timing', () => {
  it('takes 40 to 50 seconds for a 7000-character day 1 input', () => {
    // 3 steps per character in part 1, 4 in part 2.
    for (const steps of [21_000, 28_000, 3_000_000]) {
      const seconds = secondsLeft('auto', 0, steps);
      expect(seconds).toBeGreaterThan(40);
      expect(seconds).toBeLessThan(50);
    }
  });

  it('starts at a few steps per second, then speeds up', () => {
    expect(speedAt('auto', 0, 21_000)).toBe(3);
    expect(speedAt('auto', 8, 21_000)).toBe(3);
    expect(speedAt('auto', 20_000, 21_000)).toBeGreaterThan(1000);
  });

  it('keeps short runs slow', () => {
    expect(speedAt('auto', 40, 41)).toBe(3);
    expect(secondsLeft('auto', 0, 41)).toBeCloseTo(41 / 3);
  });

  it('gives a time left that follows the speed and position', () => {
    expect(secondsLeft(100, 0, 1000)).toBe(10);
    expect(secondsLeft(10, 0, 1000)).toBe(100);
    expect(secondsLeft(10, 500, 1000)).toBe(50);
    expect(secondsLeft('auto', 1000, 21_000)).toBeLessThan(secondsLeft('auto', 0, 21_000));
    expect(secondsLeft('auto', 21_000, 21_000)).toBe(0);
  });

  it('formats a duration', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(44.2)).toBe('0:45');
    expect(formatDuration(125)).toBe('2:05');
  });
});
