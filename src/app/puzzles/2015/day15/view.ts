import { Frame } from '../../puzzle';
import { PROPERTIES, RecipeView } from './solver';

/** Rows of `name bar teaspoons`, and of `property total`, at most 29 columns. */
const NAME = 6;
const BAR = 10;
const WIDTH = 8;

export function draw(view: RecipeView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { names, amounts, totals, calories, score, best, checked, splits, done } = view;
  const rows = names.map((name, i) => {
    const a = amounts[i];
    const length = a > 0 ? Math.max(1, Math.round((a / 100) * BAR)) : 0;
    return `${name.slice(0, NAME).padEnd(NAME)} ${'#'.repeat(length).padEnd(BAR)} ${String(a).padStart(3)}`;
  });
  const props = PROPERTIES.map((p, i) => `${p.padEnd(NAME + 2)} ${String(totals[i]).padStart(WIDTH)}`);
  const text = [
    `split ${checked} of ${splits}`,
    ...rows,
    ' ',
    ...props,
    `${'calories'.padEnd(NAME + 2)} ${String(calories).padStart(WIDTH)}`,
    `${'score'.padEnd(NAME + 2)} ${String(score).padStart(WIDTH)}`,
    ' ',
    `best so far  ${best}`,
  ];
  return {
    panels: [{ label: 'the recipe', text: text.join('\n'), fit: text.length }],
    input: `${names.length} ingredients`,
    focus: checked && !done ? 'all' : undefined,
  };
}
