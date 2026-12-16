import { line } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
import { CollideView, NearestView, WINDOW } from './solver';

const num = (n: number | null) => (n === null ? '-' : String(n));

function table(view: NearestView): string[] {
  const rows = Array.from({ length: WINDOW.rows }, (_, k) => {
    const r = view.table[k];
    if (!r) return '';
    const mark = r.index === view.best ? '*' : ' ';
    const now = r.index === view.current ? '>' : ' ';
    return `${now}${mark}${String(r.index).padStart(4)} ${String(r.a).padStart(4)} ${String(r.v).padStart(5)} ${String(r.p).padStart(6)}`;
  });
  return [
    `particles: ${view.total}`,
    `smallest |a|: ${num(view.minA)}`,
    `candidates: ${view.minA === null ? '-' : view.candidates}`,
    '',
    '    idx  |a|   |v|    |p|',
    ...rows,
    '',
    `best so far: ${num(view.best)}`,
  ];
}

function timeline(view: CollideView): string[] {
  const log = Array.from({ length: WINDOW.lines }, (_, k) => view.log[k] ?? '');
  const plot = view.plot.length ? view.plot : Array(WINDOW.rows).fill('');
  return [`tick ${view.time}`, `alive ${view.alive}/${view.total}  hit ${view.hit}`, '', ...log, '', ...plot];
}

/** The particles compared or hit; all of them while they are searched. */
function focus(view: NearestView | CollideView, input: string): Focus | undefined {
  if (view.part === 1) {
    const { current, minA, best } = view;
    if (current !== null) return { ranges: [line(input, current)] };
    // The smallest acceleration and the candidates are found before there is a best one.
    return minA !== null && best === null ? 'all' : undefined;
  }
  if (view.pairing) return 'all';
  if (!view.ids.length) return undefined;
  // Collisions come in time order, so the rest of the input stays as readable.
  return { ranges: view.ids.map((i) => line(input, i)), dim: false };
}

/** Part 1: the candidates for the nearest particle. Part 2: collisions in time order and a plot of x and y. */
export function draw(view: NearestView | CollideView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const text = view.part === 1 ? table(view) : timeline(view);
  return {
    panels: [
      {
        label: view.part === 1 ? '* best  > compared' : 'o particle  X hit',
        text: text.join('\n'),
        fit: text.length,
        columns: 30,
      },
    ],
    focus: focus(view, input),
  };
}
