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
import { MarkdownSelection } from "../models/markdown-selection.js";
import { VirtualRowCopy } from "../models/virtual-row-copy.js";
import { VirtualRowSpan } from "../models/virtual-row-span.js";
import { Resources } from "../../resources.js";
import { VirtualListSelectionResources } from "./virtual-list-selection.resources.js";

// Keeps text selected across a virtual list's rows: the rows it starts and ends in stay drawn wherever the list is scrolled, and a copy gets the rows
// between them, drawn or not, from their items. Rows the list hasn't loaded are read once the selection rests, for their texts only.
export class VirtualListSelection<T> {
  private readonly rows: IVirtualCopiedRows<T>;
  private readonly timeSource: ITimeSource;
  private readonly held: WritableSignal<VirtualRowSpan | null> = signal(null);
  private readonly shown: WritableSignal<string | null> = signal(null);
  private readonly texts: Map<number, VirtualRowCopy> = new Map<number, VirtualRowCopy>();
  private range: StaticRange | null = null;
  private reading: AbortController | null = null;
  private endRest: (() => void) | null = null;
  private isFailed: boolean = false;

  public readonly ends: Signal<readonly number[]> = computed(() => {
    const span = this.held();
    if (Object.isNull(span))
      return [];
    return span.first === span.last ? [span.first] : [span.first, span.last];
  });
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
    if (Object.isNull(range))
      return;
    const first = this.indexOf(range.startContainer);
    const last = this.indexOf(range.endContainer);
    const start = first ?? last;
    if (Object.isNull(start))
      return;
    this.range = new StaticRange(range);
    this.held.set(new VirtualRowSpan(start, last ?? start));
    if (!Object.isNull(first) && !Object.isNull(last))
      this.rest();
  }

  public end(): void {
    this.stop();
    this.range = null;
    this.held.set(null);
    this.shown.set(null);
  }

  public inserted(at: number, count: number): void {
    const span = this.held();
    if (Object.isNull(span) || at > span.last)
      return;
    this.held.set(span.afterInsert(at, count));
    this.restart();
  }

  public removed(at: number, count: number): void {
    const span = this.held();
    if (Object.isNull(span) || at > span.last)
      return;
    this.held.set(span.afterRemove(at, count));
    this.restart();
  }

  public updated(at: number, count: number): void {
    const span = this.held();
    if (!Object.isNull(span) && at < span.last && at + count > span.first)
      this.restart();
  }

  // Answers a copy whose rows the page doesn't all show; the page answers any other itself. One that can't be whole copies nothing and says why.
  public copy(event: ClipboardEvent, selection: Selection | null): void {
    if (event.defaultPrevented || Object.isNull(event.clipboardData) || Object.isNull(selection) || selection.isCollapsed)
      return;
    this.follow(selection);
    const span = this.held();
    const range = selection.getRangeAt(0);
    const first = this.rows.slotOf(range.startContainer);
    const last = this.rows.slotOf(range.endContainer);
    if (Object.isNull(span) || Object.isNull(first) || Object.isNull(last) || this.isAllDrawn(span))
      return;
    event.preventDefault();
    const missing = this.collect(span);
    if (Object.isNull(missing) || missing.length > 0) {
      this.refuse(missing);
      return;
    }
    this.shown.set(null);
    const between = [...this.texts].sort(([a], [b]) => a - b).map(([, t]) => t);
    const parts = [...this.partsOf(selection, range, first, last)];
    parts.splice(1, 0, ...between);
    event.clipboardData.setData(VirtualListSelectionResources.plainTextType,
      parts.map(t => t.text).filter(t => t.length > 0).join(VirtualListSelectionResources.rowBreak));
    event.clipboardData.setData(VirtualListSelectionResources.markdownType,
      parts.map(t => t.markdown).filter(t => t.length > 0).join(VirtualListSelectionResources.markdownRowBreak));
  }

  private refuse(missing: readonly number[] | null): void {
    const messages = this.rows.messages();
    const isTooMany = !Object.isNull(missing) && missing.length > VirtualListSelectionResources.mostUnread;
    const message = isTooMany ? messages.tooMany : Object.isNull(missing) || this.isFailed ? messages.failed : messages.loading;
    this.shown.set(message);
    this.rows.announce(message);
    this.read();
  }

  private stop(): void {
    this.endRest?.();
    this.endRest = null;
    this.reading?.abort();
    this.reading = null;
    this.isFailed = false;
    this.texts.clear();
  }

  private restart(): void {
    this.stop();
    this.rest();
  }

  private rest(): void {
    this.endRest = this.timeSource.after(() => this.read(), VirtualListSelectionResources.restMilliseconds);
  }

  private read(): void {
    const span = this.held();
    if (!Object.isNull(this.reading) || Object.isNull(span) || this.isAllDrawn(span))
      return;
    const missing = this.collect(span);
    if (Object.isNull(missing) || missing.length === 0 || missing.length > VirtualListSelectionResources.mostUnread)
      return;
    this.isFailed = false;
    const reading = new AbortController();
    this.reading = reading;
    void this.readAsync(missing, reading.signal).then(t => this.finish(reading, t), (error: unknown) => {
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
    this.isFailed = !isWhole;
    if (this.shown() === this.rows.messages().loading)
      this.shown.set(isWhole ? null : this.rows.messages().failed);
  }

  private async readAsync(missing: readonly number[], signal: AbortSignal): Promise<boolean> {
    const wanted = new Set<number>(missing);
    const source = this.rows.source();
    for (const page of new Set<number>(missing.map(t => Math.floor(t / VirtualListSelectionResources.pageSize)))) {
      const start = page * VirtualListSelectionResources.pageSize;
      const items = await source.readAsync(start, Math.min(start + VirtualListSelectionResources.pageSize, source.length()), signal);
      if (signal.aborted)
        return false;
      for (const [offset, item] of items.entries())
        if (wanted.has(start + offset) && !this.take(start + offset, item))
          return false;
    }
    return missing.every(t => this.texts.has(t));
  }

  // Takes the texts of the rows between the ends that have none yet, and gives the rows whose items the list doesn't hold whole, or null when the list's
  // owner gives no texts.
  private collect(span: VirtualRowSpan): readonly number[] | null {
    if (Object.isNull(this.rows.copied()))
      return null;
    return VirtualListSelection.between(span).filter(t => {
      if (this.texts.has(t))
        return false;
      const item = this.rows.itemAt(t) ?? this.rows.source().knownAt(t);
      return Object.isUndefined(item) || !this.take(t, item);
    });
  }

  private take(index: number, item: T): boolean {
    const text = this.rows.isHidden(item) ? new VirtualRowCopy(String.empty) : this.rows.copied()?.(item);
    if (Object.isNullOrUndefined(text))
      return false;
    this.texts.set(index, text);
    return true;
  }

  // The browser tells what it would copy of each end only for the page's selection, so each end is selected alone, and then the whole again.
  private partsOf(selection: Selection, range: Range, first: HTMLElement, last: HTMLElement): readonly VirtualRowCopy[] {
    const whole = range.cloneRange();
    const isBackward = selection.anchorNode !== range.startContainer || selection.anchorOffset !== range.startOffset;
    const head = range.cloneRange();
    head.setEnd(first, first.childNodes.length);
    const tail = range.cloneRange();
    tail.setStart(last, 0);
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
    return VirtualListSelection.between(span).every(t => this.rows.isDrawn(t));
  }

  private indexOf(node: Node): number | null {
    const slot = this.rows.slotOf(node);
    return Object.isNull(slot) ? null : Number(slot.getAttribute(Resources.virtualListRowAttribute));
  }

  private static between(span: VirtualRowSpan): readonly number[] {
    return Array.from({ length: Math.max(0, span.last - span.first - 1) }, (_, t) => span.first + 1 + t);
  }

  private static isSame(known: StaticRange | null, range: Range | null): boolean {
    if (Object.isNull(known) || Object.isNull(range))
      return Object.isNull(known) && Object.isNull(range);
    return known.startContainer === range.startContainer && known.startOffset === range.startOffset
      && known.endContainer === range.endContainer && known.endOffset === range.endOffset;
  }
}
