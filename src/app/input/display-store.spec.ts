import { loadDisplay, saveDisplay } from './display-store';

describe('display store', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('remembers the mode, and falls back to the wheel for an unknown one', () => {
    expect(loadDisplay()).toBe('wheel');
    for (const mode of ['list', 'wrapped'] as const) {
      saveDisplay(mode);
      expect(loadDisplay()).toBe(mode);
    }
    localStorage.setItem('aoc-input-display', 'spiral');
    expect(loadDisplay()).toBe('wheel');
  });

  it('tolerates storage errors', () => {
    const fail = () => {
      throw new Error('denied');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fail);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail);
    expect(() => saveDisplay('wrapped')).not.toThrow();
    expect(loadDisplay()).toBe('wheel');
  });
});
