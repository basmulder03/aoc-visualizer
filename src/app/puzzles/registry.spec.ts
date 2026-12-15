import { loadPuzzle, puzzleIds } from './registry';

const puzzles = await Promise.all(puzzleIds.map(({ year, day }) => loadPuzzle(year, day)));

/** Inputs besides the example, to reach the branches it misses. */
const extraInputs: Record<string, string[]> = {
  '2015/1': ['((', ''],
  // One unlike two others.
  '2017/7': ['a (1) -> b, c, d\nb (1)\nc (1)\nd (2)'],
  // One period blocks every delay by itself, or two periods do together.
  '2017/13': ['0: 2\n1: 2', '0: 2\n1: 3\n3: 3'],
};

it('registers each puzzle under its own year and day', () => {
  expect(puzzles.map(({ year, day }) => ({ year, day }))).toEqual(puzzleIds);
});

describe.each(puzzles)('pseudocode of $year day $day', ({ year, day, example, parts }) => {
  it.each([1, 2] as const)('part %i defines each step name exactly once', (part) => {
    const { pseudocode, solve } = parts[part];
    const names = pseudocode.flatMap((line) => line.name ?? []);
    expect(names).toEqual([...new Set(names)]);

    for (const input of [example, ...(extraInputs[`${year}/${day}`] ?? [])]) {
      for (const { line } of solve(input)) expect(names).toContain(line);
    }
  }, 120_000); // The slowest example, 2016 day 14 part 2, is over 30 million hashes.
});
