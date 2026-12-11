import { inputUrl, puzzleUrl } from './links';
import { puzzleIds } from './registry';

describe('puzzle links', () => {
  it.each(puzzleIds)('links to $year day $day and its input', ({ year, day }) => {
    expect(puzzleUrl(year, day)).toBe(`https://adventofcode.com/${year}/day/${day}`);
    expect(inputUrl(year, day)).toBe(`https://adventofcode.com/${year}/day/${day}/input`);
  });
});
