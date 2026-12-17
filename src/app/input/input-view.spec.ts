import { TestBed } from '@angular/core/testing';
import { Focus } from '../puzzles/puzzle';
import { Display } from './display-store';
import { line } from './focus';
import { InputView } from './input-view';

describe('InputView', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function render(text: string, focus?: Focus, display: Display = 'list') {
    const fixture = TestBed.createComponent(InputView);
    fixture.componentRef.setInput('display', display);
    const page = fixture.nativeElement as HTMLElement;
    const show = async (focus?: Focus) => {
      fixture.componentRef.setInput('focus', focus);
      await fixture.whenStable();
    };
    fixture.componentRef.setInput('text', text);
    const list = () => page.querySelector<HTMLElement>('.lines')!;
    await fixture.whenStable();
    // jsdom does not scroll.
    for (const property of ['scrollTop', 'scrollLeft']) {
      Object.defineProperty(list(), property, { value: 0, writable: true });
    }
    await show(focus);
    const texts = (selector: string) =>
      [...page.querySelectorAll(selector)].map((e) => e.textContent);
    return { fixture, page, list, show, texts };
  }

  const numbered = Array.from({ length: 5000 }, (_, i) => `line ${i}`).join('\n');

  it('highlights ranges and dims the lines before them, unless told not to', async () => {
    const text = 'abc\ndef\nghi';
    const { show, texts } = await render(text, { ranges: [[9, 10], [5, 6]] });
    expect(texts('mark')).toEqual(['e', 'h']);
    expect(texts('li')).toEqual(['abc', 'def', 'ghi']);
    expect(texts('li.current')).toEqual(['def', 'ghi']);
    expect(texts('li.past')).toEqual(['abc', 'def']);

    await show({ ranges: [line(text, 2)], dim: false });
    expect(texts('mark')).toEqual(['ghi']);
    expect(texts('li.past')).toEqual([]);

    await show();
    expect(texts('mark, li.current, li.past')).toEqual([]);
  });

  it('tints the whole box for all', async () => {
    const { page, show, texts } = await render('abc', 'all');
    expect(page.querySelector('.lines.all')).not.toBeNull();
    expect(texts('mark')).toEqual([]);
    await show();
    expect(page.querySelector('.lines.all')).toBeNull();
  });

  it('scrolls to a new focus only, rendering few of 5000 lines', async () => {
    const focus = (): Focus => ({ ranges: [line(numbered, 4000)] });
    const { list, show, texts } = await render(numbered, focus());
    expect(texts('mark')).toEqual(['line 4000']);
    expect(texts('li').length).toBeLessThan(50);
    expect(list().scrollTop).toBeGreaterThan(3980 * 20);
    expect(list().scrollTop).toBeLessThanOrEqual(4000 * 20);

    list().scrollTop = 0;
    await show(focus());
    expect(list().scrollTop).toBe(0);
    await show({ ranges: [line(numbered, 4001)] });
    await vi.waitFor(() => expect(list().scrollTop).toBeGreaterThan(3980 * 20));
  });

  it('follows the first range given, not the lowest', async () => {
    const focus: Focus = { ranges: [line(numbered, 4000), line(numbered, 10)] };
    const { list, texts } = await render(numbered, focus);
    expect(texts('mark')).toEqual(['line 4000']);
    expect(list().scrollTop).toBeGreaterThan(3980 * 20);
  });

  it('counts the left padding when scrolling sideways to a focus', async () => {
    // The last of 40 characters of 8px ends at the right edge of 320px, before the padding.
    const { list } = await render('.'.repeat(100), { ranges: [[39, 40]] });
    expect(list().scrollLeft).toBeGreaterThan(0);
  });

  it('makes the list as wide as its longest line plus the padding on both sides', async () => {
    // The box is border-box, so a width of only the characters would leave the last one unreachable.
    const { page } = await render('.'.repeat(100));
    expect(page.querySelector('ul')!.style.minWidth).toBe('calc(100ch + 1rem)');
  });

  it('renders only a slice of a long line, around the focus', async () => {
    const text = `${'.'.repeat(15_000)}X${'.'.repeat(5000)}`;
    const { list, texts } = await render(text, { ranges: [[15_000, 15_001]] });
    expect(texts('mark')).toEqual(['X']);
    expect(texts('li')[0]!.length).toBeLessThanOrEqual(600);
    expect(list().scrollLeft).toBeGreaterThan(14_900 * 8);
    expect(list().scrollLeft).toBeLessThan(15_000 * 8);
  });

  it('glides to a focus further along, and stops when someone else scrolls', async () => {
    const text = '.'.repeat(1000);
    const at = (i: number): Focus => ({ ranges: [[i, i + 1]] });
    const { list, show } = await render(text, at(0));
    // The focus ends a quarter of the 320px from the right edge.
    const goal = 8 + 501 * 8 - 240;
    await show(at(500));
    expect(list().scrollLeft).toBeLessThan(goal);
    await vi.waitFor(() => expect(list().scrollLeft).toBe(goal));

    await show(at(900));
    list().scrollLeft = 100;
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(list().scrollLeft).toBe(100);
  });

  it('keeps a fast moving focus in view while gliding', async () => {
    const text = Array.from({ length: 500 }, () => '.'.repeat(1000)).join('\n');
    const at = (row: number, column: number): Focus => ({
      ranges: [[row * 1001 + column, row * 1001 + column + 1]],
    });
    const { list, show } = await render(text, at(0, 0));
    let frames: FrameRequestCallback[] = [];
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame));
    for (let i = 1; i <= 20; i++) {
      await show(at(i * 10, i * 40));
      now += 16;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
      // The list is 320px by 240px.
      const x = 8 + i * 40 * 8 - list().scrollLeft;
      const y = i * 10 * 20 - list().scrollTop;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(320 - 8);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(240 - 20);
    }
  });

  it('jumps under reduced motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { list, show } = await render('.'.repeat(1000), { ranges: [[0, 1]] });
    await show({ ranges: [[500, 501]] });
    expect(list().scrollLeft).toBe(8 + 501 * 8 - 240);
  });

  // Without layout a row holds the 38 characters of 8px that fit in 320px.
  it('wraps a long line, rendering only the rows around the focus', async () => {
    const long = `${'.'.repeat(15_000)}X${'.'.repeat(5000)}`;
    const { list, texts } = await render(`${long}\nend`, { ranges: [[15_000, 15_001]] }, 'wrapped');
    expect(texts('mark')).toEqual(['X']);
    expect(texts('li').every((row) => row!.length <= 38)).toBe(true);
    expect(texts('li').join('').length).toBeLessThan(2000);
    expect(list().scrollTop).toBeGreaterThan(380 * 20);
    expect(list().scrollLeft).toBe(0);
  });

  it('makes a tab one column wide in list and wrapped rows', async () => {
    for (const display of ['list', 'wrapped'] as const) {
      const { list } = await render('a\tb', undefined, display);
      expect(getComputedStyle(list()).getPropertyValue('tab-size')).toBe('1');
    }
  });

  it('wraps 5000 lines, highlighting and dimming whole lines', async () => {
    const text = `${'a'.repeat(50)}\n${'b'.repeat(50)}\n${numbered}`;
    const { show, texts } = await render(text, { ranges: [[95, 96]] }, 'wrapped');
    expect(texts('mark')).toEqual(['b']);
    expect(texts('li.current')).toEqual(['b'.repeat(38), 'b'.repeat(12)]);
    expect(texts('li.past')).toEqual(['a'.repeat(38), 'a'.repeat(12)]);
    expect(texts('li').length).toBeLessThan(50);
    await show({ ranges: [line(text, 4000)] });
    await vi.waitFor(() => expect(texts('mark')).toEqual(['line 3998']));
  });
});
