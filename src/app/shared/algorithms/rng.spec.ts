import { seededRandom } from './rng';

const draw = (seed: number) => {
  const random = seededRandom(seed);
  return Array.from({ length: 1000 }, () => random(6));
};

describe('seededRandom', () => {
  it('repeats for the same seed and differs for another', () => {
    expect(draw(7)).toEqual(draw(7));
    expect(draw(8)).not.toEqual(draw(7));
  });

  it('gives every whole number below the bound and no other', () => {
    expect([...new Set(draw(1))].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
