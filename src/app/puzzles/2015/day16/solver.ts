import { Part, Solver, Step } from '../../puzzle';

/** What we know about the gift giver, one value per property. */
export const TARGET: Readonly<Record<string, number>> = {
  children: 3,
  cats: 7,
  samoyeds: 2,
  pomeranians: 3,
  akitas: 0,
  vizslas: 0,
  goldfish: 5,
  trees: 3,
  cars: 2,
  perfumes: 1,
};
export const NAMES = Object.keys(TARGET);

/** How a listed value must compare with the target: part 2 changes four of them. */
export type Relation = '=' | '>' | '<';
export const relation = (part: Part, property: string): Relation => {
  if (part === 1) return '=';
  if (property === 'cats' || property === 'trees') return '>';
  if (property === 'pomeranians' || property === 'goldfish') return '<';
  return '=';
};
const holds = (relation: Relation, value: number, target: number) =>
  relation === '=' ? value === target : relation === '>' ? value > target : value < target;

export interface Aunt {
  number: number;
  /** In the order they are listed. */
  properties: [string, number][];
}

export interface AuntView {
  part: Part;
  /** Where the Sue is in the list, counted from 0. */
  index: number;
  /** The property being checked, on the step that checks it. */
  checking?: string;
  /** The Sue being checked, and her listed properties. */
  sue: number;
  listed: Record<string, number>;
  /** Properties checked so far: true when the value fits the target. */
  verdicts: Record<string, boolean>;
  /** Sues ruled out so far, and how many there are. */
  eliminated: number;
  total: number;
  found: boolean;
}

const LINE = /^Sue (\d{1,6}): (\w+: -?\d{1,3}(?:, \w+: -?\d{1,3})*)$/;

const clip = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

/** The Sues, in order of appearance. Blank lines are skipped. */
export function parse(input: string): Aunt[] {
  const found: Aunt[] = [];
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const match = LINE.exec(text);
    if (!match) throw new Error(`Line ${i + 1} is not a Sue: "${clip(text)}"`);
    const properties: [string, number][] = [];
    for (const pair of match[2].split(', ')) {
      const [name, value] = pair.split(': ');
      if (!(name in TARGET)) throw new Error(`Line ${i + 1}: unknown property "${clip(name)}"`);
      if (properties.some(([seen]) => seen === name)) throw new Error(`Line ${i + 1}: "${name}" is listed twice`);
      properties.push([name, Number(value)]);
    }
    found.push({ number: Number(match[1]), properties });
  }
  if (!found.length) throw new Error('The input has no Sues');
  return found;
}

export function whichSue(part: Part): Solver<AuntView> {
  return function* (input) {
    const aunts = parse(input);
    let eliminated = 0;
    const step = (line: string, aunt: Aunt, verdicts: Record<string, boolean>, found: boolean, vars: Step['vars'], checking?: string): Step<AuntView> => ({
      line,
      vars,
      view: {
        part, index: eliminated - (line === 'eliminate' ? 1 : 0), checking, sue: aunt.number, listed: Object.fromEntries(aunt.properties), verdicts: { ...verdicts },
        eliminated, total: aunts.length, found,
      },
    });

    for (const aunt of aunts) {
      const verdicts: Record<string, boolean> = {};
      yield step('sue', aunt, verdicts, false, { sue: aunt.number });
      let matches = true;
      for (const [name, value] of aunt.properties) {
        const fits = holds(relation(part, name), value, TARGET[name]);
        verdicts[name] = fits;
        yield step('check', aunt, verdicts, false, { property: name, value, target: TARGET[name] }, name);
        if (!fits) {
          matches = false;
          break;
        }
      }
      if (matches) {
        yield step('found', aunt, verdicts, true, { sue: aunt.number });
        return aunt.number;
      }
      eliminated++;
      yield step('eliminate', aunt, verdicts, false, { eliminated });
    }
    throw new Error('No Sue fits the target');
  };
}
