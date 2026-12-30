/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type Signal, type WritableSignal, computed, signal } from "@angular/core";

import "@noldova/context.core";

import type { ITimeSource } from "../interfaces/i-time-source.js";
import type { IVirtualCopiedRows } from "../interfaces/i-virtual-copied-rows.js";
import { DomType } from "../models/dom-type.js";
import { MarkdownSelection } from "../models/markdown-selection.js";
import { VirtualRowCopy } from "../models/virtual-row-copy.js";
import { VirtualRowSpan } from "../models/virtual-row-span.js";
import { VirtualRowTexts } from "../models/virtual-row-texts.js";
import { VirtualSelectionEdges } from "../models/virtual-selection-edges.js";
import { Resources } from "../../resources.js";
import { VirtualListSelectionResources } from "./virtual-list-selection.resources.js";

// Keeps text selected across a virtual list's rows: the rows it starts and ends in stay drawn wherever the list is scrolled, and a copy gets the rows
// between them, drawn or not, from their items. Rows the list hasn't loaded are read once the selection rests, for their texts only.
export class VirtualListSelection<T> {
  // The list that filled the clipboard for a copy.
  private static readonly answered: WeakMap<ClipboardEvent, object> = new WeakMap<ClipboardEvent, object>();
  private readonly rows: IVirtualCopiedRows<T>;
  private readonly timeSource: ITimeSource;
  private readonly held: WritableSignal<VirtualRowSpan | null> = signal(null);
  private readonly shown: WritableSignal<string | null> = signal(null);
  // The texts of the rows read for a copy, and the rows that changed while a read ran, whose answer may be older than they are.
  private texts: ReadonlyMap<number, VirtualRowCopy> = new Map<number, VirtualRowCopy>();
  private readonly changed: Set<number> = new Set<number>();
  // How the rows moved since the slots were drawn, which still tell their old places.
  private moves: readonly ((row: VirtualRowSpan) => VirtualRowSpan | null)[] = [];
  private range: StaticRange | null = null;
  private reading: AbortController | null = null;
  private endRest: (() => void) | null = null;

  public readonly ends: Signal<readonly number[]> = computed(() => {
    const span = this.held();
    return [...new Set<number | null>([span?.first ?? null, span?.last ?? null])].filter((t): t is number => !Object.isNull(t));
  }, { equal: (a, b) => a.length === b.length && a.every((t, at) => t === b[at]) });
  public readonly notice: Signal<string | null> = this.shown.asReadonly();

  public constructor(rows: IVirtualCopiedRows<T>, timeSource: ITimeSource) {
    this.rows = rows;
    this.timeSource = timeSource;
  }

  // Follows the page's selection, or lets go of the rows when there is none. A copy selects each end alone for a moment, which changes nothing.
  public follow(selection: Selection | null): void {
    const range = Object.isNull(selection) || selection.isCollapsed ? null : selection.getRangeAt(0);
    if (VirtualListSelection.isSame(this.range, range))
      return;
    this.end();
    const edges = Object.isNull(range) ? null : this.edgesOf(range);
    if (Object.isNull(range) || Object.isNull(edges) || this.isBeside(range, edges))
      return;
    this.range = new StaticRange(range);
    this.held.set(edges.span);
    this.rest();
  }

  public end(): void {
    this.stop();
    this.texts = new Map<number, VirtualRowCopy>();
    this.range = null;
    this.held.set(null);
    this.shown.set(null);
  }

  // The slots show the rows' places again.
  public rendered(): void {
    this.moves = [];
  }

  public inserted(at: number, count: number): void {
    this.move(at, t => t.afterInsert(at, count));
  }

  public removed(at: number, count: number): void {
    this.move(at, t => t.afterRemove(at, count));
  }

  // Forgets the texts of the changed rows only, so that a read of many rows gets on while one of them keeps changing.
  public updated(at: number, count: number): void {
    const span = this.held();
    if (Object.isNull(span))
      return;
    const end = Math.min(at + count, span.endIn(this.rows.source().length()));
    const texts = new Map<number, VirtualRowCopy>(this.texts);
    if (Object.isNull(this.reading))
      this.changed.clear();
    for (let index = Math.max(at, span.start); index < end; index++) {
      texts.delete(index);
      this.changed.add(index);
    }
    this.texts = texts;
    if (Object.isNull(this.reading) && [...this.changed].some(t => Object.isNull(this.textAt(t))))
      this.rest();
  }

  // Answers a copy whose rows the page doesn't all show; the page answers any other itself. One that can't be whole copies nothing and says why, also when
  // another list answered it, which knows only its own rows.
  public copy(event: ClipboardEvent, selection: Selection | null): void {
    const other = VirtualListSelection.answered.get(event);
    if (event.defaultPrevented && (Object.isUndefined(other) || other === this))
      return;
    if (Object.isNull(event.clipboardData) || Object.isNull(selection) || selection.isCollapsed)
      return;
    this.follow(selection);
    const range = selection.getRangeAt(0);
    const edges = Object.isNull(this.range) ? null : this.edgesOf(range);
    if (Object.isNull(edges))
      return;
    const { span } = edges;
    if (!Object.isNull(span) && this.isAllDrawn(span))
      return;
    event.preventDefault();
    const messages = this.rows.messages();
    if (Object.isNull(span) || Object.isNull(this.rows.copied()) || !Object.isUndefined(other)) {
      event.clipboardData.clearData();
      this.say(messages.failed);
      return;
    }
    const { copies, missing } = this.collect(span);
    if (missing.length > 0) {
      this.say(VirtualListSelection.isTooMany(missing) ? messages.tooMany : messages.loading);
      this.read();
      return;
    }
    this.shown.set(null);
    VirtualListSelection.answered.set(event, this);
    const parts = [...this.partsOf(selection, range, edges)];
    parts.splice(1, 0, ...copies);
    event.clipboardData.setData(VirtualListSelectionResources.plainTextType,
      parts.map(t => t.text).filter(t => t.length > 0).join(VirtualListSelectionResources.rowBreak));
    event.clipboardData.setData(VirtualListSelectionResources.markdownType,
      parts.map(t => t.markdown).filter(t => t.length > 0).join(VirtualListSelectionResources.markdownRowBreak));
  }

  private say(message: string): void {
    this.shown.set(message);
    this.rows.announce(message);
  }

  private stop(): void {
    this.endRest?.();
    this.endRest = null;
    this.reading?.abort();
    this.reading = null;
  }

  // Keeps the texts read so far at their rows' new places, and reads the rest from there.
  private move(at: number, moved: (row: VirtualRowSpan) => VirtualRowSpan | null): void {
    this.moves = [...this.moves, moved];
    const span = this.held();
    if (Object.isNull(span) || span.endsBefore(at))
      return;
    this.stop();
    this.held.set(moved(span));
    const texts = new Map<number, VirtualRowCopy>();
    for (const [index, text] of this.texts) {
      const place = moved(new VirtualRowSpan(index, index))?.first;
      if (!Object.isNullOrUndefined(place))
        texts.set(place, text);
    }
    this.texts = texts;
    this.rest();
  }

  // Waits once for the changes of a while, so that rows that keep changing never put a read off.
  private rest(): void {
    this.endRest ??= this.timeSource.after(() => this.read(), VirtualListSelectionResources.restMilliseconds);
  }

  private read(): void {
    this.endRest?.();
    this.endRest = null;
    const span = this.held();
    if (!Object.isNull(this.reading) || Object.isNull(span) || Object.isNull(this.rows.copied()))
      return;
    const missing = this.isAllDrawn(span) ? [] : this.collect(span).missing;
    if (missing.length === 0 || VirtualListSelection.isTooMany(missing)) {
      this.answer(missing.length === 0 ? null : this.rows.messages().tooMany);
      return;
    }
    const reading = new AbortController();
    this.reading = reading;
    void this.readAsync(missing, span, reading.signal).then(t => this.finish(reading, t), (error: unknown) => {
      if (reading.signal.aborted)
        return;
      this.finish(reading, false);
      this.rows.report(error);
    });
  }

  private finish(reading: AbortController, isWhole: boolean): void {
    if (this.reading !== reading)
      return;
    this.reading = null;
    this.answer(isWhole ? null : this.rows.messages().failed);
  }

  // Tells a person whose copy waits for the rows how it went.
  private answer(message: string | null): void {
    if (this.shown() !== this.rows.messages().loading)
      return;
    if (Object.isNull(message))
      this.shown.set(null);
    else
      this.say(message);
  }

  // Reads the rows, and then those again that changed meanwhile, until each was read after its last change.
  private async readAsync(missing: readonly number[], span: VirtualRowSpan, signal: AbortSignal): Promise<boolean> {
    let left = missing;
    while (left.length > 0) {
      this.changed.clear();
      await this.readPagesAsync(left, span, signal);
      if (signal.aborted || left.some(t => !this.changed.has(t) && Object.isNull(this.textAt(t))))
        return false;
      left = [...this.changed].filter(t => Object.isNull(this.textAt(t)));
    }
    return true;
  }

  // Keeps the text of every selected row a page brings, also of one that wasn't missing: it may have changed since the read began.
  private async readPagesAsync(missing: readonly number[], span: VirtualRowSpan, signal: AbortSignal): Promise<void> {
    const source = this.rows.source();
    for (const page of new Set<number>(missing.map(t => Math.floor(t / VirtualListSelectionResources.pageSize)))) {
      const start = page * VirtualListSelectionResources.pageSize;
      const end = Math.min(start + VirtualListSelectionResources.pageSize, source.length());
      for (let index = start; index < end; index++)
        this.changed.delete(index);
      const items = await source.readAsync(start, end, signal);
      if (signal.aborted)
        return;
      const texts = new Map<number, VirtualRowCopy>(this.texts);
      for (let index = Math.max(start, span.start); index < Math.min(end, span.endIn(source.length())); index++) {
        const item = items[index - start];
        const text = Object.isUndefined(item) || this.changed.has(index) ? null : this.textOf(item);
        if (!Object.isNull(text))
          texts.set(index, text);
      }
      this.texts = texts;
    }
  }

  // The rows that are selected whole. It stops at more missing rows than are ever read.
  private collect(span: VirtualRowSpan): VirtualRowTexts {
    const copies: VirtualRowCopy[] = [];
    const missing: number[] = [];
    const end = span.endIn(this.rows.source().length());
    for (let index = span.start; index < end && !VirtualListSelection.isTooMany(missing); index++) {
      const text = this.textAt(index);
      if (Object.isNull(text))
        missing.push(index);
      else
        copies.push(text);
    }
    return new VirtualRowTexts(copies, missing);
  }

  // A row's text from its newest item: the one its source holds, then the list's, and then the one read for the copy.
  private textAt(index: number): VirtualRowCopy | null {
    const item = this.rows.source().knownAt(index) ?? this.rows.itemAt(index);
    const text = Object.isUndefined(item) ? null : this.textOf(item);
    return text ?? this.texts.get(index) ?? null;
  }

  private textOf(item: T): VirtualRowCopy | null {
    return this.rows.isHidden(item) ? new VirtualRowCopy(String.empty) : this.rows.copied()?.(item) ?? null;
  }

  // The browser tells what it would copy of each end only for the page's selection, so each end is selected alone, and then the whole again. On a side
  // where the selection goes on outside the list, the end is the page's text there.
  private partsOf(selection: Selection, range: Range, edges: VirtualSelectionEdges): readonly VirtualRowCopy[] {
    const whole = range.cloneRange();
    const isBackward = selection.anchorNode !== range.startContainer || selection.anchorOffset !== range.startOffset;
    const head = range.cloneRange();
    if (Object.isNull(edges.first))
      head.setEndBefore(this.rows.host());
    else
      head.setEnd(edges.first, edges.first.childNodes.length);
    const tail = range.cloneRange();
    if (Object.isNull(edges.last))
      tail.setStartAfter(this.rows.host());
    else
      tail.setStart(edges.last, 0);
    const parts = [head, tail].map(t => {
      selection.setBaseAndExtent(t.startContainer, t.startOffset, t.endContainer, t.endOffset);
      return new VirtualRowCopy(selection.toString().replace(VirtualListSelectionResources.edgeBreaksPattern, String.empty), MarkdownSelection.textOf(t));
    });
    if (isBackward)
      selection.setBaseAndExtent(whole.endContainer, whole.endOffset, whole.startContainer, whole.startOffset);
    else
      selection.setBaseAndExtent(whole.startContainer, whole.startOffset, whole.endContainer, whole.endOffset);
    return parts;
  }

  private isAllDrawn(span: VirtualRowSpan): boolean {
    const end = span.endIn(this.rows.source().length());
    for (let index = span.start; index < end; index++)
      if (!this.rows.isDrawn(index))
        return false;
    return true;
  }

  // Where the selection starts and ends in the list, or null when it holds none of its rows.
  private edgesOf(range: Range): VirtualSelectionEdges | null {
    const list = this.rows.list();
    if (Object.isNull(list) || !range.intersectsNode(list))
      return null;
    const slots = this.rows.slots();
    const selected = slots.filter(t => range.intersectsNode(t));
    const top = selected.at(0);
    const bottom = selected.at(-1);
    if (Object.isUndefined(top) || Object.isUndefined(bottom))
      return null;
    const first = list.contains(range.startContainer) ? top : null;
    const last = list.contains(range.endContainer) ? bottom : null;
    const start = Object.isNull(first) ? null : this.placeOf(first);
    const end = Object.isNull(last) ? null : this.placeOf(last);
    const count = this.rows.source().length();
    const isStartSure = Object.isNull(first)
      || !Object.isNull(start) && (first.contains(range.startContainer) || this.isNext(slots[slots.indexOf(top) - 1], start - 1, -1, -1));
    const isEndSure = Object.isNull(last)
      || !Object.isNull(end) && (last.contains(range.endContainer) || this.isNext(slots[slots.indexOf(bottom) + 1], end + 1, 1, count));
    return new VirtualSelectionEdges(first, last, isStartSure && isEndSure ? new VirtualRowSpan(start, end) : null);
  }

  // Whether the selection only touches the list from outside: it ends before anything of the first drawn row, as a triple-click on the line above the list
  // leaves it, or starts after everything of the last one.
  private isBeside(range: Range, edges: VirtualSelectionEdges): boolean {
    const slots = this.rows.slots();
    const part = range.cloneRange();
    if (Object.isNull(edges.first) && !Object.isNull(edges.last) && edges.last === slots.at(0))
      part.setStart(edges.last, 0);
    else if (Object.isNull(edges.last) && !Object.isNull(edges.first) && edges.first === slots.at(-1))
      part.setEnd(edges.first, edges.first.childNodes.length);
    else
      return false;
    return VirtualListSelection.isBlank(part);
  }

  // Whether a part of a row holds no picture and no text a person can select.
  private static isBlank(part: Range): boolean {
    const nodes = document.createTreeWalker(part.commonAncestorContainer);
    for (let node: Node | null = nodes.currentNode; !Object.isNull(node); node = nodes.nextNode()) {
      if (!part.intersectsNode(node))
        continue;
      if (DomType.is(node, HTMLImageElement))
        return false;
      if (!DomType.is(node, Text) || Object.isNull(node.parentElement))
        continue;
      const text = node.data.slice(node === part.startContainer ? part.startOffset : 0, node === part.endContainer ? part.endOffset : node.length);
      if (text.trim().length > 0 && getComputedStyle(node.parentElement).userSelect !== VirtualListSelectionResources.unselectable)
        return false;
    }
    return true;
  }

  // Whether the place beside the selection is the list's edge or the drawn slot beside it, past the hidden rows of the range, which have no slot. An end
  // in no row, as when its row was removed, is only sure then: rows outside the range could be selected there too.
  private isNext(slot: HTMLElement | undefined, place: number, step: number, edge: number): boolean {
    let next = place;
    while (this.rows.isLeftOut(next))
      next += step;
    return next === edge || !Object.isUndefined(slot) && this.placeOf(slot) === next;
  }

  // The place of the row a slot shows, or null when the row was removed since.
  private placeOf(slot: HTMLElement): number | null {
    const drawn = Number(slot.getAttribute(Resources.virtualListRowAttribute));
    return this.moves.reduce<VirtualRowSpan | null>((row, moved) => Object.isNull(row) ? null : moved(row), new VirtualRowSpan(drawn, drawn))?.first ?? null;
  }

  private static isTooMany(missing: readonly number[]): boolean {
    return missing.length > VirtualListSelectionResources.mostUnread;
  }

  private static isSame(known: StaticRange | null, range: Range | null): boolean {
    if (Object.isNull(known) || Object.isNull(range))
      return Object.isNull(known) && Object.isNull(range);
    return known.startContainer === range.startContainer && known.startOffset === range.startOffset
      && known.endContainer === range.endContainer && known.endOffset === range.endOffset;
  }
}
