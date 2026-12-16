import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, InputGenerator, Part } from '../../puzzle';

const MAX = 20_000;
const size: Field = { name: 'size', label: 'Instructions', min: 1, max: MAX, default: 100 };
const fields: Record<Part, readonly Field[]> = {
  1: [{ name: 'floor', label: 'Final floor', min: -MAX, max: MAX, default: 12 }, size],
  2: [{ name: 'position', label: 'First basement position', min: 1, max: MAX, default: 25 }, size],
};

export const generator: InputGenerator = {
  fields: (part) => fields[part],
  generate(part, values, seed) {
    for (const { name, label, min, max } of fields[part]) {
      const value = values[name];
      if (!Number.isInteger(value) || value < min || value > max) {
        const error = `${label} must be a whole number from ${min} to ${max}.`;
        return { error, kind: 'unsupported' };
      }
    }
    const { floor, position, size } = values;
    const random = seededRandom(seed);
    const impossible = (error: string) => ({ error, kind: 'impossible' }) as const;

    if (part === 1) {
      if (Math.abs(floor) > size) {
        return impossible(`${size} instructions cannot reach floor ${floor}.`);
      }
      if ((size - floor) % 2 !== 0) {
        return impossible('The floor and the number of instructions must both be odd or both even.');
      }
      const moves: string[] = Array.from({ length: size }, (_, i) =>
        i < (size + floor) / 2 ? '(' : ')',
      );
      for (let i = size - 1; i > 0; i--) {
        const j = random(i + 1);
        [moves[i], moves[j]] = [moves[j], moves[i]];
      }
      return { input: moves.join('') };
    }

    if (position % 2 === 0) return impossible('The basement is first reached at an odd position.');
    if (position > size) return impossible('The position is beyond the last instruction.');
    let input = '';
    // A walk that never goes below the ground floor and ends on it.
    for (let height = 0, left = position - 1; left > 0; left--) {
      const up = height === 0 || (height < left && random(2) === 0);
      height += up ? 1 : -1;
      input += up ? '(' : ')';
    }
    input += ')';
    while (input.length < size) input += random(2) === 0 ? '(' : ')';
    return { input };
  },
};
