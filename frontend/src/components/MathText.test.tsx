// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { MathText } from './MathText.tsx';
import { copySelectedMath } from '../lib/copy-maths.ts';

afterEach(() => { cleanup(); window.getSelection()?.removeAllRanges(); });
describe('readable maths and selection copying', () => {
  it('renders stacked fractions with accessible MathML while keeping a single plain copy source', async () => {
    const { container } = render(<MathText text={'1/2 + 1/4 = 3/4 litres\nKeep the units.'} />);
    await waitFor(() => expect(container.querySelector('mfrac')).not.toBeNull());
    expect(container.querySelectorAll('annotation')).toHaveLength(1);
    expect(container.querySelector('[data-math-plain]')?.getAttribute('data-math-plain')).toBe('1/2 + 1/4 = 3/4');
    expect(container.textContent).toContain('Keep the units.');
    expect(container.querySelectorAll('.math-text-multiline > .math-text-line')).toHaveLength(2);
  });
  it('copies a partially selected fraction as the complete expression without duplicate glyphs', () => {
    const { container } = render(<article onCopy={copySelectedMath}><p>Milk: <span data-math-plain="1/2"><span>1</span><span>2</span><span aria-hidden="true">1/2</span></span> litres.</p></article>);
    const numerator = container.querySelector('[data-math-plain] > span')?.firstChild;
    if (!numerator) throw new Error('Missing numerator.');
    const range = document.createRange(); range.selectNodeContents(numerator);
    window.getSelection()?.addRange(range);
    const setData = vi.fn(); fireEvent.copy(container.querySelector('article') as HTMLElement, { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith('text/plain', '1/2');
  });
  it('keeps lines and base labels when copying a whole worked solution, excluding copy controls', () => {
    const { container } = render(<article onCopy={copySelectedMath}><p>First convert <span data-math-plain="23 (base 5)">235235</span>.</p><p>Then add.<br />Answer: 13 (base 10).</p><div className="copy-controls"><button>Copy</button><textarea value="Hidden answer" readOnly /></div></article>);
    const article = container.querySelector('article');
    if (!article) throw new Error('Missing article.');
    const range = document.createRange(); range.selectNodeContents(article); window.getSelection()?.addRange(range);
    const setData = vi.fn(); fireEvent.copy(article, { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith('text/plain', 'First convert 23 (base 5).\nThen add.\nAnswer: 13 (base 10).');
  });
  it('preserves every line when the selection contains the contents of a multiline maths block', () => {
    const { container } = render(<article onCopy={copySelectedMath}><MathText text={'1/2 = 2/4\n3/4 = 6/8'} /></article>);
    const block = container.querySelector('.math-text-multiline');
    if (!block) throw new Error('Missing working block.');
    const range = document.createRange(); range.selectNodeContents(block); window.getSelection()?.addRange(range);
    const setData = vi.fn(); fireEvent.copy(block, { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith('text/plain', '1/2 = 2/4\n3/4 = 6/8');
  });
});
