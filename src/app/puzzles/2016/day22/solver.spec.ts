import { Part } from '../../puzzle';
import { example } from './example';
import { gridData, MAX_NODES, parse } from './solver';

function run(part: Part, input: string) {
  const solver = gridData(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** A grid from a picture: `.` data, `#` a wall, `_` the empty node. */
function grid(...rows: string[]): string {
  return rows
    .flatMap((row, y) =>
      [...row].map((mark, x) => {
        const [size, used] = mark === '#' ? [300, 290] : mark === '_' ? [45, 0] : [45, 30];
        return `/dev/grid/node-x${x}-y${y} ${size}T ${used}T ${size - used}T 0%`;
      }),
    )
    .join('\n');
}

/** Breadth-first search over whole disks: any data may move to a neighbour with room for it. */
function brute(input: string): number | undefined {
  const { width, size, used } = parse(input);
  const goal = width - 1;
  let layer = [{ used, goal }];
  const seen = new Set([`${used} ${goal}`]);
  for (let moves = 0; layer.length; moves++) {
    if (layer.some((s) => s.goal === 0)) return moves;
    const after: typeof layer = [];
    for (const state of layer) {
      for (let a = 0; a < size.length; a++) {
        if (!state.used[a]) continue;
        const beside = [a % width ? a - 1 : -1, a % width < width - 1 ? a + 1 : -1, a - width, a + width];
        for (const b of beside) {
          if (b < 0 || b >= size.length || state.used[a] > size[b] - state.used[b]) continue;
          const moved = [...state.used];
          moved[b] += moved[a];
          moved[a] = 0;
          const to = { used: moved, goal: state.goal === a ? b : state.goal };
          const key = `${to.used} ${to.goal}`;
          if (!seen.has(key)) {
            seen.add(key);
            after.push(to);
          }
        }
      }
    }
    layer = after;
  }
  return undefined;
}

/** Part 1 by trying every ordered pair. */
function brutePairs(input: string): number {
  const { size, used } = parse(input);
  return used.flatMap((u, a) => size.filter((s, b) => u && a !== b && u <= s - used[b])).length;
}

describe('2016 day 22', () => {
  it('solves the example', () => {
    expect(run(1, example).answer).toBe(brutePairs(example));
    expect([run(1, example).answer, run(2, example).answer]).toEqual([29, 38]);
  });

  it('agrees with brute force on random small grids', () => {
    let seed = 1;
    const random = (below: number) => (seed = (seed * 48271) % 2147483647) % below;
    let solved = 0;
    let stuck = 0;
    let shared = 0;
    for (let round = 0; round < 250; round++) {
      const [width, height] = [2 + random(4), 1 + random(4)];
      const cells = Array.from({ length: width * height }, () => (random(4) ? '.' : '#') as string);
      let hole = random(width * height);
      if (hole === width - 1) hole = 0;
      cells[hole] = '_';
      let input = grid(
        ...Array.from({ length: height }, (_, y) => cells.slice(y * width, (y + 1) * width).join('')),
      );
      // Only small grids vary their sizes: with data all different, brute force has far more states.
      if (width * height <= 8) {
        const room = [45, 80][random(2)];
        input = input
          .replace(/45T 30T 15T/g, () => {
            const [size, used] = [45 + 5 * random(2), 26 + random(20)];
            return `${size}T ${used}T ${size - used}T`;
          })
          .replace('45T 0T 45T', `${room}T 0T ${room}T`);
      }
      expect(run(1, input).answer).toBe(brutePairs(input));
      const moves = brute(input);
      let refusal = '';
      try {
        run(2, input);
      } catch (error) {
        refusal = (error as Error).message;
      }
      if (refusal.includes('could share')) {
        shared++;
        continue;
      }
      if (moves === undefined) {
        stuck++;
        expect(() => run(2, input)).toThrow('cannot reach');
      } else {
        solved++;
        expect([input, run(2, input).answer]).toEqual([input, moves]);
      }
    }
    expect(Math.min(solved, stuck, shared)).toBeGreaterThan(20);
  });

  it('replays the way it found, one move at a time', () => {
    const { steps, answer } = run(2, example);
    const moves = steps.filter((s) => s.line === 'move' || s.line === 'push');
    expect(moves.map((s) => s.view.steps)).toEqual(Array.from({ length: Number(answer) }, (_, i) => i + 1));
    expect(moves.at(-1)!.view.goal).toBe(0);
    expect(moves.at(-1)!.view.trail![0]).toBe(6);
  });

  it('needs no moves when the data is already there', () => {
    expect(run(2, grid('.', '_')).answer).toBe(0);
  });

  it('keeps a big grid quick and its playback short', () => {
    const rows = Array.from({ length: 30 }, (_, y) =>
      y === 15 ? `..${'#'.repeat(38)}` : y === 29 ? `${'.'.repeat(30)}_${'.'.repeat(9)}` : '.'.repeat(40),
    );
    const input = grid(...rows);
    for (const part of [1, 2] as const) expect(run(part, input).steps.length).toBeLessThan(2000);
  });

  it('reads df lines in any order under its headers', () => {
    const lines = grid('._', '..').split('\n').toReversed();
    const input = `root@grid# df -h\nFilesystem Size Used Avail Use%\n${lines.join('\r\n')}\n`;
    expect(parse(input).used).toEqual([30, 0, 30, 30]);
  });

  const node = (x: number, y: number, size = 45, used = 30) =>
    `/dev/grid/node-x${x}-y${y} ${size}T ${used}T ${size - used}T 0%`;

  it.each<[string, string]>([
    ['', 'no nodes'],
    ['node', 'Line 1 is not'],
    ['/dev/grid/node-x0-y0 45T 30T 16T 0%', 'more than its size'],
    [node(MAX_NODES, 0), `more than ${MAX_NODES}`],
    [`${node(99, 0)}\n${node(0, 99)}`, `more than ${MAX_NODES}`],
    [`${node(0, 0)}\n${node(0, 0)}`, 'Line 2 gives node x0-y0 again'],
    [`${node(0, 0)}\n${node(2, 0)}`, 'not a full rectangle'],
    [' '.repeat(500_001), 'characters'],
  ])('rejects bad input %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it.each<[string, string]>([
    [grid('..'), 'exactly one empty node, not 0'],
    [grid('__.'), 'exactly one empty node, not 2'],
    [grid('._'), 'there is no data'],
    [grid('.#.', '_#.'), 'cannot reach'],
    [`${node(0, 0, 45, 0)}\n${node(1, 0, 40)}\n${node(2, 0, 50, 42)}`, 'not every node'],
    [`${node(0, 0, 45, 0)}\n${node(1, 0, 60, 50)}\n${node(2, 0, 55)}`, 'fits another node'],
    [`${node(0, 0, 45, 0)}\n${node(1, 0, 70)}`, 'room for data'],
    [
      [[60, 40], [50, 39], [50, 46], [50, 30], [50, 34], [80, 0]]
        .map(([size, used], i) => node(i % 3, Math.floor(i / 3), size, used))
        .join('\n'),
      'could share a node',
    ],
  ])('refuses in part 2 a grid it cannot solve %#', (input, message) => {
    expect(() => run(2, input)).toThrow(message);
  });
});
