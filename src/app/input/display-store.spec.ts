import { loadDisplay, saveDisplay } from './display-store';

describe('display store', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('remembers the mode, and falls back to the list for an unknown one', () => {
    expect(loadDisplay()).toBe('list');
    saveDisplay('wrapped');
    expect(loadDisplay()).toBe('wrapped');
    localStorage.setItem('aoc-input-display', 'spiral');
    expect(loadDisplay()).toBe('list');
  });

  it('tolerates storage errors', () => {
    const fail = () => {
      throw new Error('denied');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fail);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail);
    expect(() => saveDisplay('wrapped')).not.toThrow();
    expect(loadDisplay()).toBe('list');
  });
});
