import { example } from './example';
import { SIDE, maze } from './solver';
import { CELL, draw } from './view';

describe('2016 day 13 view', () => {
  it('draws a square picture of the window', () => {
    const [step] = maze(1)(example);
    const { image } = draw(step.view);
    expect(image).toMatchObject({ width: SIDE * CELL, height: SIDE * CELL });
    expect(image!.pixels).toHaveLength((SIDE * CELL) ** 2 * 4);
  });

  it('draws nothing before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(0);
  });
});
