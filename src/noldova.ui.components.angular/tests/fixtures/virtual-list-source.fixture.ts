/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { VirtualListSource } from "../../src/app/models/virtual-list-source";
import { ChangeSignalFixture } from "./change-signal.fixture";
import { VirtualListReadFixture } from "./virtual-list-read.fixture";

export class VirtualListSourceFixture extends VirtualListSource<string> {
  public readonly reads: VirtualListReadFixture[] = [];
  public readonly known: Map<number, string> = new Map();
  public readError: Error | null = null;
  // Fires as the list asks for a read.
  public readonly asked: ChangeSignalFixture = new ChangeSignalFixture();

  public readAsync(start: number, end: number, abort: AbortSignal): Promise<readonly string[]> {
    if (!Object.isNull(this.readError))
      throw this.readError;
    const read = new VirtualListReadFixture(start, end, abort);
    this.reads.push(read);
    this.asked.fire();
    return read.promise;
  }

  public keyOf(item: string): string {
    return item;
  }

  public override knownAt(index: number): string | undefined {
    return this.known.get(index);
  }

  public know(start: number, end: number): void {
    for (let index = start; index < end; index++)
      this.known.set(index, `item ${index}`);
  }

  public readAt(index: number): VirtualListReadFixture {
    const read = this.reads[index];
    if (Object.isUndefined(read))
      throw new Error(`The source has no read ${index}.`);
    return read;
  }

  // Answers every read not yet answered, and those the answers bring, running the given settle step after each, until none waits.
  public async answerAllAsync(settleAsync: () => Promise<void>): Promise<void> {
    for (let read = this.reads.find(t => !t.isSettled); !Object.isUndefined(read); read = this.reads.find(t => !t.isSettled)) {
      await read.answerAsync();
      await settleAsync();
    }
  }

  public describeReads(): string[] {
    return this.reads.map(t => `${t.start}-${t.end}${t.abort.aborted ? " aborted" : ""}`);
  }
}
