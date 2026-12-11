import { highlight, pseudocode } from './pseudocode';

describe('pseudocode', () => {
  it('removes the common indent, hides step names and renders arrows', () => {
    expect(pseudocode`
      x <- 0          @start
      if x = 0 then
          x <- 1      @set

      return x        @done
    `).toEqual([
      { name: 'start', text: 'x ← 0' },
      { name: undefined, text: 'if x = 0 then' },
      { name: 'set', text: '    x ← 1' },
      { name: undefined, text: '' },
      { name: 'done', text: 'return x' },
    ]);
  });

  it('marks keywords, but not inside words or string literals', () => {
    const keywords = (text: string) =>
      highlight(text)
        .filter((s) => s.keyword)
        .map((s) => s.text);
    expect(keywords('for each item in list do')).toEqual(['for each', 'do']);
    expect(keywords('if c = "if then" then return done')).toEqual(['if', 'then', 'return']);
    expect(keywords('else')).toEqual(['else']);
  });

  it('keeps the whole line when highlighting', () => {
    const line = '    if c = "else" then';
    expect(highlight(line).map((s) => s.text).join('')).toBe(line);
  });
});
