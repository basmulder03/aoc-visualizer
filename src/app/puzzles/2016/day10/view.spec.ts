import { example } from './example';
import { bots } from './solver';
import { draw } from './view';

const frames = () => [...bots(2)(example)].map((step) => draw(step.view));

describe('2016 day 10 view', () => {
  it('moves the chips from the bot to its receivers', () => {
    const [, take, low, high] = frames().map(({ panels }) => panels[0].text.split('\n'));
    expect(take[1].trim()).toBe('[ 61] [ 88]');
    expect(low[1].trim()).toBe('[   ] [ 88]');
    expect(high[1].trim()).toBe('[   ] [   ]');
    expect(high[3]).toMatch(/bot 2 +bot 4/);
    expect(high[4]).toMatch(/\[ 61\] \[ {3}\] +\[ 42\] \[ 88\]/);
  });

  it('ends with the multiplication', () => {
    expect(frames().at(-1)!.panels[0].text).toContain('17 x 5 x 42');
  });

  it('fits a phone and keeps the same height', () => {
    for (const { panels } of frames()) {
      const lines = panels[0].text.split('\n');
      expect(lines).toHaveLength(13);
      expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(28);
    }
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(1);
  });
});
