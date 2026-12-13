import { Frame } from '../../puzzle';
import { BotsView } from './solver';

/** Characters for each of the two receivers, side by side. */
const HALF = 14;

const slot = (chip: number | undefined) => `[${String(chip ?? '').padStart(3)}]`;

const centre = (text: string, width: number) =>
  `${' '.repeat(Math.max(0, (width - text.length) >> 1))}${text}`.padEnd(width);

const pair = (left: string, right: string) =>
  `${centre(left, HALF)}${centre(right, HALF)}`.trimEnd();

/** The bot taken from the queue above the two it passes its chips to. */
function hand(turn: BotsView['turn'], product: string): string[] {
  if (!turn) return ['', '', centre(product, 2 * HALF).trimEnd(), '', '', ''];
  const [low, high] = turn.to.map(({ kind, n, chips }) => ({
    name: `${kind} ${n}`,
    chips: kind === 'bot' ? `${slot(chips[0])} ${slot(chips[1])}` : slot(chips[0]),
  }));
  return [
    centre(`bot ${turn.bot}`, 2 * HALF),
    centre(`${slot(turn.low)} ${slot(turn.high)}`, 2 * HALF),
    pair('low /', '\\ high'),
    pair(low.name, high.name),
    pair(low.chips, high.chips),
    '',
  ].map((line) => line.trimEnd());
}

export function draw(view: BotsView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { turn, ready, waiting, outputs, compared, bots, rule } = view;
  // Only the last step of part 2 has no bot after some have compared.
  const product = !turn && compared ? outputs.join(' x ') : '';
  const lines = [
    ...hand(turn, product),
    `ready, ${waiting} waiting:`,
    `${ready.map((bot) => `bot ${bot}`).join(', ')}${waiting > ready.length ? ' …' : ''}`,
    '',
    'outputs 0, 1 and 2:',
    outputs.map(slot).join(' '),
    '',
    `${compared} of ${bots} bots have compared`,
  ];
  return {
    panels: [{ label: 'chips changing hands', text: lines.join('\n'), fit: lines.length }],
    input: rule?.replace(' and high', '\nand high') ?? `${bots} bot rules`,
  };
}
