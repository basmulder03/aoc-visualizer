import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, InputGenerator, Part } from '../../puzzle';
import { HEADINGS, turned } from './solver';

const MAX_DISTANCE = 100_000;
const MAX_INSTRUCTIONS = 1000;
const fields: readonly Field[] = [
  { name: 'distance', label: 'Answer', min: 0, max: MAX_DISTANCE, default: 250 },
  { name: 'instructions', label: 'Instructions', min: 1, max: MAX_INSTRUCTIONS, default: 100 },
];

type Random = (bound: number) => number;
type Turn = 'L' | 'R';

const randomTurn = (random: Random): Turn => (random(2) ? 'R' : 'L');
const randomBlocks = (random: Random) => 1 + random(10);

/** The turn that makes `heading` into `next`, a quarter turn away. */
const turnTo = (heading: number, next: number): Turn => (turned(heading, 'R') === next ? 'R' : 'L');

/** The heading that goes one way along one axis. */
const headingOf = (dx: number, dy: number) =>
  HEADINGS.findIndex(([x, y]) => x === Math.sign(dx) && y === Math.sign(dy));

/**
 * Part 1: random instructions, except for the last two. Those walk to a block (X, Y) with
 * |X| + |Y| = distance. After the other instructions the walker is at (x, y) and faces `heading`; the
 * second to last instruction goes sideways, so it moves X away from x, and the last one goes along the
 * old heading's axis, so it moves Y away from y. Neither can be 0 blocks, hence X != x and Y != y.
 */
function endAt(distance: number, count: number, random: Random): string[] | undefined {
  for (let attempt = 0; attempt < 50; attempt++) {
    const text: string[] = [];
    let [x, y, heading] = [0, 0, 0];
    for (let i = 0; i < count - 2; i++) {
      const turn = randomTurn(random);
      const blocks = randomBlocks(random);
      heading = turned(heading, turn);
      x += HEADINGS[heading][0] * blocks;
      y += HEADINGS[heading][1] * blocks;
      text.push(turn + blocks);
    }
    const vertical = heading % 2 === 0;
    for (let guess = 0; guess < 200; guess++) {
      const along = random(2 * distance + 1) - distance;
      const across = (random(2) ? 1 : -1) * (distance - Math.abs(along));
      const [X, Y] = vertical ? [along, across] : [across, along];
      if (X === x || Y === y) continue;
      const first = vertical ? headingOf(X - x, 0) : headingOf(0, Y - y);
      const second = vertical ? headingOf(0, Y - y) : headingOf(X - x, 0);
      const steps = vertical ? [Math.abs(X - x), Math.abs(Y - y)] : [Math.abs(Y - y), Math.abs(X - x)];
      return [...text, turnTo(heading, first) + steps[0], turnTo(first, second) + steps[1]];
    }
  }
  return undefined;
}

export const generator: InputGenerator = {
  fields: () => fields,
  generate(part: Part, values, seed) {
    for (const { name, label, min, max } of fields) {
      const value = values[name];
      if (!Number.isInteger(value) || value < min || value > max) {
        const error = `${label} must be a whole number from ${min} to ${max}.`;
        return { error, kind: 'unsupported' };
      }
    }
    const { distance, instructions: count } = values;
    const impossible = (error: string) => ({ error, kind: 'impossible' }) as const;
    const random = seededRandom(seed);
    if (part === 2) {
      // Feasible with 4 or more instructions, any distance (the start block counts as visited, so 0 works),
      // and never with fewer: with 3 the last one runs parallel to the first, and so on.
      if (count < 4) return impossible('A block can only be visited twice with at least 4 instructions.');
      // Four turns the same way: north a, east b, south c, west d. The last crosses the first walk at
      // distance a - c from the start, and nothing before it touches an earlier block (c <= a, d >= b).
      const turn = randomTurn(random);
      const c = randomBlocks(random);
      const [a, b] = [distance + c, randomBlocks(random)];
      const text = [a, b, c, b + random(10)].map((blocks) => turn + blocks);
      // Never reached: the walk ends at the fourth instruction.
      while (text.length < count) text.push(randomTurn(random) + randomBlocks(random));
      return { input: text.join(', ') };
    }
    if (count === 1) {
      if (distance === 0) return impossible('One instruction always moves at least 1 block.');
      return { input: randomTurn(random) + distance };
    }
    // Feasible for 1 instruction from distance 1, for 2 from 2, for 3 from 1 and for 4 or more from 0
    // (checked against every input of up to 4 instructions of up to 4 blocks).
    if (count === 2 && distance < 2) {
      return impossible('2 instructions end at least 2 blocks away: a turn and then a turn again.');
    }
    if (count === 3 && distance === 0) {
      return impossible('3 instructions cannot end at the start: at least 4 are needed.');
    }
    const text = endAt(distance, count, random);
    if (!text) return { error: 'No input found for these numbers.', kind: 'not-found' };
    return { input: text.join(', ') };
  },
};
