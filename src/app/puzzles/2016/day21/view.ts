import { lineAt, lineStarts } from '../../../input/line-index';
import { Focus, Frame } from '../../puzzle';
import { Instruction, KEYS, ScrambleView } from './solver';

/** Width of the label before each word. */
const LABEL = 9;

const spaced = (letters: Iterable<string | number>) => [...letters].join(' ');
const row = (label: string, word: string) => `${label.padEnd(LABEL)}${spaced(word)}`;

/** The instruction in few words. */
function short(step: Instruction): string {
  switch (step.op) {
    case 'swapPos':
      return `swap positions ${step.x}, ${step.y}`;
    case 'swapLetter':
      return `swap letters ${step.p}, ${step.q}`;
    case 'left':
    case 'right':
      return `rotate ${step.op} by ${step.n}`;
    case 'based':
      return `rotate based on ${step.c}`;
    case 'reverse':
      return `reverse ${step.x} to ${step.y}`;
    case 'move':
      return `move ${step.x} to ${step.y}`;
  }
}

/** The line of the instruction. Part 2 reads them backwards, so nothing is dimmed there. */
function focus({ part, instruction, done }: ScrambleView, input: string): Focus | undefined {
  if (!instruction || done || !input) return undefined;
  const start = lineStarts(input)[instruction.line - 1];
  const end = start + lineAt(input, instruction.line - 1).length;
  return { ranges: [[start, end]], dim: part === 1 };
}

/** The word in use and how to set it, then the word before and after the instruction. At most 32 wide. */
export function draw(view: ScrambleView | undefined, input = ''): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, start, given, number, total, instruction, before, word, trial, done } = view;
  const key = KEYS[part];
  const changed = [...word].map((c, i) => (c === before[i] ? ' ' : '^'));
  const lines = [
    `${key}: ${start} (${given ? 'input' : "puzzle's"})`,
    `set by line "${key}: <word>"`,
    '',
    number
      ? `${part === 1 ? 'instruction' : 'undoing'} ${number} of ${total}`
      : `${total} instructions`,
    instruction ? short(instruction) : '',
    '',
    row('position', '01234567'),
    row('before', before),
    row('w', word),
    `${' '.repeat(LABEL)}${spaced(changed)}`,
    trial ? `try k = ${trial.k}: i = ${trial.i}, r = ${trial.r}` : '',
    trial ? row('v', trial.v) : '',
    trial ? row('u', trial.result) : '',
    trial ? (trial.result === before ? 'u = w: v it is' : 'u ≠ w') : '',
    done ? `result: ${word}` : '',
  ].map((line) => line.trimEnd());
  return {
    panels: [{ label: 'the word', text: lines.join('\n'), fit: lines.length, columns: 32 }],
    focus: focus(view, input),
  };
}
