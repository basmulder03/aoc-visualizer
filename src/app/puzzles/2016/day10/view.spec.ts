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

  it('fits a phone with 3-digit bots and chips, and several bots waiting', () => {
    // Made-up: bots 100 to 105, chips 100 to 105 and 200 to 204.
    const big = [
      'value 100 goes to bot 100',
      'value 200 goes to bot 100',
      'value 101 goes to bot 101',
      'value 201 goes to bot 101',
      'value 102 goes to bot 102',
      'value 202 goes to bot 102',
      'value 103 goes to bot 103',
      'value 203 goes to bot 103',
      'value 104 goes to bot 104',
      'value 204 goes to bot 104',
      'value 105 goes to bot 105',
      'bot 100 gives low to bot 105 and high to output 1',
      'bot 101 gives low to output 0 and high to output 3',
      'bot 102 gives low to output 2 and high to output 4',
      'bot 103 gives low to output 5 and high to output 6',
      'bot 104 gives low to output 7 and high to output 8',
      'bot 105 gives low to output 9 and high to output 10',
    ].join('\n');
    const steps = [...bots(2)(big)];
    expect(steps.some(({ view }) => view.kind === 'bots' && view.waiting >= 4)).toBe(true);
    for (const { view } of steps) {
      for (const line of draw(view).panels[0].text.split('\n')) {
        expect(line.length).toBeLessThanOrEqual(28);
      }
    }
  });

  it('fits a phone with 100 or more bot rules', () => {
    // Made-up: bot i takes chips i and 500 + i, and gives them to output i and output 120 + i.
    const many = Array.from({ length: 120 }, (_, i) => [
      `value ${i} goes to bot ${i}`,
      `value ${500 + i} goes to bot ${i}`,
      `bot ${i} gives low to output ${i} and high to output ${120 + i}`,
    ]).flat();
    const steps = [...bots(2)(many.join('\n'))];
    expect(steps.at(-1)!.view).toMatchObject({ kind: 'bots', bots: 120, compared: 120 });
    for (const { view } of steps) {
      for (const line of draw(view).panels[0].text.split('\n')) {
        expect(line.length).toBeLessThanOrEqual(28);
      }
    }
    expect(draw(steps.at(-1)!.view).panels[0].text).toContain('120 of 120 bots compared');
  });

  it('highlights the rule of the bot taken', () => {
    const input = [
      'value 61 goes to bot 1',
      'value 17 goes to bot 2',
      '  bot 2 gives low to output 0 and high to bot 1',
      '',
      'value 5 goes to bot 2',
      'bot 1 gives low to output 1 and high to output 2',
    ].join('\n');
    const seen = [...bots(2)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? input.slice(...focus.ranges[0]) : '';
    });
    const first = '  bot 2 gives low to output 0 and high to bot 1';
    const second = 'bot 1 gives low to output 1 and high to output 2';
    expect(seen).toEqual(['', first, first, first, second, second, second, '']);
  });

  it('draws the start before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(1);
  });
});
