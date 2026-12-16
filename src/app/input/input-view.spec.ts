import { TestBed } from '@angular/core/testing';
import { Focus } from '../puzzles/puzzle';
import { line } from './focus';
import { InputView } from './input-view';

describe('InputView', () => {
  async function render(text: string, focus?: Focus) {
    const fixture = TestBed.createComponent(InputView);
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
    return { page, list, show, texts };
  }

  const numbered = Array.from({ length: 5000 }, (_, i) => `line ${i}`).join('\n');

  it('highlights ranges and dims the lines before them, unless told not to', async () => {
    const text = 'abc\ndef\nghi';
    const { show, texts } = await render(text, { ranges: [[9, 10], [5, 6]] });
    expect(texts('mark')).toEqual(['e', 'h']);
    expect(texts('li')).toEqual(['abc', 'def', 'ghi']);
    expect(texts('li.current')).toEqual(['def', 'ghi']);
    expect(texts('li.past')).toEqual(['abc']);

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
    expect(list().scrollTop).toBeGreaterThan(3980 * 20);
  });

  it('counts the left padding when scrolling sideways to a focus', async () => {
    // The last of 40 characters of 8px ends at the right edge of 320px, before the padding.
    const { list } = await render('.'.repeat(100), { ranges: [[39, 40]] });
    expect(list().scrollLeft).toBeGreaterThan(0);
  });

  it('renders only a slice of a long line, around the focus', async () => {
    const text = `${'.'.repeat(15_000)}X${'.'.repeat(5000)}`;
    const { list, texts } = await render(text, { ranges: [[15_000, 15_001]] });
    expect(texts('mark')).toEqual(['X']);
    expect(texts('li')[0]!.length).toBeLessThanOrEqual(600);
    expect(list().scrollLeft).toBeGreaterThan(14_900 * 8);
    expect(list().scrollLeft).toBeLessThan(15_000 * 8);
  });
});
