import { Part } from '../../puzzle';
import { example } from './example';
import { Boss, Item, MADE_UP_SHOP, MAX_ITEMS, Shop, parse, shop } from './solver';

function run(part: Part, input: string) {
  const solver = shop(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The input text of a boss, with a shop section if given. */
function text(boss: Boss, s?: Shop) {
  const lines = [`Hit Points: ${boss.hp}`, `Damage: ${boss.damage}`, `Armor: ${boss.armor}`];
  const section = (title: string, items: Item[]) =>
    items.length ? [title, ...items.map((i) => `${i.name} ${i.cost} ${i.damage} ${i.armor}`)] : [];
  if (s) lines.push('', ...section('Weapons:', s.weapons), ...section('Armor:', s.armors), ...section('Rings:', s.rings));
  return lines.join('\n');
}

/** Independent: a fight round by round, and loadouts from bit masks over the rings. */
function fight(damage: number, armor: number, boss: Boss) {
  let mine = 100;
  let theirs = boss.hp;
  for (;;) {
    theirs -= Math.max(1, damage - boss.armor);
    if (theirs <= 0) return true;
    mine -= Math.max(1, boss.damage - armor);
    if (mine <= 0) return false;
  }
}
function brute(s: Shop, boss: Boss) {
  let cheapestWin = Infinity;
  let dearestLoss = -1;
  for (const w of s.weapons) {
    for (let a = -1; a < s.armors.length; a++) {
      for (let mask = 0; mask < 1 << s.rings.length; mask++) {
        const items = [w, ...(a >= 0 ? [s.armors[a]] : []), ...s.rings.filter((_, i) => mask >> i & 1)];
        if (items.length - 1 - (a >= 0 ? 1 : 0) > 2) continue;
        const cost = items.reduce((t, i) => t + i.cost, 0);
        const win = fight(items.reduce((t, i) => t + i.damage, 0), items.reduce((t, i) => t + i.armor, 0), boss);
        if (win) cheapestWin = Math.min(cheapestWin, cost);
        else dearestLoss = Math.max(dearestLoss, cost);
      }
    }
  }
  return [cheapestWin === Infinity ? null : cheapestWin, dearestLoss < 0 ? null : dearestLoss];
}

/** A small deterministic random generator. */
function random(seed: number) {
  return (n: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % n;
  };
}
function randomItems(r: (n: number) => number, kind: string, count: number, damage: number, armor: number): Item[] {
  return Array.from({ length: count }, (_, i) => ({
    name: `${kind} ${i}`,
    cost: 1 + r(90),
    damage: r(damage + 1),
    armor: r(armor + 1),
  }));
}

describe('2015 day 21', () => {
  it('knows the example', () => {
    expect(run(1, example).answer).toBe(brute(MADE_UP_SHOP, { hp: 45, damage: 9, armor: 2 })[0]);
    expect(run(2, example).answer).toBe(brute(MADE_UP_SHOP, { hp: 45, damage: 9, armor: 2 })[1]);
    expect(run(1, example).answer).toBe(30);
    expect(run(2, example).answer).toBe(125);
  });

  it('agrees with a round by round fight on random bosses, made-up shop', () => {
    const r = random(7);
    for (let n = 0; n < 300; n++) {
      const boss = { hp: 1 + r(150), damage: r(14), armor: r(9) };
      const [one, two] = brute(MADE_UP_SHOP, boss);
      expect(run(1, text(boss)).answer).toBe(one);
      expect(run(2, text(boss)).answer).toBe(two);
    }
  });

  it('agrees with a round by round fight on random shops and bosses', () => {
    const r = random(99);
    for (let n = 0; n < 150; n++) {
      const s = {
        weapons: randomItems(r, 'W', 1 + r(4), 8, 0),
        armors: randomItems(r, 'A', r(4), 0, 5),
        rings: randomItems(r, 'R', r(5), 4, 4).map((i) => (r(3) ? i : { ...i, damage: i.damage + 2, armor: 1 })),
      };
      const boss = { hp: 1 + r(200), damage: r(15), armor: r(9) };
      const [one, two] = brute(s, boss);
      expect(run(1, text(boss, s)).answer).toBe(one);
      expect(run(2, text(boss, s)).answer).toBe(two);
    }
  });

  it('answers null when no loadout wins, or none loses', () => {
    expect(run(1, 'Hit Points: 500\nDamage: 100\nArmor: 50').answer).toBeNull();
    expect(run(2, 'Hit Points: 1\nDamage: 0\nArmor: 0').answer).toBeNull();
  });

  it('reads a shop section, with column titles and the order of the lines free', () => {
    const input = [
      'Armor: 1',
      'Weapons:   Cost  Damage  Armor',
      'Big Stick   9   7  0',
      '',
      'Armor:      Cost  Damage  Armor',
      'Pot Lid  5  0  2',
      'Hit Points: 20\r',
      'Rings:',
      'Tiny Ring  3  1  0',
      'Damage: 6',
    ].join('\n');
    const { boss, shop: s, madeUp } = parse(input);
    expect(boss).toEqual({ hp: 20, damage: 6, armor: 1 });
    expect(madeUp).toBe(false);
    expect(s.weapons).toEqual([{ name: 'Big Stick', cost: 9, damage: 7, armor: 0 }]);
    expect(s.armors).toEqual([{ name: 'Pot Lid', cost: 5, damage: 0, armor: 2 }]);
    expect(s.rings).toEqual([{ name: 'Tiny Ring', cost: 3, damage: 1, armor: 0 }]);
  });

  it('uses only the shop given, and the made-up one otherwise', () => {
    expect(parse(example).madeUp).toBe(true);
    expect(parse(`${example}\nWeapons:\nStick 4 2 0`).shop).toEqual({
      weapons: [{ name: 'Stick', cost: 4, damage: 2, armor: 0 }],
      armors: [],
      rings: [],
    });
  });

  it('makes one fight step per loadout, plus a step for each improvement', () => {
    const { steps } = run(1, example);
    const fights = steps.filter((s) => s.line === 'fight');
    expect(fights).toHaveLength(3 * 3 * 11);
    expect(steps[0]).toMatchObject({ line: 'start', vars: { loadouts: 99 } });
    expect(steps.at(-1)).toMatchObject({ line: 'done', vars: { best: 30 } });
    expect(steps.length).toBeLessThan(99 + 20);
    expect(steps.filter((s) => s.line === 'better').length).toBeGreaterThan(0);
  });

  it('steps by pseudocode line name and shows the sums of the loadout', () => {
    const { steps } = run(1, example);
    expect(new Set(steps.map((s) => s.line))).toEqual(new Set(['start', 'fight', 'better', 'done']));
    expect(steps[1].view).toMatchObject({
      considered: 1,
      loadout: { names: ['Twig'], cost: 5, damage: 3, armor: 0 },
      ours: 45,
      theirs: 12,
      wins: false,
    });
  });

  it('is deterministic', () => {
    expect(run(2, example)).toEqual(run(2, example));
  });

  it('handles the biggest shop quickly', () => {
    const r = random(3);
    const big = { weapons: randomItems(r, 'W', MAX_ITEMS, 9, 0), armors: randomItems(r, 'A', MAX_ITEMS, 0, 6), rings: randomItems(r, 'R', MAX_ITEMS, 4, 4) };
    const start = performance.now();
    const { steps } = run(2, text({ hp: 110, damage: 8, armor: 2 }, big));
    expect(performance.now() - start).toBeLessThan(2000);
    expect(steps.length).toBeLessThan(2 * 10 * 11 * 56 + 2);
  });

  it.each([
    ['', 'The boss has no "Hit Points:" line'],
    ['Hit Points: 10\nDamage: 3', 'The boss has no "Armor:" line'],
    ['Damage: 3\nArmor: 1', 'The boss has no "Hit Points:" line'],
    ['Hit Points: 10\nArmor: 1', 'The boss has no "Damage:" line'],
    ['Hit Points: 10\nHit Points: 11\nDamage: 3\nArmor: 1', 'twice'],
    ['Hit Points: 0\nDamage: 3\nArmor: 1', 'at least 1 hit point'],
    ['Hit Points: ten\nDamage: 3\nArmor: 1', 'Cannot read this line: "Hit Points: ten"'],
    ['Hit Points: -3\nDamage: 3\nArmor: 1', 'Cannot read this line'],
    [`${example}\nStick 4 2 0`, 'is not in a shop section'],
    [`${example}\nWeapons:\nStick 4 2`, 'Cannot read this line: "Stick 4 2"'],
    [`${example}\nWeapons:\nStick 4 2 x`, 'Cannot read this line'],
    [`${example}\nArmor:\nPot 4 0 1`, 'The shop has no weapons'],
    [`${example}\nWeapons:\n${'W 1 1 0\n'.repeat(MAX_ITEMS + 1)}`, `The shop has ${MAX_ITEMS + 1} weapons, at most ${MAX_ITEMS}`],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
