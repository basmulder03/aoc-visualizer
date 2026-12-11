import { Frame } from '../../puzzle';
import { ShopView } from './solver';

const fit = (text: string) => (text.length > 30 ? `${text.slice(0, 29)}…` : text);

/** The boss, the loadout being tried with its fight, and the best cost so far. */
export function draw(view: ShopView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, boss, madeUp, considered, total, loadout, ours, theirs, wins, best } = view;
  const lines = [
    `boss  hp ${boss.hp}  dmg ${boss.damage}  arm ${boss.armor}`,
    madeUp ? 'shop  made up (default)' : 'shop  from the input',
    `loadout ${considered} of ${total}`,
    '',
    fit(loadout ? loadout.names.join(', ') : '-'),
    loadout ? `cost ${loadout.cost}  dmg ${loadout.damage}  arm ${loadout.armor}` : 'cost -',
    '',
    ours === undefined ? 'we need    -  turns' : `we need    ${ours} turns`,
    theirs === undefined ? 'boss needs -  turns' : `boss needs ${theirs} turns`,
    wins === undefined ? 'result  -' : wins ? 'result  we win' : 'result  we lose',
    '',
    part === 1 ? 'least gold to win' : 'most gold, still losing',
    best === null ? 'best  -' : `best  ${best} gold`,
  ];
  return {
    panels: [{ label: 'the shop fight', text: lines.join('\n'), fit: lines.length }],
    input: `boss ${boss.hp} hp`,
  };
}
