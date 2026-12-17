import { seededRandom } from '../../../shared/algorithms/rng';
import { Field, InputGenerator, Part } from '../../puzzle';
import { DIRECTIONS, key } from './solver';

const MAX_MOVES = 10_000;
const fields: readonly Field[] = [
  {
    name: 'houses',
    label: 'Answer',
    min: 1,
    max: MAX_MOVES + 1,
    default: 2000,
  },
  { name: 'moves', label: 'Moves', min: 1, max: MAX_MOVES, default: 8000 },
];

type Random = (bound: number) => number;

const ARROWS = Object.keys(DIRECTIONS);

/**
 * The moves of one courier that reaches `fresh` new houses and makes `wasted` moves onto houses it has
 * already been to. `up` is 1 for a courier that works its way up from the start, -1 for one going down.
 *
 * New houses come in rows: step up (or down) onto a row nobody has been to, walk a few houses sideways
 * in one direction, step on to the next row. So a new house is never visited twice by accident. Wasted
 * moves are excursions: a few steps over the courier's own houses and the same steps back, plus, if the
 * count is odd, one last step onto a neighbouring own house.
 */
function walk(
  fresh: number,
  wasted: number,
  up: 1 | -1,
  random: Random,
): string {
  const vertical = up === 1 ? '^' : 'v';
  if (fresh === 0) return '^v'.repeat(wasted).slice(0, wasted); // between the start and the other courier's first house
  const excursions: number[][] = Array.from({ length: fresh + 1 }, () => []);
  for (let pairs = wasted >> 1; pairs > 0;) {
    const length = Math.min(pairs, 1 + random(4));
    excursions[1 + random(fresh)].push(length);
    pairs -= length;
  }
  const own = new Set([key(0, 0)]);
  let [x, y] = [0, 0];
  const step = (arrow: string) => {
    x += DIRECTIONS[arrow][0];
    y += DIRECTIONS[arrow][1];
  };
  const neighbours = () =>
    ARROWS.filter((a) =>
      own.has(key(x + DIRECTIONS[a][0], y + DIRECTIONS[a][1])),
    );
  let text = '';
  let sideways = '>';
  let run = 0;
  for (let i = 1; i <= fresh; i++) {
    let arrow = vertical;
    if (i > 1 && run > 0) arrow = sideways;
    if (arrow === vertical) {
      sideways = '<>'[random(2)];
      run = random(6);
    } else run--;
    step(arrow);
    own.add(key(x, y));
    text += arrow;
    for (const length of excursions[i]) {
      let out = '';
      for (let k = 0; k < length; k++) {
        const options = neighbours();
        const next = options[random(options.length)];
        step(next);
        out += next;
      }
      // Back the way it came: every arrow reversed, in reverse order.
      const back = [...out]
        .reverse()
        .map((a) =>
          ARROWS.find(
            (b) =>
              DIRECTIONS[b][0] === -DIRECTIONS[a][0] &&
              DIRECTIONS[b][1] === -DIRECTIONS[a][1],
          ),
        );
      for (const a of back) step(a!);
      text += out + back.join('');
    }
  }
  if (wasted % 2) {
    const options = neighbours();
    text += options[random(options.length)];
  }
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
    const { houses, moves } = values;
    const impossible = (error: string) =>
      ({ error, kind: 'impossible' }) as const;
    // Feasible for both parts, checked against every input of up to 8 moves: 2 to moves + 1 houses.
    // The first move always leaves the start house, and every move adds at most one house. Any count in
    // between works: walk onto new houses at some moves and over visited ones at the rest.
    if (houses > moves + 1)
      return impossible(`${moves} moves visit at most ${moves + 1} houses.`);
    if (houses < 2)
      return impossible(
        'The first move always leaves the start house, so at least 2 houses are visited.',
      );
    const random = seededRandom(seed);
    const fresh = houses - 1;
    if (part === 1) return { input: walk(fresh, moves - fresh, 1, random) };
    // Courier 1 takes the odd moves and goes up, courier 2 takes the even ones and goes down: they only
    // share the start house. Courier 1 always has a new house; courier 2 too, unless only one is wanted.
    const first = Math.ceil(moves / 2);
    const second = moves - first;
    const low = Math.max(1, fresh - second);
    const high = fresh === 1 ? 1 : Math.min(first, fresh - 1);
    const one = low + random(high - low + 1);
    const a = walk(one, first - one, 1, random);
    const b = walk(fresh - one, second - (fresh - one), -1, random);
    return {
      input: Array.from(
        { length: moves },
        (_, i) => (i % 2 ? b : a)[i >> 1],
      ).join(''),
    };
  },
};
