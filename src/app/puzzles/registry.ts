import { days as days2015 } from './2015';
import { days as days2016 } from './2016';
import { days as days2017 } from './2017';
import { Days, Puzzle } from './puzzle';

const years: Record<number, Days> = {
  2015: days2015,
  2016: days2016,
  2017: days2017,
};

/** Every puzzle we have built, known without loading any. */
export const puzzleIds = Object.entries(years).flatMap(([year, days]) =>
  Object.keys(days).map((day) => ({ year: Number(year), day: Number(day) })),
);

export function hasPuzzle(year: number, day: number): boolean {
  return !!years[year]?.[day];
}

/** The title of a built puzzle, known without loading it. */
export function puzzleTitle(year: number, day: number): string | undefined {
  return years[year]?.[day]?.title;
}

export async function loadPuzzle(year: number, day: number): Promise<Puzzle> {
  const entry = years[year]?.[day];
  if (!entry) throw new Error(`No puzzle for ${year} day ${day}`);
  const { puzzle } = await entry.load();
  return { ...puzzle, title: entry.title };
}
