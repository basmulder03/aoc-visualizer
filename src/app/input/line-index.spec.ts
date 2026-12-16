import { lineAt, lineStarts } from './line-index';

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
});
