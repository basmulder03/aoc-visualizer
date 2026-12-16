import { Part, Solver, Step } from '../../puzzle';

/** Part 2 gives up after this many replacements: a sound run takes at most about one per character. */
export const MAX_REPLACEMENTS = 5000;

export type Rule = readonly [from: string, to: string];

export interface MedicineView {
  part: Part;
  /** Part 1: the molecule being changed. Part 2: the molecule so far. */
  molecule: string;
  /** The match being shown, `length` 0 for none. In part 2 it is the replacement just put in. */
  at: number;
  length: number;
  /** The rule of that match, as written in the input. */
  rule: string;
  rules: number;
  /** Part 1: distinct molecules so far, and whether this match made a new one. */
  distinct: number;
  fresh: boolean;
  /** Part 2: replacements made so far. */
  steps: number;
  /** The length of the longest molecule so far, so the view keeps its height. */
  longest: number;
  done: boolean;
  stuck: boolean;
  /** Where in the input the rule's line is, and in part 1 also the match. */
  used: (readonly [number, number])[];
}

/**
 * Lines `X => Y` up to the first blank line, and the last line is the molecule. As in the reference,
 * anything else before the blank line is ignored. Both sides of a rule are plain text.
 */
export function parse(input: string): { rules: Rule[]; molecule: string } {
  const lines = input.trim().split('\n');
  const rules: Rule[] = [];
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) break;
    if (!line.includes('=>')) continue;
    const parts = line.split(' => ').map((s) => s.trim());
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new Error(`Line ${i + 1} is not a rule like "X => Y": "${line.length > 30 ? `${line.slice(0, 30)}…` : line}"`);
    }
    rules.push([parts[0], parts[1]]);
  }
  const molecule = lines.at(-1)!.trim();
  if (!molecule || molecule.includes('=>')) throw new Error('The input has no molecule on its last line');
  return { rules, molecule };
}

/** Where each rule is in the input, in the order `parse` gives them. */
function ruleSpans(input: string): [number, number][] {
  const spans: [number, number][] = [];
  let start = input.length - input.trimStart().length;
  for (const raw of input.trim().split('\n')) {
    const line = raw.trim();
    if (!line) break;
    const from = start + raw.indexOf(line);
    if (line.includes('=>')) spans.push([from, from + line.length]);
    start += raw.length + 1;
  }
  return spans;
}

/**
 * Part 1 tries every rule at every place its left side occurs, and counts the distinct results. Part 2
 * works backwards from the molecule with the rules turned around, always taking the first rule that
 * fits (the ones with the longest right side first) and replacing its first occurrence. That greedy
 * walk is not guaranteed to reach `e`, so it ends with no answer when no rule fits or after too many steps.
 */
export function medicine(part: Part): Solver<MedicineView> {
  return function* (input) {
    const { rules, molecule } = parse(input);
    const text = (rule: Rule) => `${rule[0]} => ${rule[1]}`;
    const spans = ruleSpans(input);
    const lineOf = new Map(rules.map((rule, i) => [rule, spans[i]]));
    const moleculeAt = input.trimEnd().length - molecule.length;
    let longest = molecule.length;
    const base = { part, rules: rules.length, at: 0, length: 0, rule: '', distinct: 0, fresh: false, steps: 0, done: false, stuck: false, used: [] };
    const step = (line: string, view: Partial<MedicineView>, vars: Step['vars']): Step<MedicineView> => ({
      line,
      vars,
      view: { ...base, molecule, longest, ...view },
    });

    if (part === 1) {
      const seen = new Set<string>();
      yield step('start', {}, { rules: rules.length });
      for (const rule of rules) {
        const [from, to] = rule;
        for (let pos = molecule.indexOf(from); pos !== -1; pos = molecule.indexOf(from, pos + 1)) {
          const size = seen.size;
          seen.add(molecule.slice(0, pos) + to + molecule.slice(pos + from.length));
          const fresh = seen.size > size;
          const match = [moleculeAt + pos, moleculeAt + pos + from.length] as const;
          yield step('match', { used: [lineOf.get(rule)!, match], at: pos, length: from.length, rule: text(rule), distinct: seen.size, fresh }, { rule: text(rule), pos: pos + 1, distinct: seen.size });
        }
      }
      yield step('done', { distinct: seen.size, done: true }, { distinct: seen.size });
      return seen.size;
    }

    // Turned around, longest right side first. The sort is stable, so ties keep the input order.
    const undo = [...rules].sort((a, b) => b[1].length - a[1].length);
    let current = molecule;
    let steps = 0;
    yield step('start', {}, { length: current.length });
    while (current !== 'e') {
      const rule = steps < MAX_REPLACEMENTS ? undo.find(([, to]) => current.includes(to)) : undefined;
      if (!rule) {
        const view = { molecule: current, steps, stuck: true, done: true };
        yield step('stuck', view, { steps, length: current.length });
        return -1;
      }
      const [from, to] = rule;
      const pos = current.indexOf(to);
      current = current.slice(0, pos) + from + current.slice(pos + to.length);
      steps++;
      longest = Math.max(longest, current.length);
      yield step('replace', { used: [lineOf.get(rule)!], molecule: current, at: pos, length: from.length, rule: text(rule), steps }, { steps, length: current.length });
    }
    yield step('done', { molecule: current, steps, done: true }, { steps });
    return steps;
  };
}
