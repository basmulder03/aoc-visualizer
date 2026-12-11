import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { fakeWorker } from './player/fake-worker';
import { PLAYER_WORKER } from './player/player';

describe('App', () => {
  async function render() {
    TestBed.resetTestingModule();
    const worker = fakeWorker();
    TestBed.configureTestingModule({
      providers: [{ provide: PLAYER_WORKER, useValue: worker.worker }],
    });
    const fixture = TestBed.createComponent(App);
    const page = fixture.nativeElement as HTMLElement;
    const settle = () => (worker.flush(), fixture.whenStable());
    await settle();
    const text = (selector: string) => page.querySelector(selector)?.textContent?.trim();
    const paste = async (value: string) => {
      const draft = page.querySelector('textarea')!;
      draft.value = value;
      draft.dispatchEvent(new Event('input'));
      await settle();
      page.querySelector<HTMLButtonElement>('.use')!.click();
      await settle();
    };
    return { page, text, paste, settle };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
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
        .find((b) => b.textContent?.trim() === label)!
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
    const lines = () => [...page.querySelectorAll('ol.code li')].map((li) => li.textContent);
    expect(lines()[3]).toBe('        floor ← floor + 1');
    expect(lines()[4]).toBe('    else');
    expect(page.querySelector('.keyword')?.textContent).toBe('for each');

    const part = page.querySelector<HTMLSelectElement>('.part select')!;
    part.value = '2';
    part.dispatchEvent(new Event('change'));
    await settle();
    expect(lines().at(-1)).toBe('return never');
  });

  it('keeps pasted input across a reload, for both parts, until reset', async () => {
    await (await render()).paste(')))');

    const reloaded = await render();
    expect(reloaded.text('.answer')).toBe('Answer: -3');
    const part = reloaded.page.querySelector<HTMLSelectElement>('.part select')!;
    part.value = '2';
    part.dispatchEvent(new Event('change'));
    await reloaded.settle();
    expect(reloaded.text('.answer')).toBe('Answer: 1');

    reloaded.page.querySelector<HTMLButtonElement>('.source button')!.click();
    await reloaded.settle();
    expect(reloaded.text('.source')).toBe('Using our example.');
    expect((await render()).text('.source')).toBe('Using our example.');
  });

  async function chooseTheme({ page, settle }: Awaited<ReturnType<typeof render>>, value: string) {
    const select = page.querySelector<HTMLSelectElement>('.theme select')!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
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
    expect(reloaded.page.querySelector<HTMLSelectElement>('.theme select')!.value).toBe('dark');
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

  it('still uses pasted input when storage fails', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const { text, paste } = await render();
    await paste(')))');
    expect(text('.answer')).toBe('Answer: -3');
    expect(text('.error')).toContain('could not save');
  });
});
