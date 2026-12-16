import { Part, Solver, Step } from '../../puzzle';

/** Teaspoons to divide over the ingredients. */
export const TEASPOONS = 100;
/** Five ingredients are already 4.6 million splits; more would take too long. */
export const MAX_INGREDIENTS = 5;
/** The first splits get a step each; after that a step every `PROGRESS` splits. */
export const DETAIL_STEPS = 5;
export const PROGRESS = 20000;
/** Improvements shown; later ones are still counted but get no step. */
export const MAX_BETTER_STEPS = 100;
/** The calories a part 2 recipe must have. */
export const CALORIES = 500;
/** Keeps a score (at most (99 × 100)^4 would not fit) an exact integer. */
const MAX_PROPERTY = 90;

export const PROPERTIES = ['capacity', 'durability', 'flavor', 'texture'] as const;

export interface Ingredient {
  name: string;
  /** Capacity, durability, flavor and texture. */
  properties: number[];
  calories: number;
}

export interface RecipeView {
  part: Part;
  names: string[];
  /** Teaspoons of each ingredient in the split being shown. */
  amounts: number[];
  /** Totals of the four properties, below zero counted as 0. */
  totals: number[];
  calories: number;
  score: number;
  best: number;
  /** Splits looked at so far, and how many there are in all. */
  checked: number;
  splits: number;
  /** True for the last step. */
  done?: boolean;
}

const LINE = /^(\w+): capacity (-?\d{1,2}), durability (-?\d{1,2}), flavor (-?\d{1,2}), texture (-?\d{1,2}), calories (-?\d{1,3})$/;

const clip = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

/** The ingredients, in order of appearance. Blank lines are skipped. */
export function parse(input: string): Ingredient[] {
  const found: Ingredient[] = [];
  for (const [i, line] of input.split('\n').entries()) {
    const text = line.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const match = LINE.exec(text);
    if (!match) throw new Error(`Line ${i + 1} is not an ingredient: "${clip(text)}"`);
    const [c, d, f, t, calories] = match.slice(2).map(Number);
    if ([c, d, f, t].some((p) => Math.abs(p) > MAX_PROPERTY)) {
      throw new Error(`Line ${i + 1}: a property must be between -${MAX_PROPERTY} and ${MAX_PROPERTY}`);
    }
    if (found.length === MAX_INGREDIENTS) {
      throw new Error(`Line ${i + 1}: too many ingredients, at most ${MAX_INGREDIENTS} are tried`);
    }
    found.push({ name: match[1], properties: [c, d, f, t], calories });
  }
  if (!found.length) throw new Error('The input has no ingredients');
  return found;
}

/** The number of ways to split `TEASPOONS` over `n` ingredients. */
export function countSplits(n: number): number {
  let ways = 1;
  for (let k = 1; k < n; k++) ways = (ways * (TEASPOONS + k)) / k;
  return ways;
}

export function recipe(part: Part): Solver<RecipeView> {
  return function* (input) {
    const stock = parse(input);
    const n = stock.length;
    const names = stock.map((s) => s.name);
    const splits = countSplits(n);
    const amounts: number[] = new Array(n).fill(0);
    amounts[n - 1] = TEASPOONS;
    const totals = [0, 0, 0, 0];
    let calories = 0;
    let score = 0;
    let best = 0;
    let checked = 0;
    let shown = 0;
    // Amounts of the best split so far, for the final frames.
    let bestAmounts = [...amounts];
    const step = (line: string, shownAmounts: number[], vars: Step['vars']): Step<RecipeView> => ({
      line,
      vars,
      view: {
        part, names, amounts: [...shownAmounts], totals: [...totals], calories, score, best, checked, splits,
      },
    });

    yield step('start', amounts, {});
    while (true) {
      checked++;
      calories = 0;
      totals.fill(0);
      for (let i = 0; i < n; i++) {
        const a = amounts[i];
        calories += stock[i].calories * a;
        for (let p = 0; p < 4; p++) totals[p] += stock[i].properties[p] * a;
      }
      const wanted = part === 1 || calories === CALORIES;
      if (wanted) {
        score = 1;
        for (let p = 0; p < 4; p++) {
          totals[p] = Math.max(0, totals[p]);
          score *= totals[p];
        }
      } else {
        score = 0;
      }
      if (checked <= DETAIL_STEPS || checked % PROGRESS === 0) {
        yield step('try', amounts, { checked, calories });
      }
      if (wanted && score > best) {
        best = score;
        bestAmounts = [...amounts];
        if (shown < MAX_BETTER_STEPS) {
          shown++;
          yield step('better', amounts, { score, best });
        }
      }
      // The next split in order: add a teaspoon to the last free slot, carrying left when over 100.
      let i = n - 2;
      for (; i >= 0; i--) {
        let used = 0;
        for (let j = 0; j <= i; j++) used += amounts[j];
        if (used < TEASPOONS) break;
        amounts[i] = 0;
      }
      if (i < 0) break;
      amounts[i]++;
      let used = 0;
      for (let j = 0; j < n - 1; j++) used += amounts[j];
      amounts[n - 1] = TEASPOONS - used;
    }
    // Show the best split again, with its own totals.
    const winner = bestAmounts;
    calories = 0;
    totals.fill(0);
    winner.forEach((a, i) => {
      calories += stock[i].calories * a;
      for (let p = 0; p < 4; p++) totals[p] += stock[i].properties[p] * a;
    });
    for (let p = 0; p < 4; p++) totals[p] = Math.max(0, totals[p]);
    score = best;
    const last = step('done', winner, { best });
    yield { ...last, view: { ...last.view, done: true } };
    return best;
  };
}
