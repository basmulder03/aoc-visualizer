import { Focus, Frame } from '../../puzzle';
import { DuetView, MachineView, SHOWN_LINES, SHOWN_REGISTERS } from './solver';

export const WIDTH = 34;
const CELL = 16;
const clip = (text: string, width = WIDTH) => (text.length > width ? `${text.slice(0, width - 1)}…` : text);

/** The instructions around the current one and the registers in rows of two. Blank lines hold a space. */
function block(m: MachineView, part: 1 | 2): string[] {
  const lines = Array.from({ length: SHOWN_LINES[part] }, (_, k) =>
    k < m.lines.length ? clip(`${k === m.current ? '>' : ' '} ${m.lines[k]}`) : ' ',
  );
  const cells = Array.from({ length: SHOWN_REGISTERS[part] }, (_, k) => {
    const r = m.regs[k];
    return r ? clip(`${r.name}=${r.value}`, CELL).padEnd(CELL) : ' ';
  });
  const regs = Array.from({ length: cells.length / 2 }, (_, k) => `${cells[2 * k]} ${cells[2 * k + 1]}`.trimEnd() || ' ');
  return [...lines, ...regs];
}

/** The line of the instruction just run, or waited at. */
function focus(index: number, input: string): Focus | undefined {
  if (index < 0) return undefined;
  const end = input.indexOf('\n', index);
  // The programs jump about, so the rest of the input stays as readable.
  return { ranges: [[index, end < 0 ? input.length : end]], dim: false };
}

export function draw(view: DuetView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, head, note, last, machines, index } = view;
  const text =
    part === 1
      ? [head, ...block(machines[0], 1), note, `last sound: ${last ?? '-'}`]
      : [
          head,
          note,
          ...machines.flatMap((m, id) => [
            `program ${id}: ${m.state}, line ${m.pc}`,
            `queue ${m.queue}, sent ${m.sent}`,
            ...block(m, 2),
          ]),
        ];
  return {
    panels: [{ label: '> next instruction', text: text.map((row) => clip(row || ' ')).join('\n'), fit: text.length, columns: WIDTH }],
    focus: focus(index, input),
  };
}
