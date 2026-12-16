import { lineAt, lineStarts, segments } from './line-index';

describe('line index', () => {
  const lines = (text: string) => lineStarts(text).map((_, i) => lineAt(text, i));

  it('cuts out the lines, ignoring a final newline', () => {
    expect(lines('ab\n\ncd')).toEqual(['ab', '', 'cd']);
    expect(lines('ab\ncd\n')).toEqual(['ab', 'cd']);
    expect(lines('ab\n\n')).toEqual(['ab', '']);
    expect(lines('')).toEqual(['']);
  });

  it('keeps the starts of the last text', () => {
    expect(lineStarts('a\nb')).toBe(lineStarts('a\nb'));
    expect(lineStarts('a\nb\nc')).toEqual([0, 2, 4]);
  });

  it('cuts the shown text where the ranges are, marking those inside', () => {
    expect(segments('abcdef', 10, [[11, 13]])).toEqual([
      { text: 'a', marked: false },
      { text: 'bc', marked: true },
      { text: 'def', marked: false },
    ]);
    expect(segments('abc', 0, [[0, 1]])).toEqual([
      { text: 'a', marked: true },
      { text: 'bc', marked: false },
    ]);
    expect(segments('abc', 0, [])).toEqual([{ text: 'abc', marked: false }]);
    expect(segments('abc', 0, [[5, 9]])).toEqual([{ text: 'abc', marked: false }]);
  });
});
