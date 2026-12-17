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

const OFFSET = 1_000_000;
/** A number for each block, so that visited blocks fit in a Set. */
const key = (x: number, y: number) => (x + OFFSET) * (2 * OFFSET + 1) + y + OFFSET;

/**
 * Walks the instructions from `from`, block by block: the index of the one that first visits a block twice (of
 * those, or of `from.visited`), and the norm there.
 */
function firstRevisit(text: readonly string[], from: { visited: Set<number>; x: number; y: number; heading: number }) {
  const seen = new Set<number>();
  let { x, y, heading } = from;
  for (let index = 0; index < text.length; index++) {
    heading = turned(heading, text[index][0] as Turn);
    for (let i = +text[index].slice(1); i > 0; i--) {
      x += HEADINGS[heading][0];
      y += HEADINGS[heading][1];
      if (from.visited.has(key(x, y)) || seen.has(key(x, y))) return { index, norm: Math.abs(x) + Math.abs(y) };
      seen.add(key(x, y));
    }
  }
  return undefined;
}

/**
 * `count` random instructions that never visit a block twice. Once the walker is further than `radius` from the
 * start, 3 times in 4 it turns the way that lowers the distance. Where it corners itself, it takes the last
 * instruction back; undefined if that goes on for too long.
 */
function leadIn(count: number, radius: number, random: Random) {
  const visited = new Set([key(0, 0)]);
  const text: string[] = [];
  let [x, y, heading] = [0, 0, 0];
  for (let budget = 10 * count; text.length < count; budget--) {
    if (budget < 0) return undefined;
    let first = randomTurn(random);
    if (Math.abs(x) + Math.abs(y) > radius && random(4) < 3) {
      const closer = (t: Turn) => HEADINGS[turned(heading, t)][0] * x + HEADINGS[turned(heading, t)][1] * y;
      if (closer('L') !== closer('R')) first = closer('L') < closer('R') ? 'L' : 'R';
    }
    // The turn with more free blocks ahead (up to 10), unless the random one has 10 too; then up to that many.
    const roomOf = (t: Turn) => {
      const [dx, dy] = HEADINGS[turned(heading, t)];
      let room = 0;
      while (room < 10 && !visited.has(key(x + dx * (room + 1), y + dy * (room + 1)))) room++;
      return room;
    };
    const other = first === 'L' ? 'R' : 'L';
    if (roomOf(first) < 10 && roomOf(other) > roomOf(first)) first = other;
    let moved = false;
    for (const turn of [first, first === 'L' ? 'R' : 'L'] as const) {
      const [dx, dy] = HEADINGS[turned(heading, turn)];
      const room = roomOf(turn);
      // Stop where there is a free block to the side, so that the walk cannot corner itself right away.
      const stops = Array.from({ length: room }, (_, b) => b + 1).filter((b) =>
        [-1, 1].some((side) => !visited.has(key(x + dx * b - dy * side, y + dy * b + dx * side))));
      if (!stops.length) continue;
      const blocks = stops[random(stops.length)];
      for (let b = 1; b <= blocks; b++) visited.add(key(x + dx * b, y + dy * b));
      [x, y, heading] = [x + dx * blocks, y + dy * blocks, turned(heading, turn)];
      text.push(turn + blocks);
      moved = true;
      break;
    }
    if (moved) continue;
    // Cornered: undo the last instruction.
    const last = text.pop();
    if (!last) return undefined;
    for (let b = 0; b < +last.slice(1); b++) {
      visited.delete(key(x - HEADINGS[heading][0] * b, y - HEADINGS[heading][1] * b));
    }
    [x, y] = [x - HEADINGS[heading][0] * +last.slice(1), y - HEADINGS[heading][1] * +last.slice(1)];
    heading = turned(heading, last[0] === 'L' ? 'R' : 'L');
  }
  return { text, visited, x, y, heading };
}

/**
 * Part 2: `m` lead-in instructions, 2 connecting ones, a loop of 4 and a tail that is never reached. The loop
 * (north a, east b, south c, west b, turning the same way) crosses its first leg k = a - c blocks from its start,
 * and the connectors walk to the start of the loop so that this crossing is a block at `distance`. Every guess is
 * checked by walking it: the first block visited twice must be at `distance`, at the last of the loop.
 */
function looped(distance: number, count: number, m: number, random: Random): string[] | undefined {
  const tail = Array.from({ length: count - 6 - m }, () => randomTurn(random) + randomBlocks(random));
  for (let attempt = 0; attempt < 20; attempt++) {
    const lead = leadIn(m, Math.max(15, distance), random);
    if (!lead) continue;
    const { x, y, heading } = lead;
    const [hx, hy] = HEADINGS[heading];
    for (let guess = 0; guess < 200; guess++) {
      const along = random(2 * distance + 1) - distance;
      const across = (random(2) ? 1 : -1) * (distance - Math.abs(along));
      const [X, Y] = heading % 2 === 0 ? [along, across] : [across, along];
      const first = turned(heading, randomTurn(random));
      const [k, c, b] = [randomBlocks(random), randomBlocks(random), randomBlocks(random)];
      // From the lead-in's end to the start of the loop: s1 sideways, s2 along the old heading's axis.
      const [dx, dy] = [X - HEADINGS[first][0] * k - x, Y - HEADINGS[first][1] * k - y];
      const [s1, s2] = [dx * HEADINGS[first][0] + dy * HEADINGS[first][1], dx * hx + dy * hy];
      if (!s1 || !s2) continue;
      const sideways = s1 > 0 ? first : (first + 2) % 4;
      const onward = s2 > 0 ? heading : (heading + 2) % 4;
      const turn = turnTo(onward, first);
      const connector = [turnTo(heading, sideways) + Math.abs(s1), turnTo(sideways, onward) + Math.abs(s2)];
      const loop = [k + c, b, c, b].map((blocks) => turn + blocks);
      const hit = firstRevisit([...connector, ...loop], lead);
      if (hit?.index === 5 && hit.norm === distance) return [...lead.text, ...connector, ...loop, ...tail];
    }
  }
  return undefined;
}

/** Four turns the same way at the start, then instructions that are never reached. */
function loopFirst(distance: number, count: number, random: Random): string[] {
  // Four turns the same way: north a, east b, south c, west d. The last crosses the first walk at
  // distance a - c from the start, and nothing before it touches an earlier block (c <= a, d >= b).
  const turn = randomTurn(random);
  const c = randomBlocks(random);
  const [a, b] = [distance + c, randomBlocks(random)];
  const text = [a, b, c, b + random(10)].map((blocks) => turn + blocks);
  // Never reached: the walk ends at the fourth instruction.
  while (text.length < count) text.push(randomTurn(random) + randomBlocks(random));
  return text;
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
      // From 7 instructions: a lead-in, the loop and a tail. If that never works out, the loop comes first.
      if (count >= 7) {
        const tail = random(1 + Math.floor((count - 6) / 4));
        for (let m = count - 6 - tail; ; m = Math.floor(m / 2)) {
          const text = looped(distance, count, m, random);
          if (text) return { input: text.join(', ') };
          if (m === 0) break;
        }
      }
      const text = loopFirst(distance, count, random);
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
