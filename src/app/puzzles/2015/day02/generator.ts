import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, InputGenerator, Part } from '../../puzzle';

const MAX_SIDE = 30;
const MAX_BOXES = 1000;
const RESTARTS = 200;

type Box = readonly [number, number, number];

/** What one box adds to the total. */
function measure(part: Part, [l, w, h]: Box): number {
  if (part === 1) return 2 * (l * w + w * h + h * l) + Math.min(l * w, w * h, h * l);
  return 2 * (l + w + h - Math.max(l, w, h)) + l * w * h;
}

/** Every box up to the longest side, grouped by what it adds. `values` is in increasing order. */
function catalogue(part: Part) {
  const boxes = new Map<number, Box[]>();
  for (let l = 1; l <= MAX_SIDE; l++) {
    for (let w = l; w <= MAX_SIDE; w++) {
      for (let h = w; h <= MAX_SIDE; h++) {
        const value = measure(part, [l, w, h]);
        const same = boxes.get(value);
        if (same) same.push([l, w, h]);
        else boxes.set(value, [[l, w, h]]);
      }
    }
  }
  return { boxes, values: [...boxes.keys()].sort((a, b) => a - b) };
}

/** The first index whose value is at least `wanted`. */
function search(values: readonly number[], wanted: number): number {
  let low = 0;
  for (let high = values.length - 1; low < high; ) {
    const middle = (low + high) >> 1;
    if (values[middle] < wanted) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** `count` (1 to 3) box values adding up to `sum`, if there are any, searched from a random place. */
function exactly(
  values: readonly number[],
  has: (value: number) => boolean,
  sum: number,
  count: number,
  random: (bound: number) => number,
): number[] | undefined {
  if (count === 1) return has(sum) ? [sum] : undefined;
  const least = (count - 1) * values[0];
  const most = (count - 1) * values[values.length - 1];
  const start = random(values.length);
  for (let i = 0; i < values.length; i++) {
    const value = values[(start + i) % values.length];
    if (sum - value < least || sum - value > most) continue;
    const rest = exactly(values, has, sum - value, count - 1, random);
    if (rest) return [value, ...rest];
  }
  return undefined;
}

// The defaults are near what random boxes with these sides add up to.
const total = (part: Part, value: number): Field => ({
  name: 'total',
  label: part === 1 ? 'Total paper' : 'Total ribbon',
  min: 1,
  max: MAX_BOXES * measure(part, [MAX_SIDE, MAX_SIDE, MAX_SIDE]),
  default: value,
});
const count: Field = { name: 'boxes', label: 'Boxes', min: 1, max: MAX_BOXES, default: 100 };
const fields: Record<Part, readonly Field[]> = {
  1: [total(1, 160_000), count],
  2: [total(2, 380_000), count],
};

export const generator: InputGenerator = {
  fields: (part) => fields[part],
  generate(part, settings, seed) {
    for (const { name, label, min, max } of fields[part]) {
      const value = settings[name];
      if (!Number.isInteger(value) || value < min || value > max) {
        const error = `${label} must be a whole number from ${min} to ${max}.`;
        return { error, kind: 'unsupported' };
      }
    }
    const { total: wanted, boxes: size } = settings;
    const random = seededRandom(seed);
    const { boxes, values } = catalogue(part);
    const least = values[0];
    const most = values[values.length - 1];
    const impossible = {
      error: `No ${size} boxes with sides up to ${MAX_SIDE} give a total of ${wanted}.`,
      kind: 'impossible',
    } as const;
    if (wanted < size * least || wanted > size * most) return impossible;

    // All but the last three are picked near the average still needed; those three are solved for.
    const last = Math.min(size, 3);
    const attempts = size > last ? RESTARTS : 1;
    for (let attempt = 0; attempt < attempts; attempt++) {
      const picked: number[] = [];
      let left = wanted;
      for (let others = size; others > last; others--) {
        const mean = left / others;
        const spread = Math.max(0, Math.floor(Math.min(mean - least, most - mean)));
        const aim = Math.round(mean) - spread + random(2 * spread + 1);
        let index = search(values, aim);
        // Between two values, take either, the nearer one more often.
        if (index > 0 && values[index] > aim) {
          const below = values[index - 1];
          if (random(values[index] - below) >= aim - below) index--;
        }
        picked.push(values[index]);
        left -= values[index];
      }
      const rest = exactly(values, (value) => boxes.has(value), left, last, random);
      if (!rest) continue;

      const lines = [...picked, ...rest].map((value) => {
        const same = boxes.get(value)!;
        const sides = [...same[random(same.length)]];
        for (let i = sides.length - 1; i > 0; i--) {
          const j = random(i + 1);
          [sides[i], sides[j]] = [sides[j], sides[i]];
        }
        return sides.join('x');
      });
      for (let i = lines.length - 1; i > 0; i--) {
        const j = random(i + 1);
        [lines[i], lines[j]] = [lines[j], lines[i]];
      }
      return { input: lines.join('\n') };
    }
    if (size <= 3) return impossible;
    return { error: 'No such boxes found. Try another total or seed.', kind: 'not-found' };
  },
};
