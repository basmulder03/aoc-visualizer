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
 * A persistent random walk of one courier with `fresh` new houses and `wasted` moves onto houses it has
 * been to. Each move is new or wasted by chance, in proportion to what is left of each, and keeps the
 * heading most of the time. New houses drift towards `up`; with `confined` the courier never leaves its
 * own side of the start row, so two couriers cannot meet. Gives undefined when it boxes itself in.
 */
function roam(
  fresh: number,
  wasted: number,
  up: 1 | -1,
  confined: boolean,
  random: Random,
): string | undefined {
  const drift = up === 1 ? '^' : 'v';
  const own = new Set([key(0, 0)]);
  let [x, y] = [0, 0];
  let heading = drift;
  let text = '';
  const pick = (options: string[], weight: (a: string) => number) => {
    if (options.includes(heading) && random(100) < 45) return heading;
    const total = options.reduce((sum, a) => sum + weight(a), 0);
    let at = random(total);
    for (const a of options) if ((at -= weight(a)) < 0) return a;
    return options[0];
  };
  const at = (a: string) => [x + DIRECTIONS[a][0], y + DIRECTIONS[a][1]];
  while (fresh + wasted > 0) {
    let isFresh = wasted === 0 || (fresh > 0 && random(fresh + wasted) < fresh);
    let options = ARROWS.filter((a) => {
      const [nx, ny] = at(a);
      const seen = own.has(key(nx, ny));
      return isFresh ? !seen && (!confined || ny * up > 0) : seen;
    });
    if (options.length === 0) {
      if (isFresh && wasted > 0 && text) {
        isFresh = false;
        options = ARROWS.filter((a) =>
          own.has(key(...(at(a) as [number, number]))),
        );
      } else return undefined;
    }
    const arrow = pick(options, (a) =>
      a === drift && isFresh && confined ? 2 : 1,
    );
    [x, y] = at(arrow);
    own.add(key(x, y));
    heading = arrow;
    text += arrow;
    if (isFresh) fresh--;
    else wasted--;
  }
  return text;
}

/**
 * The moves of one courier that reaches `fresh` new houses and makes `wasted` moves onto houses it has
 * already been to. `up` is 1 for a courier that works its way up from the start, -1 for one going down.
 *
 * New houses are found by random steps up (or down) onto a row nobody has been to, or sideways onto an
 * unseen house, so a new house is never visited twice by accident. Wasted moves are excursions: a few
 * steps over the courier's own houses and the same steps back, plus, if the count is odd, one last step
 * onto a neighbouring own house.
 */
function tidyWalk(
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
  for (let i = 1; i <= fresh; i++) {
    // The courier never steps back down, so it is always on the newest row and the step up is always
    // onto an unseen house. Sideways steps are only taken onto unseen houses, so a row is never walked
    // back over. That makes every new house fresh and keeps the courier on its own side of the start row.
    let options = [vertical];
    if (i > 1)
      for (const a of '<>')
        if (!own.has(key(x + DIRECTIONS[a][0], y))) options.push(a);
    // Not the same step again too often: after an up, half as likely; after three the same sideways, too.
    const tail = text.slice(-3);
    const again =
      tail[2] === vertical
        ? 2
        : tail[0] === tail[1] && tail[1] === tail[2]
          ? 2
          : 0;
    if (options.length > 1 && again && random(again) > 0)
      options = options.filter((a) => a !== tail[2]);
    const arrow = i === 1 ? vertical : options[random(options.length)];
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

function walk(
  fresh: number,
  wasted: number,
  up: 1 | -1,
  confined: boolean,
  random: Random,
): string {
  if (fresh > 0) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const text = roam(fresh, wasted, up, confined, random);
      if (text !== undefined) return text;
    }
  }
  return tidyWalk(fresh, wasted, up, random);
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
    if (part === 1)
      return { input: walk(fresh, moves - fresh, 1, false, random) };
    // Courier 1 takes the odd moves and goes up, courier 2 takes the even ones and goes down: they only
    // share the start house. Courier 1 always has a new house; courier 2 too, unless only one is wanted.
    const first = Math.ceil(moves / 2);
    const second = moves - first;
    const low = Math.max(1, fresh - second);
    const high = fresh === 1 ? 1 : Math.min(first, fresh - 1);
    const one = low + random(high - low + 1);
    const a = walk(one, first - one, 1, true, random);
    const b = walk(fresh - one, second - (fresh - one), -1, true, random);
    return {
      input: Array.from(
        { length: moves },
        (_, i) => (i % 2 ? b : a)[i >> 1],
      ).join(''),
    };
  },
};
