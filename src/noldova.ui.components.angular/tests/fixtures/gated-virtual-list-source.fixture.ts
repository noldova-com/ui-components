/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListSource } from "../../src/app/models/virtual-list-source";

// A source of numbered rows that answers its reads at once, holds them until let go, fails them, or answers them though they were stopped, and counts the rows asked for.
export class GatedVirtualListSource extends VirtualListSource<string> {
  public isHeld: boolean = false;
  public isFailing: boolean = false;
  public ignoresAbort: boolean = false;
  public readonly reads: string[] = [];
  private waiting: (() => void)[] = [];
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
    return Array.from({ length: end - start }, (_, t) => `row ${start + t + this.removed}`);
  }

  public keyOf(item: string): string {
    return item;
  }

  public letGo(): void {
    this.isHeld = false;
    this.waiting.forEach(t => t());
    this.waiting = [];
  }

  public removeFirst(count: number): void {
    this.removed += count;
    this.reportRemoved(0, count);
  }
}
