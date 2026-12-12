import { Part } from '../../puzzle';
import { example } from './example';
import { MinHeap } from './heap';
import { duel, MAX_BOSS_DAMAGE, MAX_BOSS_HP, MAX_PLAYER_HP, MAX_PLAYER_MANA, MAX_STATES, parse } from './solver';

function run(part: Part, input: string) {
  const solver = duel(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const text = (boss: number, damage: number, hp?: number, mana?: number) =>
  [`Hit Points: ${boss}`, `Damage: ${damage}`, ...(hp ? [`Player Hit Points: ${hp}`] : []), ...(mana ? [`Player Mana: ${mana}`] : [])].join('\n');

/**
 * Independent: every sequence of spells, no pruning and no memory. Timers are kept as the turn each effect
 * ends, so it is written differently from the solver.
 */
function exhaustive(bossHp: number, bossDamage: number, hp: number, mana: number, hard: boolean): number | null {
  const costs = [53, 73, 113, 173, 229];
  let best = Infinity;
  // ends[k]: the number of the last turn (counting player and boss turns) in which effect k still acts.
  const play = (turn: number, h: number, m: number, b: number, ends: number[], spent: number): void => {
    const mine = turn % 2 === 0;
    if (mine && hard && --h <= 0) return;
    const armor = ends[0] >= turn ? 7 : 0;
    if (ends[1] >= turn) b -= 3;
    if (ends[2] >= turn) m += 101;
    if (b <= 0) {
      best = Math.min(best, spent);
      return;
    }
    if (!mine) {
      h -= Math.max(1, bossDamage - armor);
      if (h > 0) play(turn + 1, h, m, b, ends, spent);
      return;
    }
    for (let s = 0; s < 5; s++) {
      if (costs[s] > m || (s >= 2 && ends[s - 2] >= turn + 1)) continue;
      const e = [...ends];
      if (s >= 2) e[s - 2] = turn + (s === 4 ? 5 : 6);
      const nb = b - (s === 0 ? 4 : s === 1 ? 2 : 0);
      const nh = h + (s === 1 ? 2 : 0);
      if (nb <= 0) best = Math.min(best, spent + costs[s]);
      else play(turn + 1, nh, m - costs[s], nb, e, spent + costs[s]);
    }
  };
  play(0, hp, mana, bossHp, [-1, -1, -1], 0);
  return best === Infinity ? null : best;
}

/** A small deterministic random generator. */
function random(seed: number) {
  return (n: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) % n;
  };
}

describe('2015 day 22', () => {
  it('knows the example', () => {
    expect(run(1, example).answer).toBe(491);
    expect(run(2, example).answer).toBe(734);
  });

  it('agrees with an exhaustive search on random small bosses and starts, both parts', () => {
    const r = random(11);
    for (let n = 0; n < 150; n++) {
      const [boss, damage, hp, mana] = [1 + r(20), r(8), 5 + r(8), 53 + r(300)];
      expect(run(1, text(boss, damage, hp, mana)).answer, `${boss} ${damage} ${hp} ${mana}`).toBe(exhaustive(boss, damage, hp, mana, false));
      expect(run(2, text(boss, damage, hp, mana)).answer, `${boss} ${damage} ${hp} ${mana}`).toBe(exhaustive(boss, damage, hp, mana, true));
    }
  });

  it('agrees with another implementation of the rules on made-up bosses', () => {
    // [boss hp, boss damage, player hp, player mana, part 1, part 2]
    const cases = [
      [37, 12, 37, 553, 854, 927],
      [72, 1, 44, 597, 1013, 1013],
      [36, 11, 18, 280, null, null],
      [19, 6, 45, 326, 265, 265],
      [53, 9, 21, 493, 1422, null],
      [36, 1, 28, 408, 667, 667],
      [40, 3, 39, 281, 720, 720],
      [14, 3, 54, 516, 212, 212],
      [61, 3, 23, 200, null, null],
      [5, 4, 28, 284, 106, 106],
    ];
    for (const [boss, damage, hp, mana, one, two] of cases) {
      expect(run(1, text(boss!, damage!, hp!, mana!)).answer).toBe(one);
      expect(run(2, text(boss!, damage!, hp!, mana!)).answer).toBe(two);
    }
  });

  it('answers null when no spells win, and wins at once if one spell is enough', () => {
    expect(run(1, text(500, 100)).answer).toBeNull();
    expect(run(1, text(4, 50)).answer).toBe(53);
    expect(run(1, text(5, 50, 20, 52)).answer).toBeNull();
  });

  it('reads the player lines, with the order and spaces free', () => {
    expect(parse('Player Mana: 99\r\nDamage:  7\n\nHit Points: 12\nplayer hit points: 8')).toEqual({ boss: 12, damage: 7, hp: 8, mana: 99 });
    expect(parse(example)).toEqual({ boss: 40, damage: 8, hp: 50, mana: 500 });
  });

  it('steps by pseudocode line name, with the spells so far and the queue size', () => {
    const { steps } = run(1, example);
    expect(steps[0]).toMatchObject({ line: 'start', vars: { hp: 50, mana: 500, 'boss hp': 40 } });
    expect(steps[1]).toMatchObject({ line: 'pop', view: { spent: 0, spells: [], frontier: 0, seen: 1 } });
    expect(steps.at(-1)).toMatchObject({ line: 'win', vars: { mana: 491 }, view: { best: 491 } });
    expect(new Set(steps.map((s) => s.line))).toEqual(new Set(['start', 'pop', 'win']));
    expect(steps.at(-1)!.view.spells.length).toBeGreaterThan(1);
    expect(steps.some((s) => s.view.frontier > 5)).toBe(true);
  });

  it('ends with the done step when there is no win', () => {
    expect(run(1, text(500, 100)).steps.at(-1)).toMatchObject({ line: 'done' });
  });

  it('is deterministic', () => {
    expect(run(2, example)).toEqual(run(2, example));
  });

  it('solves real-size bosses quickly, with a step per state rather than per spell', () => {
    // Made-up bosses, not anyone's real input. Answers from the other implementation.
    for (const [boss, damage, one, two] of [[67, 9, 1415, 1771], [98, 7, 2279, 2339]]) {
      const start = performance.now();
      const [first, second] = [run(1, text(boss, damage)), run(2, text(boss, damage))];
      expect(performance.now() - start).toBeLessThan(5000);
      expect([first.answer, second.answer]).toEqual([one, two]);
      expect(first.steps.length).toBeLessThan(100000);
    }
  });

  it('gives up with a clear error when the search meets too many states', () => {
    const start = performance.now();
    expect(() => run(1, text(300, 1))).toThrow('too many states');
    expect(performance.now() - start).toBeLessThan(10000);
    expect(MAX_STATES).toBe(200_000);
  }, 30_000);

  it('accepts the largest allowed values and rejects bigger ones', () => {
    expect(parse(text(MAX_BOSS_HP, MAX_BOSS_DAMAGE, MAX_PLAYER_HP, MAX_PLAYER_MANA))).toEqual({
      boss: MAX_BOSS_HP,
      damage: MAX_BOSS_DAMAGE,
      hp: MAX_PLAYER_HP,
      mana: MAX_PLAYER_MANA,
    });
    expect(() => parse(text(MAX_BOSS_HP + 1, 3))).toThrow(`"Hit Points" can be at most ${MAX_BOSS_HP}, not ${MAX_BOSS_HP + 1}`);
    expect(() => parse(text(10, MAX_BOSS_DAMAGE + 1))).toThrow('"Damage" can be at most');
    expect(() => parse(text(10, 3, MAX_PLAYER_HP + 1))).toThrow('"Player Hit Points" can be at most');
    expect(() => parse(text(10, 3, 50, MAX_PLAYER_MANA + 1))).toThrow('"Player Mana" can be at most');
  });

  it.each([
    ['', 'The boss has no "Hit Points:" line'],
    ['Hit Points: 10', 'The boss has no "Damage:" line'],
    ['Damage: 3', 'The boss has no "Hit Points:" line'],
    ['Hit Points: 10\nHit Points: 11\nDamage: 3', '"Hit Points" is given twice'],
    ['Hit Points: 10\nDamage: 3\nPlayer Mana: 1\nPlayer Mana: 2', '"Player Mana" is given twice'],
    ['Hit Points: 0\nDamage: 3', 'at least 1 hit point'],
    ['Hit Points: 9\nDamage: 3\nPlayer Hit Points: 0', 'The player needs at least 1 hit point'],
    ['Hit Points: ten\nDamage: 3', 'Cannot read this line: "Hit Points: ten"'],
    ['Hit Points: -3\nDamage: 3', 'Cannot read this line'],
    ['Hit Points: 3\nDamage: 3\nArmor: 2', 'Cannot read this line: "Armor: 2"'],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});

describe('2015 day 22 heap', () => {
  it('pops in order of key, whatever the order of pushing', () => {
    const r = random(5);
    const heap = new MinHeap<number>();
    const keys = Array.from({ length: 500 }, () => r(100));
    keys.forEach((k) => heap.push(k, k));
    expect(heap.size).toBe(500);
    const popped = keys.map(() => heap.pop());
    expect(popped).toEqual([...keys].sort((a, b) => a - b));
    expect(heap.pop()).toBeUndefined();
  });
});
