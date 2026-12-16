import { Part, Solver, Step } from '../../puzzle';

export type Triple = readonly [number, number, number];

export interface BoxView {
  kind: 'box';
  part: Part;
  /** The current box: -1 before the first, the number of boxes at the end. */
  index: number;
  count: number;
  /** Length, width and height of the current box. */
  size?: Triple;
  /** Areas (part 1) or perimeters (part 2) of its faces l×w, w×h and h×l, once computed. */
  faces?: Triple;
  /** Which of those is the smallest, once found. */
  smallest?: number;
  /** What the box adds to the total, once added. */
  added?: number;
  total: number;
  /** Which line of the input the box is on, counted from 0 without the blank ones. */
  row?: number;
}

const LINE = /^(\d+)x(\d+)x(\d+)$/;

/** Lines that are not box dimensions, such as blank ones, are skipped. */
export function parse(input: string): { size: Triple; text: string; row: number }[] {
  const lines = input.split('\n').filter((line) => line.trim());
  return lines.flatMap((line, row) => {
    const text = line.trim();
    const match = LINE.exec(text);
    return match ? { size: [+match[1], +match[2], +match[3]] as const, text, row } : [];
  });
}

export function wrap(part: Part): Solver<BoxView> {
  return function* (input) {
    const boxes = parse(input);
    let total = 0;
    let index = -1;
    let current: Pick<BoxView, 'size' | 'faces' | 'smallest' | 'added'> = {};
    const at = (line: string): Step<BoxView> => {
      const { faces, smallest } = current;
      const vars: Step['vars'] = { total };
      if (boxes[index]) vars['box'] = boxes[index].text;
      if (faces) vars[part === 1 ? 'areas' : 'perimeters'] = faces.join(', ');
      if (faces && smallest !== undefined) vars['smallest'] = faces[smallest];
      const view: BoxView = { kind: 'box', part, index, count: boxes.length, total, ...current, row: boxes[index]?.row };
      return { line, vars, view };
    };

    yield at('start');
    for (const [i, { size }] of boxes.entries()) {
      const [l, w, h] = size;
      index = i;
      current = { size };
      yield at('read');
      const face = (a: number, b: number) => (part === 1 ? a * b : 2 * (a + b));
      const faces: Triple = [face(l, w), face(w, h), face(h, l)];
      current = { size, faces };
      yield at('sides');
      const least = Math.min(...faces);
      current = { size, faces, smallest: faces.indexOf(least) };
      yield at('smallest');
      const added =
        part === 1 ? 2 * (faces[0] + faces[1] + faces[2]) + least : least + l * w * h;
      total += added;
      current = { ...current, added };
      yield at('add');
    }
    index = boxes.length;
    current = {};
    yield at('done');
    return total;
  };
}
