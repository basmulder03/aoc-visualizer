import { Part, Solver, Step } from '../../puzzle';
import { MinHeap } from './heap';

export const PLAYER_HP = 50;
export const PLAYER_MANA = 500;
/** Caps on every number in the input, so the search stays small enough for a browser tab. */
export const MAX_BOSS_HP = 1000;
export const MAX_BOSS_DAMAGE = 1000;
export const MAX_PLAYER_HP = 1000;
export const MAX_PLAYER_MANA = 1000;
/** The search gives up after this many distinct states, each of which holds a path back to the start. */
export const MAX_STATES = 200_000;

/** Our own table of the five spells. `turns` is how long an effect lasts, 0 for an instant spell. */
export const SPELLS = [
  { name: 'Missile', letter: 'M', cost: 53, damage: 4, heal: 0, turns: 0 },
  { name: 'Drain', letter: 'D', cost: 73, damage: 2, heal: 2, turns: 0 },
  { name: 'Shield', letter: 'S', cost: 113, damage: 0, heal: 0, turns: 6 },
  { name: 'Poison', letter: 'P', cost: 173, damage: 0, heal: 0, turns: 6 },
  { name: 'Recharge', letter: 'R', cost: 229, damage: 0, heal: 0, turns: 5 },
] as const;
/** Index of the first of the three timed spells, whose timers are in the same order. */
const SHIELD = 2;
const SHIELD_ARMOR = 7;
const POISON_DAMAGE = 3;
const RECHARGE_MANA = 101;

/** The state at the start of a player turn. `timers` are the turns left of shield, poison, recharge. */
interface State {
  hp: number;
  mana: number;
  boss: number;
  timers: readonly number[];
}
interface Node extends State {
  spent: number;
  won: boolean;
  /** Index into SPELLS of the cast that led here, and the node before it. */
  spell?: number;
  parent?: Node;
}

export interface DuelView {
  part: Part;
  bossDamage: number;
  /** The state being expanded; absent at the start. */
  state?: State;
  spent: number;
  /** Indices into SPELLS cast so far, in order. */
  spells: number[];
  frontier: number;
  seen: number;
  /** The least mana that wins, null until found. */
  best: number | null;
}

const show = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

/**
 * The boss, one stat per line: `Hit Points: 71` and `Damage: 10`. Optionally the player, with
 * `Player Hit Points: 50` and `Player Mana: 500` (our own lines, for small tests); they default to 50 and 500.
 */
export function parse(input: string) {
  const found: Record<string, number> = {};
  const keys: Record<string, string> = {
    'hit points': 'Hit Points',
    damage: 'Damage',
    'player hit points': 'Player Hit Points',
    'player mana': 'Player Mana',
  };
  for (const raw of input.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^(hit points|damage|player hit points|player mana):\s*(\d+)$/i.exec(line);
    if (!m) throw new Error(`Cannot read this line: "${show(line)}"`);
    const key = m[1].toLowerCase();
    if (key in found) throw new Error(`"${keys[key]}" is given twice`);
    found[key] = Number(m[2]);
  }
  if (found['hit points'] === undefined) throw new Error('The boss has no "Hit Points:" line');
  if (found['damage'] === undefined) throw new Error('The boss has no "Damage:" line');
  if (found['hit points'] < 1) throw new Error('The boss needs at least 1 hit point');
  const hp = found['player hit points'] ?? PLAYER_HP;
  if (hp < 1) throw new Error('The player needs at least 1 hit point');
  const caps = [
    ['hit points', MAX_BOSS_HP],
    ['damage', MAX_BOSS_DAMAGE],
    ['player hit points', MAX_PLAYER_HP],
    ['player mana', MAX_PLAYER_MANA],
  ] as const;
  for (const [key, max] of caps) {
    if (found[key] > max) throw new Error(`"${keys[key]}" can be at most ${max}, not ${found[key]}`);
  }
  return { boss: found['hit points'], damage: found['damage'], hp, mana: found['player mana'] ?? PLAYER_MANA };
}

/**
 * Best-first search over the states at the start of a player turn, cheapest mana spent first, so the first
 * win taken from the queue is the cheapest. A state seen before (same hit points, mana, boss hit points
 * and timers) is skipped: it was reached with no more mana spent. A turn is a player turn plus a boss turn.
 * Part 2 (hard mode) costs the player 1 hit point at the start of each player turn. The answer is null if
 * no sequence of spells wins.
 */
export function duel(part: Part): Solver<DuelView> {
  return function* (input) {
    const start = parse(input);
    const hard = part === 2;
    const frontier = new MinHeap<Node>();
    const seen = new Set<string>();
    let best: number | null = null;
    const path = (node: Node) => {
      const spells: number[] = [];
      for (let n: Node | undefined = node; n?.spell !== undefined; n = n.parent) spells.push(n.spell);
      return spells.reverse();
    };
    const step = (line: string, vars: Step['vars'], node?: Node): Step<DuelView> => ({
      line,
      vars,
      view: {
        part,
        bossDamage: start.damage,
        state: node && { hp: node.hp, mana: node.mana, boss: node.boss, timers: node.timers },
        spent: node?.spent ?? 0,
        spells: node ? path(node) : [],
        frontier: frontier.size,
        seen: seen.size,
        best,
      },
    });
    /** Runs the effects for one turn: returns the armor in force this turn, and the state after it. */
    const tick = (s: State) => {
      const [shield, poison, recharge] = s.timers;
      const next: State = {
        hp: s.hp,
        mana: s.mana + (recharge > 0 ? RECHARGE_MANA : 0),
        boss: s.boss - (poison > 0 ? POISON_DAMAGE : 0),
        timers: [Math.max(0, shield - 1), Math.max(0, poison - 1), Math.max(0, recharge - 1)],
      };
      return { armor: shield > 0 ? SHIELD_ARMOR : 0, next };
    };

    frontier.push(0, { hp: start.hp, mana: start.mana, boss: start.boss, timers: [0, 0, 0], spent: 0, won: false });
    yield step('start', { hp: start.hp, mana: start.mana, 'boss hp': start.boss });
    for (let node = frontier.pop(); node; node = frontier.pop()) {
      if (node.won) {
        best = node.spent;
        yield step('win', { mana: best }, node);
        return best;
      }
      const key = `${node.hp} ${node.mana} ${node.boss} ${node.timers}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (seen.size > MAX_STATES) throw new Error(`The search met too many states (more than ${MAX_STATES}): this boss is too strong to search`);
      yield step('pop', { spent: node.spent, hp: node.hp, mana: node.mana, 'boss hp': node.boss, queued: frontier.size }, node);

      const hp = node.hp - (hard ? 1 : 0);
      if (hp <= 0) continue;
      const { next: now } = tick({ ...node, hp });
      if (now.boss <= 0) {
        frontier.push(node.spent, { ...node, won: true });
        continue;
      }
      for (const [i, spell] of SPELLS.entries()) {
        const running = i >= SHIELD && now.timers[i - SHIELD] > 0;
        if (spell.cost > now.mana || running) continue;
        const cast: State = {
          hp: now.hp + spell.heal,
          mana: now.mana - spell.cost,
          boss: now.boss - spell.damage,
          timers: now.timers.map((t, k) => (k === i - SHIELD ? spell.turns : t)),
        };
        const spent = node.spent + spell.cost;
        const child = { spent, won: false, spell: i, parent: node };
        if (cast.boss <= 0) {
          frontier.push(spent, { ...cast, ...child, won: true });
          continue;
        }
        const { armor, next } = tick(cast);
        if (next.boss <= 0) {
          frontier.push(spent, { ...next, ...child, won: true });
          continue;
        }
        next.hp -= Math.max(1, start.damage - armor);
        if (next.hp > 0) frontier.push(spent, { ...next, ...child });
      }
    }
    yield step('done', { answer: 'none' });
    return null;
  };
}
