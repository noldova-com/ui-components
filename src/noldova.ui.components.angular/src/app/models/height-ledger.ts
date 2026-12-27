/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListException } from "../exceptions/virtual-list.exception.js";
import { HeightLedgerResources } from "./height-ledger.resources.js";
import { VirtualListAnchor } from "./virtual-list-anchor.js";
import { VirtualRange } from "./virtual-range.js";

export class HeightLedger {
  private readonly estimate: number;
  private readonly offsets: number[] = [0];
  private readonly measured: (number | undefined)[];
  private end: number = 0;
  private sum: number;
  private measuredSum: number = 0;
  private measuredCount: number = 0;
  private shownCount: number = 0;
  private leveled: number | null = null;
  private leveledBy: number = 0;
  private lead: number = 0;

  public constructor(count: number, estimate: number) {
    this.estimate = estimate;
    this.measured = new Array<number | undefined>(count);
    this.sum = count * estimate;
  }

  public get count(): number {
    return this.measured.length;
  }

  public get total(): number {
    return this.sum;
  }

  public offsetOf(index: number): number {
    const at = Math.min(Math.max(0, index), this.count);
    return this.offsets[at] ?? this.settle(at);
  }

  public heightOf(index: number): number {
    return this.measured[index] ?? (index === this.leveled ? this.estimate + this.leveledBy : this.estimate);
  }

  // A row's height, or the one it most likely has: that of the measured rows that take space, on average, and the estimate until there is one.
  public expectedOf(index: number): number {
    return this.measured[index] ?? (this.shownCount === 0 ? this.estimate : this.measuredSum / this.shownCount);
  }

  // Takes the last row not measured yet, up to the given one, for a part of a pixel more or less than the estimate, so that the total keeps the given part of
  // a pixel. With every row there measured, as hidden ones are, a space of less than a pixel above the first row does the same. Rows that come or go leave
  // that part where it is, since the rows in view would move by it.
  public level(last: number, part: number): void {
    let index = last;
    while (index >= 0 && !Object.isUndefined(this.measured[index]))
      index--;
    this.unlevel();
    const by = part - HeightLedger.partOf(this.total);
    if (index < 0) {
      this.startAt(by - Math.floor(by));
      return;
    }
    this.leveled = index;
    this.leveledBy = by - Math.round(by);
    this.sum += this.leveledBy;
    this.unsettle(index);
  }

  // How far a height is past the whole pixel nearest to it.
  public static partOf(height: number): number {
    return height - Math.round(height);
  }

  public indexAt(position: number): number {
    const last = Math.max(0, this.count - 1);
    while (this.offsets.length <= last && this.end <= position)
      this.settle(this.offsets.length);
    let low = 0;
    let high = Math.min(last, this.offsets.length - 1);
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (this.offsetOf(middle) <= position)
        low = middle;
      else
        high = middle - 1;
    }
    return low;
  }

  public rangeFor(scrollTop: number, viewport: number, before: number, after: number = before): VirtualRange {
    if (this.count === 0)
      return VirtualRange.empty;
    const start = this.indexAt(Math.max(0, scrollTop - before));
    const end = Math.min(this.count, this.indexAt(scrollTop + viewport + after) + 1);
    return new VirtualRange(start, end, this.offsetOf(start), Math.max(0, this.total - this.offsetOf(end)));
  }

  // The rows to render: rangeFor's, reaching further where rows aren't measured yet, as far as rows of the measured rows' mean height would fill,
  // so rows far below the estimate fill the view and its margins in one render rather than a few rows at a time. Rows not yet measured within the
  // margin of the start are all rendered: a scroll toward the start that brought them in later would find no padding above them to take their
  // change, and the list would set the scroll position at once, which stops a smooth scroll. Rows known to be hidden take no space, so the reach goes
  // past all of them at once, also where they start within a pixel past its end: each would else be rendered and measured on its own. Rows known to be
  // shown count as the mean of the measured rows that take space. isHidden answers null for a row whose item isn't here. While only hidden rows are
  // measured, those rows count as the estimate. A view held at the end of the rows is filled from that end: rows below the estimate would else be reached
  // a few at a time, as each render moves the view's start up.
  public renderRangeFor(scrollTop: number, viewport: number, before: number, after: number = before, isHidden: (index: number) => boolean | null = () => null,
    isEndHeld: boolean = false): VirtualRange {
    const range = this.rangeFor(scrollTop, viewport, before, after);
    if (this.measuredCount === 0)
      return range;
    const typical = this.shownCount === 0 ? this.estimate : Math.max(1, this.measuredSum / this.measuredCount);
    const shown = this.shownCount === 0 ? this.estimate : this.measuredSum / this.shownCount;
    const expect = (hides: boolean | null): number => Object.isNull(hides) ? typical : hides ? 0 : shown;
    const heightAt = (index: number): number => this.measured[index] ?? expect(isHidden(index));
    const first = this.indexAt(scrollTop);
    let start = isEndHeld ? this.count : first;
    for (let need = isEndHeld ? viewport + before : before - (scrollTop - this.offsetOf(first)); need > 0 && start > 0;) {
      start--;
      need -= heightAt(start);
    }
    let end = first;
    for (let need = scrollTop + viewport + after - this.offsetOf(first); end < this.count && (need > 0 || need > -1 && heightAt(end) === 0); end++)
      need -= heightAt(end);
    start = Math.min(start, range.start);
    if (this.offsetOf(start) <= before && !this.isMeasured(0, start))
      start = 0;
    end = Math.max(end, range.end);
    if (start === range.start && end === range.end)
      return range;
    return new VirtualRange(start, end, this.offsetOf(start), Math.max(0, this.total - this.offsetOf(end)));
  }

  public anchorAt(scrollTop: number): VirtualListAnchor {
    if (this.count === 0)
      return new VirtualListAnchor(0, 0);
    const index = this.indexAt(scrollTop);
    return new VirtualListAnchor(index, scrollTop - this.offsetOf(index));
  }

  public topOf(anchor: VirtualListAnchor): number {
    return this.offsetOf(anchor.index) + anchor.distance;
  }

  public isMeasured(start: number, end: number): boolean {
    for (let index = Math.max(0, start); index < Math.min(end, this.count); index++)
      if (Object.isUndefined(this.measured[index]))
        return false;
    return true;
  }

  public measure(index: number, height: number): boolean {
    if (!Number.isFinite(height) || height < 0)
      throw new VirtualListException(HeightLedgerResources.formatVirtualListHeightInvalid(height));
    if (!Number.isInteger(index) || index < 0 || index >= this.count || this.measured[index] === height)
      return false;
    const was = this.measured[index];
    this.sum += height - this.heightOf(index);
    this.measuredSum += height - (was ?? 0);
    this.measuredCount += Object.isUndefined(was) ? 1 : 0;
    this.shownCount += Number(height > 0) - Number((was ?? 0) > 0);
    this.measured[index] = height;
    if (index === this.leveled)
      this.leveled = null;
    this.unsettle(index);
    return true;
  }

  public insert(at: number, count: number): void {
    if (!Object.isNull(this.leveled) && this.leveled >= at)
      this.leveled += count;
    const length = this.count;
    this.measured.length = length + count;
    this.measured.copyWithin(at + count, at, length);
    this.measured.fill(undefined, at, at + count);
    this.sum += count * this.estimate;
    this.unsettle(at);
  }

  public remove(at: number, count: number): void {
    if (count >= this.count || !Object.isNull(this.leveled) && this.leveled >= at && this.leveled < at + count)
      this.unlevel();
    else if (!Object.isNull(this.leveled) && this.leveled >= at)
      this.leveled -= count;
    for (const height of this.measured.splice(at, count)) {
      this.sum -= height ?? this.estimate;
      if (!Object.isUndefined(height)) {
        this.measuredSum -= height;
        this.measuredCount--;
        this.shownCount -= Number(height > 0);
      }
    }
    this.unsettle(at);
  }

  private startAt(lead: number): void {
    this.sum += lead - this.lead;
    this.lead = lead;
    this.offsets.splice(0, this.offsets.length, lead);
    this.end = lead;
  }

  private unlevel(): void {
    if (this.lead > 0)
      this.startAt(0);
    if (Object.isNull(this.leveled))
      return;
    this.sum -= this.leveledBy;
    this.unsettle(this.leveled);
    this.leveled = null;
  }

  private unsettle(index: number): void {
    if (index >= this.offsets.length - 1)
      return;
    this.offsets.length = index + 1;
    this.end = this.offsetOf(index);
  }

  private settle(index: number): number {
    for (let at = this.offsets.length - 1; at < index; at++) {
      this.end += this.heightOf(at);
      this.offsets.push(this.end);
    }
    return this.end;
  }
}
