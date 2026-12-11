import { Part, Solver, Step } from '../../puzzle';

export interface Item {
  name: string;
  cost: number;
  damage: number;
  armor: number;
}
export interface Boss {
  hp: number;
  damage: number;
  armor: number;
}
export interface Shop {
  weapons: Item[];
  armors: Item[];
  rings: Item[];
}

export const PLAYER_HP = 100;
/** Items per kind of shop section: 10 weapons, 10 armors and 10 rings are about 6000 loadouts. */
export const MAX_ITEMS = 10;

/**
 * Made up by us, with the shape of the puzzle's shop (weapons, armor, rings) but not its items. It is
 * used unless the input has a shop section of its own, so a user can paste the real table.
 */
export const MADE_UP_SHOP: Shop = {
  weapons: [
    { name: 'Twig', cost: 5, damage: 3, armor: 0 },
    { name: 'Club', cost: 12, damage: 5, armor: 0 },
    { name: 'Spear', cost: 30, damage: 7, armor: 0 },
  ],
  armors: [
    { name: 'Rags', cost: 10, damage: 0, armor: 1 },
    { name: 'Hide', cost: 35, damage: 0, armor: 2 },
  ],
  rings: [
    { name: 'Ruby', cost: 20, damage: 1, armor: 0 },
    { name: 'Opal', cost: 45, damage: 2, armor: 0 },
    { name: 'Jade', cost: 25, damage: 0, armor: 1 },
    { name: 'Onyx', cost: 60, damage: 0, armor: 2 },
  ],
};

export interface ShopView {
  part: Part;
  boss: Boss;
  /** True when the shop is the made-up one, false when the input has its own. */
  madeUp: boolean;
  /** Loadouts looked at so far, of `total`. */
  considered: number;
  total: number;
  /** The loadout being looked at: the item names, and the sums. Absent at the start. */
  loadout?: { names: string[]; cost: number; damage: number; armor: number };
  /** Turns the player needs to kill the boss, and turns the boss needs to kill the player. */
  ours?: number;
  theirs?: number;
  wins?: boolean;
  /** The best cost so far, null for none yet. */
  best: number | null;
}

const show = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);
const SECTIONS = { weapons: 'weapons', armor: 'armors', rings: 'rings' } as const;

/**
 * The boss, one stat per line: `Hit Points: 12`, `Damage: 7`, `Armor: 2`. Optionally a shop after it, as
 * sections `Weapons:`, `Armor:` and `Rings:` (anything after the colon, such as column titles, is ignored)
 * with one item per line: its name, then cost, damage and armor as numbers. Without a section the made-up
 * shop is used. With any section, only the items given exist; Armor and Rings may be left out.
 */
export function parse(input: string): { boss: Boss; shop: Shop; madeUp: boolean } {
  const stats: Partial<Record<'hp' | 'damage' | 'armor', number>> = {};
  const shop: Shop = { weapons: [], armors: [], rings: [] };
  let section: keyof Shop | undefined;
  let sections = 0;
  for (const raw of input.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const stat = /^(hit points|damage|armor):\s*(\d+)$/i.exec(line);
    if (stat) {
      const key = stat[1].toLowerCase() === 'hit points' ? 'hp' : (stat[1].toLowerCase() as 'damage' | 'armor');
      if (key in stats) throw new Error(`The boss has "${stat[1]}" twice`);
      stats[key] = Number(stat[2]);
      continue;
    }
    const head = /^(weapons|armor|rings):/i.exec(line);
    if (head) {
      section = SECTIONS[head[1].toLowerCase() as keyof typeof SECTIONS];
      sections++;
      continue;
    }
    const item = /^(.+?)\s+(\d+)\s+(\d+)\s+(\d+)$/.exec(line);
    if (!item) throw new Error(`Cannot read this line: "${show(line)}"`);
    if (!section) throw new Error(`The item "${show(item[1])}" is not in a shop section (Weapons:, Armor: or Rings:)`);
    shop[section].push({ name: item[1], cost: Number(item[2]), damage: Number(item[3]), armor: Number(item[4]) });
  }
  if (stats.hp === undefined) throw new Error('The boss has no "Hit Points:" line');
  if (stats.damage === undefined) throw new Error('The boss has no "Damage:" line');
  if (stats.armor === undefined) throw new Error('The boss has no "Armor:" line');
  if (stats.hp < 1) throw new Error('The boss needs at least 1 hit point');
  if (sections && !shop.weapons.length) throw new Error('The shop has no weapons: the player must pick one');
  for (const [kind, items] of Object.entries(shop)) {
    if (items.length > MAX_ITEMS) throw new Error(`The shop has ${items.length} ${kind}, at most ${MAX_ITEMS} are allowed`);
  }
  return { boss: { hp: stats.hp, damage: stats.damage, armor: stats.armor }, shop: sections ? shop : MADE_UP_SHOP, madeUp: !sections };
}

/** The ways to pick rings: none, one, or two different ones. */
const ringSets = (rings: Item[]): Item[][] => [
  [],
  ...rings.map((r) => [r]),
  ...rings.flatMap((a, i) => rings.slice(i + 1).map((b) => [a, b])),
];

/**
 * Tries every loadout: one weapon, no or one armor, no to two different rings. Nobody needs to be
 * simulated round by round. A hit does max(1, attack - armor), so it takes ceil(hp / hit) turns to kill,
 * and the player, who strikes first, wins exactly when `ours <= theirs`. Part 1 keeps the cheapest
 * winning loadout, part 2 the dearest losing one. The answer is null if no loadout qualifies.
 */
export function shop(part: Part): Solver<ShopView> {
  return function* (input) {
    const { boss, shop, madeUp } = parse(input);
    const sets = ringSets(shop.rings);
    const armors: (Item | undefined)[] = [undefined, ...shop.armors];
    const total = shop.weapons.length * armors.length * sets.length;
    let considered = 0;
    let best: number | null = null;
    const step = (line: string, vars: Step['vars'], more: Partial<ShopView> = {}): Step<ShopView> => ({
      line,
      vars,
      view: { part, boss, madeUp, considered, total, best, ...more },
    });

    yield step('start', { loadouts: total });
    for (const weapon of shop.weapons) {
      for (const armorItem of armors) {
        for (const rings of sets) {
          const items = armorItem ? [weapon, armorItem, ...rings] : [weapon, ...rings];
          const cost = items.reduce((sum, i) => sum + i.cost, 0);
          const damage = items.reduce((sum, i) => sum + i.damage, 0);
          const armor = items.reduce((sum, i) => sum + i.armor, 0);
          const ours = Math.ceil(boss.hp / Math.max(1, damage - boss.armor));
          const theirs = Math.ceil(PLAYER_HP / Math.max(1, boss.damage - armor));
          const wins = ours <= theirs;
          considered++;
          const loadout = { names: items.map((i) => i.name), cost, damage, armor };
          const better = part === 1 ? wins && (best === null || cost < best) : !wins && (best === null || cost > best);
          yield step('fight', { cost, damage, armor, ours, theirs, wins: wins ? 'yes' : 'no' }, { loadout, ours, theirs, wins });
          if (better) {
            best = cost;
            yield step('better', { best }, { loadout, ours, theirs, wins });
          }
        }
      }
    }
    yield step('done', { best: best ?? 'none' });
    return best;
  };
}
