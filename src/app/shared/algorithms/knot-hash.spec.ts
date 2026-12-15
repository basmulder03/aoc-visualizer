import { knotHash, reverse } from './knot-hash';

const hex = (key: string) => knotHash(key).map((b) => b.toString(16).padStart(2, '0')).join('');

/** Made-up keys, hashes from an independent Python solution. */
describe('knot hash', () => {
  it.each([
    ['tramwire', '87923a170a7fff5e72df5144089cfc3c'],
    ['made up key', 'a0c5f41277f8b9ed6fcb8c56a7333486'],
    ['Zq9!~', '394b9899b7729960e08812e41e0ec302'],
  ])('hashes %j', (key, hash) => {
    expect(hex(key)).toBe(hash);
  });

  it('reverses around the end of the list', () => {
    const list = [0, 1, 2, 3, 4];
    reverse(list, 3, 4);
    expect(list).toEqual([4, 3, 2, 1, 0]);
  });
});
