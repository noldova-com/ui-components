/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListSource } from "../../src/app/models/virtual-list-source";

// A source of numbered rows that answers its reads at once, holds them until let go, fails them, or answers them though they were stopped, and counts the rows asked for. Its
// rows can change their text.
export class GatedVirtualListSource extends VirtualListSource<string> {
  public isHeld: boolean = false;
  public isFailing: boolean = false;
  public ignoresAbort: boolean = false;
  public readonly reads: string[] = [];
  private waiting: (() => void)[] = [];
  private readonly changed: Map<number, string> = new Map<number, string>();
  private removed: number = 0;

  public constructor(length: number) {
    super(length, 40);
  }

  public async readAsync(start: number, end: number, abort: AbortSignal): Promise<readonly string[]> {
    this.reads.push(`${start}-${end}`);
    if (this.isHeld)
      await new Promise<void>(resolve => this.waiting.push(resolve));
    if (!this.ignoresAbort)
      abort.throwIfAborted();
    if (this.isFailing)
      throw new Error("The rows can't be read.");
    return Array.from({ length: end - start }, (_, t) => this.changed.get(start + t) ?? `row ${start + t + this.removed}`);
  }

  // The row's number, which its text ends with, so that a row whose text changed stays the same row.
  public keyOf(item: string): string {
    return item.slice(item.lastIndexOf(" ") + 1);
  }

  public letGo(): void {
    this.isHeld = false;
    this.answerOne();
  }

  // Answers the reads that wait now, and holds those that follow.
  public answerOne(): void {
    this.waiting.forEach(t => t());
    this.waiting = [];
  }

  public change(index: number, text: string): void {
    this.changed.set(index, text);
    this.reportUpdated(index, 1);
  }

  public swap(index: number, text: string): void {
    this.changed.set(index, text);
    this.reportSwapped(index, text);
  }

  public removeFirst(count: number): void {
    this.removed += count;
    this.reportRemoved(0, count);
  }
}
