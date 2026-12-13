import { Frame } from '../../puzzle';
import { HEIGHT, ScreenView, WIDTH } from './solver';

/** The screen, `>` beside the row just rotated or `v` above the column. */
export function draw(view: ScreenView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { screen, instruction, number, instructions } = view;
  const { op, a, at, length } = instruction ?? {};
  const text = [
    op === 'column' ? `${' '.repeat(a! + 2)}v` : '',
    ...screen.map((row, y) => `${op === 'row' && y === a ? '>' : ' '} ${row}`),
  ].join('\n');
  return {
    panels: [
      {
        label: `${WIDTH} by ${HEIGHT} screen, instruction ${number} of ${instructions}`,
        text,
        columns: WIDTH + 2,
      },
    ],
    input: instruction ? input.slice(at, at! + length!) : `${instructions} instructions`,
  };
}
