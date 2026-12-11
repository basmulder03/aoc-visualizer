import { Frame } from '../../puzzle';
import { DuelView, SPELLS } from './solver';

const fit = (text: string) => (text.length > 30 ? `${text.slice(0, 29)}…` : text);
const SHOWN = 12;

/** The current state, the spells cast on the way to it, and the size of the search. */
export function draw(view: DuelView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, bossDamage, state, spent, spells, frontier, seen, best } = view;
  const [shield, poison, recharge] = state?.timers ?? [0, 0, 0];
  const letters = spells.slice(-SHOWN).map((i) => SPELLS[i].letter);
  const lines = [
    part === 1 ? 'least mana to win' : 'least mana, hard mode',
    `boss damage ${bossDamage}`,
    '',
    fit(state ? `you   hp ${state.hp}  mana ${state.mana}` : 'you   -'),
    fit(state ? `boss  hp ${state.boss}` : 'boss  -'),
    `shield ${shield} poison ${poison} recharge ${recharge}`,
    '',
    fit(`spent ${spent} mana`),
    fit(`${spells.length > SHOWN ? '…' : ''}${letters.join(' ') || '-'}`),
    'M missile  D drain  S shield',
    'P poison  R recharge',
    '',
    fit(`frontier ${frontier}`),
    fit(`seen ${seen}`),
    best === null ? 'best  -' : fit(`best  ${best} mana`),
  ];
  return {
    panels: [{ label: 'the wizard duel', text: lines.join('\n'), fit: lines.length }],
    input: `boss ${bossDamage} damage`,
  };
}
