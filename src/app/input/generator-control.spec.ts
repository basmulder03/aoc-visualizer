import { TestBed } from '@angular/core/testing';
import { App, LOAD_PUZZLE } from '../app';
import { fakeWorker } from '../player/fake-worker';
import { PLAYER_WORKER } from '../player/player';
import { loadPuzzle } from '../puzzles/registry';
import { generate } from './generate';
import { GENERATE_WORKER, GenerateWorker } from './generator-control';

describe('GeneratorControl', () => {
  async function render() {
    const player = fakeWorker();
    /** Workers that answer only when the test says so. */
    const workers: { answer: (before?: () => void) => Promise<void>; terminate: ReturnType<typeof vi.fn> }[] = [];
    const makeWorker = (): GenerateWorker => {
      const terminate = vi.fn();
      const worker: GenerateWorker = {
        onmessage: null,
        onerror: null,
        terminate,
        postMessage: (request: Parameters<typeof generate>[0]) => {
          const answer = async (before?: () => void) => {
            const data = await generate(request);
            before?.();
            worker.onmessage!.call(null as never, { data } as MessageEvent);
          };
          workers.push({ answer, terminate });
        },
      };
      return worker;
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PLAYER_WORKER, useValue: player.worker },
        { provide: LOAD_PUZZLE, useValue: loadPuzzle },
        { provide: GENERATE_WORKER, useValue: makeWorker },
      ],
    });
    const fixture = TestBed.createComponent(App);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      await fixture.whenStable();
      await player.flush();
      await fixture.whenStable();
    };
    await settle();
    const click = async (selector: string) => {
      page.querySelector<HTMLElement>(selector)!.click();
      await settle();
    };
    const answer = async (before?: () => void) => {
      await workers.at(-1)!.answer(before);
      await settle();
    };
    const type = (name: string, value: string) => {
      const field = page.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    const text = (selector: string) => page.querySelector(selector)?.textContent?.trim();
    return { page, click, answer, type, text, settle, workers };
  }

  afterEach(() => localStorage.clear());

  it('is shown only for days with a generator', async () => {
    const { page, click } = await render();
    expect(page.querySelector('app-generator-control')).not.toBeNull();
    await click('.days button:nth-of-type(5)');
    expect(page.querySelector('app-generator-control')).toBeNull();
  });

  it('replaces a generated input without asking', async () => {
    const { click, answer, type, text, page } = await render();
    type('floor', '-4');
    await click('.generate');
    await answer();
    expect(text('.answer')).toBe('Answer: -4');
    expect(text('.source')).toContain('Using your input (100 characters).');

    type('floor', '6');
    await click('.generate');
    await answer();
    expect(page.querySelector('.replace')).toBeNull();
    expect(text('.answer')).toBe('Answer: 6');
  });

  it('asks before replacing a pasted input', async () => {
    localStorage.setItem('aoc-input:2015-1', '((');
    const { click, answer, type, text } = await render();
    expect(text('.answer')).toBe('Answer: 2');
    type('floor', '6');
    await click('.generate');
    await answer();
    expect(text('.answer')).toBe('Answer: 2');
    await click('.keep');
    expect(text('.answer')).toBe('Answer: 2');

    await click('.generate');
    await answer();
    await click('.replace');
    expect(text('.answer')).toBe('Answer: 6');
  });

  const bad = [['floor', '101'], ['size', ''], ['seed', '-1']];
  it.each(bad)('shows why %s "%s" fails', async (name, value) => {
    const { click, answer, type, text } = await render();
    type(name, value);
    await click('.generate');
    await answer();
    expect(text('app-generator-control .error')).toBeTruthy();
    expect(text('.source')).toBe('Using our example.');
  });

  it('drops an answer for another part, or over input stored meanwhile', async () => {
    const { page, click, answer, text } = await render();
    const switchPart = () => page.querySelector<HTMLElement>('.part input[value="2"]')!.click();
    await click('.generate');
    await answer(switchPart); // Before the view has caught up.
    expect(text('.source')).toBe('Using our example.');

    await click('.generate');
    await answer(() => localStorage.setItem('aoc-input:2015-1', '(('));
    expect(localStorage.getItem('aoc-input:2015-1')).toBe('((');
    expect(text('app-generator-control ~ .error, main > .error')).toContain('Another tab');
  });

  it('terminates the worker on cancel and on changing part', async () => {
    const { page, click, workers } = await render();
    await click('.generate');
    await click('.cancel');
    expect(workers[0].terminate).toHaveBeenCalled();
    expect(page.querySelector('.cancel')).toBeNull();

    await click('.generate');
    await click('.part input[value="2"]');
    expect(workers[1].terminate).toHaveBeenCalled();
    expect(page.querySelector('input[name="position"]')).not.toBeNull();
  });
});
