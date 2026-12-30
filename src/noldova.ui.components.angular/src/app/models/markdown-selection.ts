/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DomType } from "./dom-type.js";
import { MarkdownSelectionBlock } from "./markdown-selection-block.js";
import { MarkdownSelectionBlocks } from "./markdown-selection-blocks.js";
import { MarkdownSelectionLabel } from "./markdown-selection-label.js";
import { MarkdownSelectionResources } from "./markdown-selection.resources.js";

// Reads the Markdown of selected text from the elements that show it, so it holds what is on the page and nothing else: text the browser
// leaves out of a copy, such as an icon's name, is left out here too. Text that isn't Markdown, such as a command's output, stays plain: it
// takes no marks and no backslashes. A selection inside one block takes no mark of that block, so a word
// of a heading is a word; a selection inside bold text or a link keeps that mark.
export class MarkdownSelection {
  private readonly range: Range;
  private readonly hasBackslash: boolean;
  private isInLabel: boolean = false;

  private constructor(range: Range) {
    this.range = range;
    this.hasBackslash = range.toString().includes(MarkdownSelectionResources.escapeMark);
  }

  public static textOf(range: Range): string {
    return range.collapsed ? String.empty : new MarkdownSelection(range).read();
  }

  private read(): string {
    const shared = this.range.commonAncestorContainer;
    const element = DomType.is(shared, Element) ? shared : DomType.is(shared, Document) ? shared.documentElement : shared.parentElement;
    if (Object.isNull(element))
      return String.empty;
    const code = element.closest(MarkdownSelectionResources.preformattedSelector);
    if (!Object.isNull(code)) {
      const text = this.codeOf(code);
      if (!MarkdownSelection.isMarkdown(code))
        return text;
      return text.includes(MarkdownSelectionResources.lineBreak) ? MarkdownSelection.fence(code, text) : MarkdownSelection.inlineCode(text.trim());
    }
    const root = MarkdownSelection.isMarkdown(element) ? MarkdownSelection.rootOf(element) : element;
    const blocks = new MarkdownSelectionBlocks(MarkdownSelection.isMarkdown(root));
    if (MarkdownSelection.isMarkdown(root) && root.matches(MarkdownSelectionResources.listOrTableSelector))
      this.readBlock(root, blocks);
    else
      this.readNodes(root, blocks);
    return MarkdownSelectionBlock.join(blocks.end());
  }

  private static rootOf(element: Element): Element {
    let root = element;
    for (let parent = MarkdownSelection.aroundMark(root); DomType.is(parent, Element); parent = MarkdownSelection.aroundMark(root))
      root = parent;
    return (root.matches(MarkdownSelectionResources.tablePartSelector) ? root.closest(MarkdownSelectionResources.tableSelector) : null) ?? root;
  }

  private static aroundMark(element: Element): Element | null | undefined {
    return element.closest(MarkdownSelectionResources.inlineSelector)?.parentElement;
  }

  private readNodes(parent: Element, blocks: MarkdownSelectionBlocks): void {
    // A view splits a line's text wherever its Markdown had a backslash, and whether a sign needs one depends on the text after it.
    let text = String.empty;
    for (const node of parent.childNodes)
      if (this.range.intersectsNode(node))
        if (DomType.is(node, Text))
          text += this.selectedIn(node);
        else if (DomType.is(node, Element)) {
          this.readText(text, parent, blocks);
          text = String.empty;
          this.readElement(node, blocks);
        }
    this.readText(text, parent, blocks);
  }

  private readText(text: string, parent: Element, blocks: MarkdownSelectionBlocks): void {
    if (text.length === 0 || !MarkdownSelection.isSelectable(parent))
      return;
    const format = MarkdownSelection.isMarkdown(parent) ? (words: string): string => this.isInLabel ? MarkdownSelection.labelOf(words) : this.escape(words) : String;
    if (getComputedStyle(parent).whiteSpaceCollapse === MarkdownSelectionResources.collapsedSpace)
      blocks.addText(format(text.replace(MarkdownSelectionResources.spacePattern, MarkdownSelectionResources.space)));
    else
      blocks.addPreformatted(format(text));
  }

  private readElement(element: Element, blocks: MarkdownSelectionBlocks): void {
    const { display } = getComputedStyle(element);
    const isMarkdown = MarkdownSelection.isMarkdown(element);
    if (display === MarkdownSelectionResources.noDisplay || DomType.is(element, SVGElement) || element.matches(MarkdownSelectionResources.codeHeaderSelector))
      return;
    if (DomType.is(element, HTMLBRElement))
      blocks.addPreformatted(MarkdownSelectionResources.lineBreak);
    else if (DomType.is(element, HTMLImageElement))
      blocks.addText(isMarkdown ? MarkdownSelection.imageOf(element) : String.empty);
    else if (isMarkdown && element.matches(MarkdownSelectionResources.inlineSelector))
      this.readInline(element, blocks);
    else if (display === MarkdownSelectionResources.contentsDisplay || display.startsWith(MarkdownSelectionResources.inlineDisplay))
      this.readNodes(element, blocks);
    else if (isMarkdown)
      this.readBlock(element, blocks);
    else
      this.readPlainBlock(element, blocks);
  }

  private readInline(element: Element, blocks: MarkdownSelectionBlocks): void {
    if (element.matches(MarkdownSelectionResources.mathSelector))
      MarkdownSelection.readMath(element, blocks);
    else if (element.matches(MarkdownSelectionResources.codeSelector))
      blocks.addText(MarkdownSelection.inlineCode(this.plainOf(element)));
    else if (element.matches(MarkdownSelectionResources.emphasisSelector))
      blocks.addMarked(this.lineOf(element), MarkdownSelectionResources.emphasisMark);
    else if (element.matches(MarkdownSelectionResources.strongSelector))
      blocks.addMarked(this.lineOf(element), MarkdownSelectionResources.strongMark);
    else if (element.matches(MarkdownSelectionResources.strikethroughSelector))
      blocks.addMarked(this.lineOf(element), MarkdownSelectionResources.strikethroughMark);
    else
      this.readLink(element, blocks);
  }

  private readLink(link: Element, blocks: MarkdownSelectionBlocks): void {
    const address = link.getAttribute(MarkdownSelectionResources.addressAttribute);
    if (Object.isNull(address) || String.isNullOrWhitespace(address)) {
      blocks.addText(this.lineOf(link));
      return;
    }
    this.isInLabel = true;
    const text = MarkdownSelectionLabel.close(this.lineOf(link));
    this.isInLabel = false;
    const formatted = MarkdownSelection.link(text, address);
    // A mark's own signs, such as the tildes of struck text, would join a bare address.
    const isInMark = DomType.is(link.parentElement?.closest(MarkdownSelectionResources.inlineSelector), Element);
    if (!isInMark && this.plainOf(link) === address && MarkdownSelectionResources.bareAddressPattern.test(address))
      blocks.addAddress(address, formatted);
    else
      blocks.addText(formatted);
  }

  private readBlock(element: Element, blocks: MarkdownSelectionBlocks): void {
    if (element.matches(MarkdownSelectionResources.preformattedSelector)) {
      const code = this.codeOf(element);
      this.addApart(code.length === 0 ? code : MarkdownSelection.fence(element, code), blocks);
    }
    else if (element.matches(MarkdownSelectionResources.listSelector))
      this.readList(element, blocks);
    else if (element.matches(MarkdownSelectionResources.tableSelector))
      this.addApart(this.tableOf(element), blocks);
    else if (element.matches(MarkdownSelectionResources.ruleSelector))
      this.addApart(MarkdownSelectionResources.rule, blocks);
    else if (element.matches(MarkdownSelectionResources.headingSelector)) {
      const text = this.lineOf(element).trim().replaceAll(MarkdownSelectionResources.lineBreak, MarkdownSelectionResources.space)
        .replace(MarkdownSelectionResources.headingEndPattern, MarkdownSelectionResources.escapedLineStart);
      const mark = MarkdownSelectionResources.headingMark.repeat(MarkdownSelection.levelOf(element));
      this.addApart(text.length === 0 ? text : mark + MarkdownSelectionResources.space + text, blocks);
    }
    else if (element.matches(MarkdownSelectionResources.quoteSelector))
      this.addApart(this.blocksOf(element).split(MarkdownSelectionResources.lineBreak)
        .map(t => t.length === 0 ? MarkdownSelectionResources.quoteMark : MarkdownSelectionResources.quoteMark + MarkdownSelectionResources.space + t)
        .join(MarkdownSelectionResources.lineBreak), blocks);
    else if (DomType.is(element, HTMLParagraphElement))
      this.addApart(this.blocksOf(element), blocks);
    else
      this.readInside(element, blocks);
  }

  private readPlainBlock(element: Element, blocks: MarkdownSelectionBlocks): void {
    if (element.matches(MarkdownSelectionResources.preformattedSelector))
      this.addApart(this.codeOf(element), blocks);
    else if (DomType.is(element, HTMLParagraphElement))
      this.addApart(this.blocksOf(element), blocks);
    else
      this.readInside(element, blocks);
  }

  private readInside(element: Element, blocks: MarkdownSelectionBlocks): void {
    const inside = new MarkdownSelectionBlocks(MarkdownSelection.isMarkdown(element));
    this.readNodes(element, inside);
    blocks.addBlocks(inside.end());
  }

  private addApart(text: string, blocks: MarkdownSelectionBlocks): void {
    blocks.addBlocks(text.length === 0 || text === MarkdownSelectionResources.quoteMark ? [] : [new MarkdownSelectionBlock(text, true)]);
  }

  private readList(list: Element, blocks: MarkdownSelectionBlocks): void {
    const start = DomType.is(list, HTMLOListElement) ? list.start : null;
    const items: string[] = [];
    let isLoose = false;
    let first = start;
    for (const [index, item] of MarkdownSelection.partsOf(list, MarkdownSelectionResources.itemSelector, MarkdownSelectionResources.listSelector).entries()) {
      const text = this.range.intersectsNode(item) ? this.blocksOf(item) : String.empty;
      if (text.length === 0)
        continue;
      if (items.length === 0 && !Object.isNull(start))
        first = start + index;
      const marker = Object.isNull(start) ? MarkdownSelection.markerOf(item) : MarkdownSelectionResources.formatNumberMarker(start + index);
      const indent = MarkdownSelectionResources.space.repeat(Object.isNull(start) ? MarkdownSelectionResources.bulletMarker.length : marker.length);
      isLoose ||= !Object.isNull(item.querySelector(MarkdownSelectionResources.paragraphSelector));
      items.push(marker + text.split(MarkdownSelectionResources.lineBreak).map((t, line) => line === 0 || t.length === 0 ? t : indent + t).join(MarkdownSelectionResources.lineBreak));
    }
    // A list inside an item follows the item's text at once, except one that starts at another number than 1, which Markdown reads as text there.
    const isNested = !Object.isNull(list.parentElement?.closest(MarkdownSelectionResources.itemSelector) ?? null) && (Object.isNull(first) || first === 1);
    if (items.length > 0)
      blocks.addBlocks([new MarkdownSelectionBlock(items.join(isLoose ? MarkdownSelectionResources.paragraphBreak : MarkdownSelectionResources.lineBreak), !isNested, true)]);
  }

  private tableOf(table: Element): string {
    const rows = MarkdownSelection.partsOf(table, MarkdownSelectionResources.rowSelector, MarkdownSelectionResources.tableSelector);
    const columns = MarkdownSelection.cellsOf(rows[0]);
    const selected = rows.filter(t => this.range.intersectsNode(t));
    const lines = selected.map(t => MarkdownSelection.cellsOf(t).map(u => this.range.intersectsNode(u) ? this.cellOf(u) : String.empty));
    if (lines.every(t => t.every(u => u.length === 0)))
      return String.empty;
    // A table's Markdown always starts with a header, so rows selected without theirs get an empty one.
    const hasHeader = DomType.is(selected[0]?.querySelector(MarkdownSelectionResources.headerCellSelector), Element);
    const header = hasHeader ? lines.slice(0, 1) : [columns.map(() => String.empty)];
    const alignments = columns.map(t => MarkdownSelectionResources.formatAlignment(t.style.textAlign));
    return [...header, alignments, ...hasHeader ? lines.slice(1) : lines].map(t => MarkdownSelectionResources.formatRow(t)).join(MarkdownSelectionResources.lineBreak);
  }

  private cellOf(cell: Element): string {
    return this.lineOf(cell).trim().replace(MarkdownSelectionResources.spacePattern, MarkdownSelectionResources.space)
      .replace(MarkdownSelectionResources.pipePattern, MarkdownSelectionResources.escapedPipe);
  }

  private lineOf(element: Element): string {
    const blocks = new MarkdownSelectionBlocks(MarkdownSelection.isMarkdown(element));
    this.readNodes(element, blocks);
    return blocks.endInline();
  }

  private blocksOf(element: Element): string {
    const blocks = new MarkdownSelectionBlocks(MarkdownSelection.isMarkdown(element));
    this.readNodes(element, blocks);
    return MarkdownSelectionBlock.join(blocks.end());
  }

  private static readMath(element: Element, blocks: MarkdownSelectionBlocks): void {
    const source = element.querySelector(MarkdownSelectionResources.mathSourceSelector)?.textContent;
    const isDisplay = element.classList.contains(MarkdownSelectionResources.displayMathClass);
    if (isDisplay && Object.isNull(element.closest(MarkdownSelectionResources.lineSelector))) {
      const isApart = Object.isNull(element.closest(MarkdownSelectionResources.itemSelector));
      const text = Object.isNullOrUndefined(source) ? element.textContent : MarkdownSelectionResources.formatDisplayMath(source);
      blocks.addBlocks([new MarkdownSelectionBlock(text, isApart)]);
    }
    else if (Object.isNullOrUndefined(source))
      blocks.addText(element.textContent.replaceAll(MarkdownSelectionResources.lineBreak, MarkdownSelectionResources.space));
    else {
      const line = MarkdownSelectionResources.toOneLine(source);
      if (isDisplay)
        blocks.addText(MarkdownSelectionResources.formatDisplayMath(line));
      else if (MarkdownSelectionResources.bracketedMathPattern.test(line.trim()))
        blocks.addText(MarkdownSelectionResources.formatBracketedMath(line));
      else
        blocks.addDollarMath(MarkdownSelectionResources.formatMath(line), MarkdownSelectionResources.formatBracketedMath(line));
    }
  }

  private codeOf(element: Element): string {
    return this.plainOf(element).replace(MarkdownSelectionResources.codeEdgePattern, String.empty);
  }

  private plainOf(element: Element): string {
    let text = String.empty;
    for (const node of element.childNodes)
      if (this.range.intersectsNode(node))
        if (DomType.is(node, Text))
          text += MarkdownSelection.isSelectable(element) ? this.selectedIn(node) : String.empty;
        else if (DomType.is(node, Element))
          text += this.plainOf(node);
    return text;
  }

  private selectedIn(node: Text): string {
    const { startContainer, startOffset, endContainer, endOffset } = this.range;
    return node.data.slice(node === startContainer ? startOffset : 0, node === endContainer ? endOffset : node.length);
  }

  private static isMarkdown(element: Element): boolean {
    return element.closest(MarkdownSelectionResources.markdownSelector)?.matches(MarkdownSelectionResources.outputSelector) === false;
  }

  private static isSelectable(element: Element): boolean {
    const style = getComputedStyle(element);
    return style.userSelect !== MarkdownSelectionResources.notSelectable && style.visibility === MarkdownSelectionResources.visible;
  }

  // A backslash before an opening bracket starts math up to a later backslash before a closing one, so a selection that holds a backslash
  // gets the opening bracket's entity instead.
  private escape(text: string): string {
    return text.replace(MarkdownSelectionResources.signPattern, t => this.hasBackslash && t === MarkdownSelectionResources.linkStart
      ? MarkdownSelectionResources.bracketEntity : MarkdownSelectionResources.escapeMark + t);
  }

  private static labelOf(text: string): string {
    return MarkdownSelectionLabel.mark(text.replace(MarkdownSelectionResources.signPattern, t => t === MarkdownSelectionResources.linkStart ? t : MarkdownSelectionResources.escapeMark + t));
  }

  private static link(text: string, address: string): string {
    return text.replace(MarkdownSelectionResources.edgePattern, (_, before: string, words: string, after: string) =>
      before + (words.length === 0 ? words : MarkdownSelectionResources.formatLink(words, address)) + after);
  }

  private static imageOf(image: HTMLImageElement): string {
    const address = image.getAttribute(MarkdownSelectionResources.sourceAttribute) ?? String.empty;
    return MarkdownSelectionResources.webAddressPattern.test(address)
      ? MarkdownSelectionResources.formatImage(MarkdownSelectionLabel.close(MarkdownSelection.labelOf(image.alt)), address) : String.empty;
  }

  private static inlineCode(code: string): string {
    if (code.length === 0)
      return code;
    const fence = MarkdownSelectionResources.backtick.repeat(MarkdownSelection.longestTicks(code) + 1);
    const isPadded = code.startsWith(MarkdownSelectionResources.backtick) || code.endsWith(MarkdownSelectionResources.backtick);
    const padding = isPadded ? MarkdownSelectionResources.space : String.empty;
    return fence + padding + code + padding + fence;
  }

  private static fence(element: Element, code: string): string {
    const fence = MarkdownSelectionResources.backtick.repeat(Math.max(MarkdownSelectionResources.codeFenceLength, MarkdownSelection.longestTicks(code) + 1));
    const language = element.parentElement?.querySelector(MarkdownSelectionResources.codeLanguageSelector)?.textContent.trim() ?? String.empty;
    return [fence + (MarkdownSelectionResources.languagePattern.test(language) ? language : String.empty), code, fence].join(MarkdownSelectionResources.lineBreak);
  }

  private static longestTicks(code: string): number {
    return Math.max(0, ...Array.from(code.matchAll(MarkdownSelectionResources.backtickPattern), t => t[0].length));
  }

  private static levelOf(heading: Element): number {
    const level = Number(heading.getAttribute(MarkdownSelectionResources.levelAttribute) ?? heading.localName.slice(1));
    return Number.isInteger(level) ? Math.min(Math.max(level, 1), MarkdownSelectionResources.highestHeading) : 2;
  }

  private static markerOf(item: Element): string {
    if (!item.classList.contains(MarkdownSelectionResources.taskClass))
      return MarkdownSelectionResources.bulletMarker;
    return Object.isNull(item.querySelector(MarkdownSelectionResources.doneTaskSelector)) ? MarkdownSelectionResources.openTaskMarker : MarkdownSelectionResources.doneTaskMarker;
  }

  private static cellsOf(row: Element | undefined): readonly HTMLElement[] {
    return Object.isUndefined(row) ? [] : MarkdownSelection.partsOf(row, MarkdownSelectionResources.cellSelector, MarkdownSelectionResources.rowSelector);
  }

  private static partsOf(owner: Element, selector: string, ownerSelector: string): readonly HTMLElement[] {
    return [...owner.querySelectorAll<HTMLElement>(selector)].filter(t => t.parentElement?.closest(ownerSelector) === owner);
  }
}
