import { describe, expect, it } from 'vitest';
import { PLACEHOLDER_TITLE, placeholderMarkup } from './placeholder';

describe('placeholderMarkup', () => {
  it('renders the title as a heading', () => {
    expect(placeholderMarkup()).toContain(`<h1>${PLACEHOLDER_TITLE}</h1>`);
  });
});
