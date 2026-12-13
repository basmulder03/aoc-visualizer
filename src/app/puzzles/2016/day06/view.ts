import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { ALPHABET, TallyView } from './solver';

/** Characters of the table beside its letters, few enough for a phone. */
const WIDTH = 32;

export function draw(view: TallyView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const { recent, number, lines, counts, message, index } = view;

  // The last lines read, padded so that the table below stays put.
  const read = Array.from({ length: 3 }, (_, i) => {
    const j = i - 3 + recent.length;
    return j < 0 ? '' : `${i === 2 ? '>' : ' '} ${recent[j]}`;
  });

  // A cell holds a count and the brackets that mark a picked letter.
  const cell = String(Math.max(...counts.flat())).length + 2;
  const perBlock = Math.floor(WIDTH / cell);
  const table: string[] = [];
  for (let from = 0; from < counts.length; from += perBlock) {
    const block = counts.slice(from, from + perBlock);
    const heading = block.map((_, i) => `${from + i + 1} `.padStart(cell)).join('');
    table.push('', `  ${heading}`);
    [...ALPHABET].forEach((c, letter) => {
      const cells = block.map((column, i) => {
        const n = String(column[letter] || '.').padStart(cell - 2);
        return message[from + i] === c ? `[${n}]` : ` ${n} `;
      });
      table.push(`${c} ${cells.join('')}`);
    });
  }

  const text = [...read, ...table, '', 'message', `  ${message.padEnd(counts.length, '_')}`];
  return {
    panels: [{ label: `line ${number} of ${lines}`, text: text.join('\n'), fit: text.length }],
    input: drawContext(input, index),
  };
}
