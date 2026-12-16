import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { CircuitView, SHOWN } from './solver';

/** Characters for a wire name before its bits. */
const NAME = 5;

const clip = (text: string, width: number) =>
  text.length > width ? `${text.slice(0, width - 1)}…` : text;

/** A signal as 16 bits in two bytes, then in decimal; question marks while unknown. */
function row(name: string | number, signal: number | undefined): string {
  // A constant has no wire name.
  const label = clip(typeof name === 'number' ? '' : name, NAME - 1).padEnd(NAME);
  const bits = signal?.toString(2).padStart(16, '0') ?? '?'.repeat(16);
  return `${label}${bits.slice(0, 8)} ${bits.slice(8)} ${String(signal ?? '?').padStart(5)}`;
}

/** The line between inputs and output, as wide as the bits, naming the operation. */
function rule(operation: string): string {
  const name = operation && ` ${operation} `;
  return `${' '.repeat(NAME)}${`${'-'.repeat((17 - name.length) >> 1)}${name}`.padEnd(17, '-')}`;
}

export function draw(view: CircuitView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, run, solved, wires, gate, depth, stack } = view;
  const [x, y] = gate?.inputs ?? [];
  const shift = gate?.op.endsWith('SHIFT');
  const operation = !gate || gate.op === 'SET' ? '' : shift ? `${gate.op} ${clip(String(y.name), 8)}` : gate.op;
  // Few lines, so that it all fits beside the pseudocode without scrolling.
  const text = [
    `${part === 2 ? `run ${run}: ` : ''}${solved} of ${wires} wires solved`,
    '',
    x ? row(x.name, x.signal) : '',
    // The distance of a shift is not a signal: it is named on the line instead.
    y && !shift ? row(y.name, y.signal) : '',
    gate ? rule(operation) : '',
    gate ? row(gate.wire, gate.signal) : '',
    '',
    `stack, ${depth} deep, top first:`,
    clip(`${stack.join('  ')}${depth > SHOWN ? '  …' : ''}`, 28),
  ];
  return {
    panels: [{ label: 'signals in binary and decimal', text: text.join('\n') }],
    // The gate that replaces wire b in part 2 is not in the input.
    input: !gate ? `${wires} gates` : gate.row === undefined ? gate.text : undefined,
    // Wires are visited in the order they are needed, not the order of the lines.
    focus:
      gate?.row === undefined || view.done
        ? undefined
        : { ranges: [line(input, gate.row)], dim: false },
  };
}
