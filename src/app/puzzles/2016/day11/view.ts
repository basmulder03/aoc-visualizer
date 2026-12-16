import { Frame } from '../../puzzle';
import { FLOORS, LiftView } from './solver';

/** Two letters for each element, made unique with a number where two names begin alike. */
function labels(names: readonly string[]): string[] {
  const used: string[] = [];
  for (const name of names) {
    const extra = /^extra (\d)$/.exec(name);
    let label = extra ? `x${extra[1]}` : name.slice(0, 2);
    for (let n = 2; used.includes(label); n++) label = `${name[0]}${n}`;
    used.push(label);
  }
  return used;
}

/**
 * The building, a column for each element: `G` its generator, `M` its microchip, `E` the lift. The
 * search does not tell elements apart, so its columns are only numbered.
 */
export function draw(view: LiftView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { names, floors, lift, carried, replay, moves, seen, queued, working } = view;
  const heads = replay ? labels(names) : names.map((_, i) => `p${i + 1}`);
  const rows = Array.from({ length: FLOORS }, (_, row) => {
    const floor = FLOORS - 1 - row;
    const cells = heads.map(
      (_, p) => (floors[2 * p] === floor ? 'G' : '.') + (floors[2 * p + 1] === floor ? 'M' : '.'),
    );
    return `${floor + 1} ${floor === lift ? 'E' : ' '} ${cells.join(' ')}`;
  });
  const items = carried.map((i) => `${heads[i >> 1]} ${i % 2 ? 'M' : 'G'}`);
  const lines = [
    `    ${heads.map((head) => head.padEnd(2)).join(' ')}`.trimEnd(),
    ...rows,
    '',
    items.length ? `lift took ${items.join(' + ')}` : '',
    `moves from start: ${moves}`,
    `states known: ${seen}`,
    `waiting in queue: ${queued}`,
  ];
  return {
    panels: [
      {
        label: replay ? 'the shortest way, replayed' : 'searching, elements unnamed',
        text: lines.join('\n'),
        fit: lines.length,
      },
    ],
    focus: working ? 'all' : undefined,
  };
}
