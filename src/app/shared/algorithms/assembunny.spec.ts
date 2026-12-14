import { execute, parseProgram, text, valid } from './assembunny';

describe('assembunny out', () => {
  it('is known only to a computer that emits', () => {
    expect(parseProgram(['out b', 'out -1'], false, true).map(text)).toEqual(['out b', 'out -1']);
    for (const toggles of [false, true]) {
      expect(() => parseProgram(['out b'], toggles)).toThrow('Unknown instruction "out"');
    }
    expect(() => parseProgram(['tgl a'], false, true)).toThrow('Unknown instruction "tgl"');
    expect(() => parseProgram(['out'], false, true)).toThrow('"out" takes 1 argument');
  });

  it('changes no register', () => {
    const regs = { a: 1, b: 2, c: 3, d: 4 };
    const [out] = parseProgram(['out b'], false, true);
    expect([execute(out, regs), valid(out), regs]).toEqual([1, true, { a: 1, b: 2, c: 3, d: 4 }]);
  });
});
