import { Part, Solver, Step } from '../../puzzle';

/** The length of the race in seconds. */
export const RACE = 2503;
/** More reindeer than this do not fit the panel on a phone. */
export const MAX_REINDEER = 12;
/** Seconds of part 2 that get a step each; after that a step every `SAMPLE` seconds. */
export const DETAIL_STEPS = 30;
export const SAMPLE = 100;
/** Changes of the lead shown after the detailed seconds; later ones are skipped. */
export const MAX_LEAD_CHANGES = 100;

export interface Reindeer {
  name: string;
  speed: number;
  fly: number;
  rest: number;
}

export interface RaceView {
  part: Part;
  seconds: number;
  /** The second just played (the race length in part 1). */
  second: number;
  names: string[];
  /** Distance of each reindeer so far; undefined in part 1 until it is measured. */
  distance: (number | undefined)[];
  /** Whether each reindeer flew this second; empty in part 1. */
  flying: boolean[];
  /** Points of each reindeer; empty in part 1. */
  points: number[];
  /** What the step reads: one reindeer, or all of them. Absent at start and end. */
  reading?: number | 'all';
}

const LINE = /^(\w+) can fly (\d{1,3}) km\/s for (\d{1,4}) seconds, but then must rest for (\d{1,4}) seconds\.$/;

const clip = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

/** The reindeer, in order of appearance. Blank lines are skipped. */
export function parse(input: string): Reindeer[] {
  const found: Reindeer[] = [];
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const match = LINE.exec(text);
    if (!match) throw new Error(`Line ${i + 1} is not a reindeer: "${clip(text)}"`);
    const [speed, fly, rest] = [match[2], match[3], match[4]].map(Number);
    if (fly < 1) throw new Error(`Line ${i + 1}: a reindeer must fly for at least 1 second`);
    if (found.length === MAX_REINDEER) {
      throw new Error(`Line ${i + 1}: too many reindeer, at most ${MAX_REINDEER} fit here`);
    }
    found.push({ name: match[1], speed, fly, rest });
  }
  if (!found.length) throw new Error('The input has no reindeer');
  return found;
}

/** Whole cycles of flying and resting, plus the flying in the part cycle that is left. */
export const distanceAfter = ({ speed, fly, rest }: Reindeer, seconds: number) =>
  (Math.floor(seconds / (fly + rest)) * fly + Math.min(seconds % (fly + rest), fly)) * speed;

export function race(part: Part, seconds: number = RACE): Solver<RaceView> {
  return function* (input) {
    const deer = parse(input);
    const names = deer.map((r) => r.name);
    const distance: (number | undefined)[] = part === 1 ? deer.map(() => undefined) : deer.map(() => 0);
    const points = deer.map(() => 0);
    const step = (line: string, second: number, flying: boolean[], vars: Step['vars'], reading?: RaceView['reading']): Step<RaceView> => ({
      line,
      vars,
      view: {
        part, seconds, second, names, distance: [...distance], flying,
        points: part === 1 ? [] : [...points],
        reading,
      },
    });

    yield step('start', part === 1 ? seconds : 0, [], {});
    if (part === 1) {
      let best = 0;
      for (const [i, r] of deer.entries()) {
        const d = distanceAfter(r, seconds);
        distance[i] = d;
        best = Math.max(best, d);
        yield step('measure', seconds, [], { r: r.name, d, best }, i);
      }
      yield step('done', seconds, [], { best });
      return best;
    }

    const flying = deer.map(() => false);
    let leaders = '';
    let changes = 0;
    for (let s = 1; s <= seconds; s++) {
      const detail = s <= DETAIL_STEPS;
      for (const [i, r] of deer.entries()) {
        flying[i] = (s - 1) % (r.fly + r.rest) < r.fly;
        if (flying[i]) distance[i]! += r.speed;
      }
      if (detail) yield step('move', s, [...flying], { s }, 'all');
      const lead = Math.max(...(distance as number[]));
      const now: number[] = [];
      for (let i = 0; i < deer.length; i++) {
        if (distance[i] === lead) {
          points[i]++;
          now.push(i);
        }
      }
      const key = now.join();
      const changed = key !== leaders && !detail && changes < MAX_LEAD_CHANGES;
      if (changed) changes++;
      leaders = key;
      if (detail || changed || s % SAMPLE === 0 || s === seconds) {
        yield step('award', s, [...flying], { s, lead }, 'all');
      }
    }
    const best = Math.max(...points);
    yield step('done', seconds, [...flying], { best });
    return best;
  };
}
