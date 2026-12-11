import { puzzles } from './registry';

/** Inputs besides the example, to reach the branches it misses. */
const extraInputs: Record<string, string[]> = {
  '2015/1': ['((', ''],
};

describe.each(puzzles)('pseudocode of $year day $day', ({ year, day, example, parts }) => {
  it.each([1, 2] as const)('part %i defines each step name exactly once', (part) => {
    const { pseudocode, solve } = parts[part];
    const names = pseudocode.flatMap((line) => line.name ?? []);
    expect(names).toEqual([...new Set(names)]);

    for (const input of [example, ...(extraInputs[`${year}/${day}`] ?? [])]) {
      for (const { line } of solve(input)) expect(names).toContain(line);
    }
  });
});
