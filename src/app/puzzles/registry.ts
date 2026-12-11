import { days as days2015 } from './2015';
import { Days, Puzzle } from './puzzle';

const years: Record<number, Days> = {
  2015: days2015,
};

/** Every puzzle we have built, known without loading any. */
export const puzzleIds = Object.entries(years).flatMap(([year, days]) =>
  Object.keys(days).map((day) => ({ year: Number(year), day: Number(day) })),
);

export function hasPuzzle(year: number, day: number): boolean {
  return !!years[year]?.[day];
}

export async function loadPuzzle(year: number, day: number): Promise<Puzzle> {
  const load = years[year]?.[day];
  if (!load) throw new Error(`No puzzle for ${year} day ${day}`);
  return (await load()).puzzle;
}
