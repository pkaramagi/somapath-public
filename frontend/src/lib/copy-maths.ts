import type { ClipboardEvent } from 'react';

function selectedMath(node: Node): Element | null {
  return (node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement)?.closest('[data-math-plain]') ?? null;
}

function readableText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node instanceof Element && node.tagName === 'BR') return '\n';
  const text = [...node.childNodes].map(readableText).join('');
  if (node instanceof Element && node.classList.contains('math-text-line')) return `${text}\n`;
  return node instanceof Element && /^(P|DIV|ARTICLE|SECTION|H[1-6])$/.test(node.tagName) ? `${text}\n` : text;
}

/** A partial visual fraction copies the complete expression, with its slash/signs. */
export function copySelectedMath(event: ClipboardEvent<HTMLElement>): void {
  if (event.defaultPrevented) return;
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
  const range = selection.getRangeAt(0).cloneRange();
  if (!event.currentTarget.contains(range.commonAncestorContainer)) return;
  const start = selectedMath(range.startContainer); const end = selectedMath(range.endContainer);
  if (start) range.setStartBefore(start);
  if (end) range.setEndAfter(end);
  const fragment = range.cloneContents();
  if (!fragment.querySelector('[data-math-plain]')) return;
  fragment.querySelectorAll('[data-math-plain]').forEach((element) => element.replaceWith(document.createTextNode(element.getAttribute('data-math-plain') ?? '')));
  fragment.querySelectorAll('button, summary, .copy-controls, [aria-hidden="true"]').forEach((element) => element.remove());
  event.preventDefault();
  event.clipboardData.setData('text/plain', readableText(fragment).trim());
}
