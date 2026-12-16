import { TestBed } from '@angular/core/testing';
import { App, LOAD_PUZZLE, RELOAD } from './app';
import { fakeWorker } from './player/fake-worker';
import { PLAYER_WORKER } from './player/player';
import { loadPuzzle } from './puzzles/registry';

describe('App', () => {
  const reload = vi.fn();

  async function render(load = loadPuzzle) {
    TestBed.resetTestingModule();
    const worker = fakeWorker();
    TestBed.configureTestingModule({
      providers: [
        { provide: PLAYER_WORKER, useValue: worker.worker },
        { provide: LOAD_PUZZLE, useValue: load },
        { provide: RELOAD, useValue: reload },
      ],
    });
    const fixture = TestBed.createComponent(App);
    const page = fixture.nativeElement as HTMLElement;
    // Waits for the puzzle to load, answers the worker's requests and renders the result.
    const settle = async () => {
      await fixture.whenStable();
      await worker.flush();
      await fixture.whenStable();
    };
    await settle();
    const text = (selector: string) => page.querySelector(selector)?.textContent?.trim();
    const paste = async (value: string) => {
      page.querySelector<HTMLButtonElement>('.edit')!.click();
      await settle();
      const draft = page.querySelector('textarea')!;
      draft.value = value;
      draft.dispatchEvent(new Event('input'));
      await settle();
      page.querySelector<HTMLButtonElement>('.use')!.click();
      await settle();
    };
    return { page, text, paste, settle };
  }

  /** Renders with day 1 loaded; other days arrive only when the test says so. */
  async function renderSlow() {
    const requests: { arrive: () => Promise<unknown>; fail: () => void }[] = [];
    const app = await render((year, day) => {
      if (day === 1) return loadPuzzle(year, day);
      const { promise, resolve, reject } = Promise.withResolvers<void>();
      const loaded = promise.then(() => loadPuzzle(year, day));
      requests.push({ arrive: () => (resolve(), loaded), fail: () => reject(new Error('offline')) });
      return loaded;
    });
    const pick = (day: number) => {
      app.page.querySelectorAll<HTMLButtonElement>('.days button')[day - 1].click();
      TestBed.tick();
    };
    return { ...app, requests, pick };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('shows the example of the first puzzle', async () => {
    const { page, text } = await render();
    expect(text('h1')).toBe('AoC Visualizer');
    expect(text('.source')).toBe('Using our example.');
    expect(text('.current')).toBe('floor ← 0');
    expect(page.querySelector('a')?.href).toBe('https://adventofcode.com/2015/day/1');
  });

  it('keeps the puzzle on show while browsing years and when it is picked again', async () => {
    const { page, text, settle } = await render();
    const click = async (selector: string, label: string) => {
      [...page.querySelectorAll<HTMLButtonElement>(selector)]
        .find((b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label)!
        .click();
      await settle();
    };
    await click('.controls button', 'Step forward');
    const line = text('.current');

    await click('.years button', '2025');
    expect(text('h2')).toBe('2015 day 1: Elevator instructions');
    expect(page.querySelector('a')?.href).toBe('https://adventofcode.com/2015/day/1');
    await click('.years button', '2015');
    await click('.days button', '1');
    expect(text('.current')).toBe(line);
  });

  it('shows the pseudocode of both parts with its indentation and keywords', async () => {
    const { page, settle } = await render();
    const lines = () =>
      [...page.querySelectorAll('ol.code:not([aria-hidden]) li')].map((li) => li.textContent);
    expect(lines()[3]).toBe('        floor ← floor + 1');
    expect(lines()[4]).toBe('    else');
    expect(page.querySelector('.keyword')?.textContent).toBe('for each');

    page.querySelector<HTMLInputElement>('.part input[value="2"]')!.click();
    await settle();
    expect(lines().at(-1)).toBe('return never');
  });

  it('keeps the other part in the page, hidden, to hold the height of the longer one', async () => {
    const { page, settle } = await render();
    const listings = () => [...page.querySelectorAll('ol.code')];
    const hidden = () => listings().map((ol) => ol.getAttribute('aria-hidden'));
    expect(hidden()).toEqual([null, 'true']);
    expect(listings()[1].querySelector('.current')).toBeNull();

    page.querySelector<HTMLInputElement>('.part input[value="2"]')!.click();
    await settle();
    expect(hidden()).toEqual(['true', null]);
    expect(listings()[0].querySelector('.current')).toBeNull();
    expect(listings()[1].querySelector('.current')).not.toBeNull();
  });

  it('keeps pasted input across a reload, for both parts, until reset', async () => {
    await (await render()).paste(')))');

    const reloaded = await render();
    expect(reloaded.text('.answer')).toBe('Answer: -3');
    reloaded.page.querySelector<HTMLInputElement>('.part input[value="2"]')!.click();
    await reloaded.settle();
    expect(reloaded.text('.answer')).toBe('Answer: 1');

    reloaded.page.querySelector<HTMLButtonElement>('.source button')!.click();
    await reloaded.settle();
    expect(reloaded.text('.source')).toBe('Using our example.');
    expect((await render()).text('.source')).toBe('Using our example.');
  });

  async function chooseTheme({ page, settle }: Awaited<ReturnType<typeof render>>, value: string) {
    page.querySelector<HTMLInputElement>(`.theme input[aria-label="${value} theme"]`)!.click();
    await settle();
  }
  const theme = () => document.documentElement.dataset['theme'];

  it('follows the system theme by default and remembers another choice', async () => {
    const app = await render();
    expect(theme()).toBe('system');
    await chooseTheme(app, 'dark');
    expect(theme()).toBe('dark');

    const reloaded = await render();
    expect(theme()).toBe('dark');
    expect(reloaded.page.querySelector<HTMLInputElement>('.theme input:checked')!.value).toBe('dark');
    await chooseTheme(reloaded, 'system');
    await render();
    expect(theme()).toBe('system');
  });

  it('ignores a stored theme it does not know', async () => {
    localStorage.setItem('aoc-theme', 'sepia');
    await render();
    expect(theme()).toBe('system');
  });

  it('still changes the theme when storage fails', async () => {
    for (const method of ['getItem', 'setItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('blocked');
      });
    }
    const app = await render();
    expect(theme()).toBe('system');
    await chooseTheme(app, 'light');
    expect(theme()).toBe('light');
  });

  it('shows the input being read in its own panel, apart from the animation', async () => {
    const { page, text } = await render();
    expect(text('.input h3')).toBe('Input');
    expect(text('.input li')).toBeTruthy();
    expect(page.querySelector('.input .edit')).not.toBeNull();
    expect(page.querySelector('.input .source')).not.toBeNull();
    expect(page.querySelectorAll('.stage pre')).toHaveLength(1);
  });

  it('shows the input on a wheel unless another display was chosen', async () => {
    expect((await render()).page.querySelector('app-wheel')).not.toBeNull();
    localStorage.setItem('aoc-input-display', 'wrapped');
    const { page } = await render();
    expect(page.querySelector('app-wheel')).toBeNull();
    expect(page.querySelector('.lines.wrapped')).not.toBeNull();
  });

  it('lists the input lines, rendering only those near the scroll position', async () => {
    localStorage.setItem('aoc-input-display', 'list');
    localStorage.setItem(
      'aoc-input:2015-1',
      Array.from({ length: 6000 }, (_, i) => `(${i}`).join('\r\n'),
    );
    const { page, settle } = await render();
    const lines = () => [...page.querySelectorAll('.input li')].map((li) => li.textContent);
    expect(lines().slice(0, 2)).toEqual(['(0', '(1']);
    expect(lines().length).toBeLessThan(50);

    const list = page.querySelector<HTMLElement>('.lines')!;
    Object.defineProperty(list, 'scrollTop', { value: 6000 * 20, writable: true });
    list.dispatchEvent(new Event('scroll'));
    await settle();
    expect(lines().at(-1)).toBe('(5999');
    expect(lines().length).toBeLessThan(50);
  });

  it('edits the input, using it or cancelling', async () => {
    const { page, text, settle } = await render();
    const click = async (selector: string) => {
      page.querySelector<HTMLButtonElement>(selector)!.click();
      await settle();
    };
    const draft = () => page.querySelector('textarea')!;
    await click('.edit');
    expect(draft().value).toBeTruthy();
    draft().value = ')))';
    await click('.input button:last-of-type');
    expect(page.querySelector('textarea')).toBeNull();
    expect(text('.source')).toBe('Using our example.');

    await click('.edit');
    draft().value = '((';
    draft().dispatchEvent(new Event('input'));
    await settle();
    await click('.use');
    expect(page.querySelector('textarea')).toBeNull();
    expect(text('.input li')).toBe('((');
    expect(text('.answer')).toBe('Answer: 2');
  });

  it('saves unchanged input again after a failed save', async () => {
    const { page, settle } = await render();
    const click = async (selector: string) => {
      page.querySelector<HTMLButtonElement>(selector)!.click();
      await settle();
    };
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    await click('.edit');
    const draft = page.querySelector('textarea')!;
    draft.value = '((';
    draft.dispatchEvent(new Event('input'));
    await settle();
    await click('.use');
    expect(page.querySelector('.input [role=alert]')).not.toBeNull();

    setItem.mockRestore();
    await click('.edit');
    await click('.use');
    expect(localStorage.getItem('aoc-input:2015-1')).toBe('((');
    expect(page.querySelector('.input [role=alert]')).toBeNull();
  });

  it('does not store the example when it is used unchanged', async () => {
    const { page, text, settle } = await render();
    page.querySelector<HTMLButtonElement>('.edit')!.click();
    await settle();
    page.querySelector<HTMLButtonElement>('.use')!.click();
    await settle();
    expect(page.querySelector('textarea')).toBeNull();
    expect(text('.source')).toBe('Using our example.');
    expect(localStorage.getItem('aoc-input:2015-1')).toBeNull();
  });

  it('highlights the focus of the frame in the input', async () => {
    const { page } = await render(async (year, day) => ({
      ...(await loadPuzzle(year, day)),
      draw: () => ({ panels: [], focus: 'all' as const }),
    }));
    expect(page.querySelector('.input .lines.all')).not.toBeNull();
  });

  it.each(['.lines', 'textarea'])('uses a long CRLF paste on %s at once, with LF', async (target) => {
    const { page, text, settle } = await render();
    if (target === 'textarea') {
      page.querySelector<HTMLButtonElement>('.edit')!.click();
      await settle();
    }
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    const getData = () => '(\r\n'.repeat(7000);
    Object.defineProperty(paste, 'clipboardData', { value: { getData } });
    page.querySelector(target)!.dispatchEvent(paste);
    await settle();
    expect(paste.defaultPrevented).toBe(true);
    expect(localStorage.getItem('aoc-input:2015-1')).toBe('(\n'.repeat(7000));
    expect(text('.source')).toContain('Using your input (14000 characters).');
    expect(text('.answer')).toBe('Answer: 7000');
    expect(page.querySelector('textarea')).toBeNull();
  });

  it('copies the answer and says so for a moment', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    try {
      const { text, paste, page, settle } = await render();
      await paste(')))');
      expect(text('.answer pre')).toBe('-3');
      vi.useFakeTimers({ toFake: ['setTimeout'] });
      page.querySelector<HTMLButtonElement>('.copy')!.click();
      await Promise.resolve();
      expect(writeText).toHaveBeenCalledWith('-3');
      TestBed.tick();
      expect(text('.copy')).toBe('Copied');
      vi.advanceTimersByTime(2000);
      TestBed.tick();
      expect(text('.copy')).toBe('Copy');
      vi.useRealTimers();
      await settle();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it('still uses pasted input when storage fails', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const { text, paste } = await render();
    await paste(')))');
    expect(text('.answer')).toBe('Answer: -3');
    expect(text('.error')).toContain('could not save');
  });

  it.each([[0, 1], [1, 0]])('shows only the last day picked, arriving %i then %i', async (...order) => {
    localStorage.setItem('aoc-input:2015-3', '^^^');
    const { text, requests, pick, settle } = await renderSlow();
    pick(3);
    pick(6);
    expect(text('h2')).toBe('2015 day 1: Elevator instructions');
    for (const i of order) {
      await requests[i].arrive();
      TestBed.tick();
      expect(text('h2')).not.toContain('day 3');
    }
    await settle();
    expect(text('h2')).toBe('2015 day 6: A grid of lights');
    expect(text('.source')).toBe('Using our example.');
    expect(localStorage.getItem('aoc-input:2015-6')).toBeNull();
  });

  it('takes no input while a day is loading, and can go back without restarting', async () => {
    const { page, text, requests, pick, settle } = await renderSlow();
    page.querySelector<HTMLButtonElement>('[aria-label="Step forward"]')!.click();
    TestBed.tick();
    const line = text('.current');
    pick(3);
    page.querySelector<HTMLButtonElement>('.edit')!.click();
    TestBed.tick();
    const draft = page.querySelector('textarea')!;
    draft.value = '^^^';
    draft.dispatchEvent(new Event('input'));
    TestBed.tick();
    expect(page.querySelector<HTMLButtonElement>('.use')!.disabled).toBe(true);

    pick(1);
    await requests[0].arrive();
    await settle();
    expect(text('h2')).toBe('2015 day 1: Elevator instructions');
    expect(text('.current')).toBe(line);
  });

  it('after a failed load, can pick the day again or retry by reloading on it', async () => {
    const { page, text, requests, pick, settle } = await renderSlow();
    pick(3);
    requests[0].fail();
    await settle();
    expect(text('.error')).toContain('Could not load 2015 day 3.');
    expect(text('h2')).toBe('2015 day 1: Elevator instructions');
    page.querySelector<HTMLButtonElement>('.retry')!.click();
    expect(reload).toHaveBeenCalled();
    pick(3);
    await requests[1].arrive();
    await settle();
    expect(text('h2')).toBe('2015 day 3: Deliveries on a grid');
    // The reloaded page opens the retried day, and the one after that the first again.
    expect((await render()).text('h2')).toBe('2015 day 3: Deliveries on a grid');
    expect((await render()).text('h2')).toBe('2015 day 1: Elevator instructions');
  });
});
