"use client";
/**
 * Exact text selections (req4): where a selected passage sits, recorded so it can be found again even when the same
 * words occur several times in a line ("the" three times), and checked later for "passage changed".
 *
 * A selection is stored against its block (the innermost paragraph, list item, heading, cell or code block): the
 * block's position among the page's blocks plus a hash of its full text, the start and end offsets in the block's
 * text, the exact text, about 32 characters either side, and which occurrence of the text in the block it is.
 */
import { hash } from "@/lib/drills";

export const SEL_BLOCK = "[data-read-block], p, li, pre, h1, h2, h3, h4, blockquote, td, th, figcaption, .katex-display";
const CTX = 32;

export interface SelectionRef {
  block: { i: number; h: number }; // index among the page's blocks, and a hash of the block's text
  start: number; // offsets in the block's textContent
  end: number;
  text: string;
  prefix: string; // up to 32 characters before
  suffix: string; // up to 32 characters after
  occurrence: number; // 0 = the first time `text` appears in the block
}

const blocksIn = (root: Element) => [...root.querySelectorAll(SEL_BLOCK)].filter((e) => !e.closest("[data-notes-layer], [data-select-menu]"));
const blockHash = (el: Element) => hash(el.textContent ?? "");

/** Offset of a DOM point within an element's textContent. */
function offsetIn(el: Element, node: Node, off: number) {
  const r = document.createRange();
  r.selectNodeContents(el);
  r.setEnd(node, off);
  return r.toString().length;
}

/** Record a live selection range. `root` is the content column (usually <main>). */
export function captureSelection(range: Range, root: Element): SelectionRef | null {
  const text = range.toString();
  if (!text.trim()) return null;
  const anc = range.commonAncestorContainer;
  const ancEl = anc.nodeType === 3 ? anc.parentElement : (anc as Element);
  const startEl = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : (range.startContainer as Element);
  // the innermost block holding the whole selection, else the block where it starts
  const block = ancEl?.closest(SEL_BLOCK) ?? startEl?.closest(SEL_BLOCK);
  if (!block || !root.contains(block)) return null;
  const list = blocksIn(root);
  const i = list.indexOf(block);
  const full = block.textContent ?? "";
  const start = offsetIn(block, range.startContainer, range.startOffset);
  const end = block.contains(range.endContainer) ? offsetIn(block, range.endContainer, range.endOffset) : full.length;
  const t = full.slice(start, end);
  let occurrence = 0;
  for (let k = full.indexOf(t); k >= 0 && k < start; k = full.indexOf(t, k + 1)) occurrence++;
  return { block: { i, h: blockHash(block) }, start, end, text: t, prefix: full.slice(Math.max(0, start - CTX), start), suffix: full.slice(end, end + CTX), occurrence };
}

/** A DOM range for offsets within an element's text. */
export function rangeAt(el: Element, start: number, end: number): Range | null {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const r = document.createRange();
  let pos = 0, started = false;
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const len = n.textContent?.length ?? 0;
    if (!started && start <= pos + len) { r.setStart(n, start - pos); started = true; }
    if (started && end <= pos + len) { r.setEnd(n, end - pos); return r; }
    pos += len;
  }
  return null;
}

/**
 * Find a recorded selection again. The same block (by position and text hash) is tried first, then any block with
 * that hash, then any block where the text appears with the same words around it. Null means the passage changed.
 */
export function resolveSelection(s: SelectionRef, root: Element): { el: Element; range: Range } | null {
  const list = blocksIn(root);
  const exact = list[s.block.i] && blockHash(list[s.block.i]) === s.block.h ? list[s.block.i] : list.find((e) => blockHash(e) === s.block.h);
  if (exact) { const range = rangeAt(exact, s.start, s.end); if (range) return { el: exact, range }; }
  // the block was edited: look for the text with its context, best match first
  let best: { el: Element; at: number; score: number } | null = null;
  for (const el of list) {
    const full = el.textContent ?? "";
    for (let k = full.indexOf(s.text); k >= 0; k = full.indexOf(s.text, k + 1)) {
      const before = full.slice(Math.max(0, k - CTX), k), after = full.slice(k + s.text.length, k + s.text.length + CTX);
      const score = (before === s.prefix ? 2 : before.endsWith(s.prefix.slice(-8)) ? 1 : 0) + (after === s.suffix ? 2 : after.startsWith(s.suffix.slice(0, 8)) ? 1 : 0);
      if (score >= 2 && (!best || score > best.score)) best = { el, at: k, score };
    }
  }
  if (!best) return null;
  const range = rangeAt(best.el, best.at, best.at + s.text.length);
  return range ? { el: best.el, range } : null;
}

/** Briefly flash a passage (when opened from the Notes tab); nothing stays highlighted. */
export function flashRange(range: Range) {
  const CSSH = (globalThis as unknown as { CSS?: { highlights?: Map<string, unknown> } }).CSS;
  const H = (globalThis as unknown as { Highlight?: new (r: Range) => unknown }).Highlight;
  range.startContainer.parentElement?.scrollIntoView({ block: "center", behavior: "smooth" });
  if (!CSSH?.highlights || !H) return;
  CSSH.highlights.set("note-flash", new H(range));
  setTimeout(() => CSSH.highlights!.delete("note-flash"), 2600);
}
