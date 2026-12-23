/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class VirtualRowMarks {
  private readonly owners: Map<object, string | null> = new Map<object, string | null>();
  private kept: string | null = null;
  private isLeaving: boolean = false;

  public get end(): string | null {
    if (this.isLeaving || this.owners.size === 0)
      return this.kept;
    let end: string | null = null;
    for (const value of this.owners.values())
      end = value ?? end;
    return end;
  }

  public get isOwned(): boolean {
    return this.owners.size > 0;
  }

  public mark(owner: object, end: string | null): void {
    this.owners.delete(owner);
    this.owners.set(owner, end);
    this.kept = null;
    this.isLeaving = false;
  }

  public release(owner: object, isKept: boolean): void {
    if (isKept && !this.isLeaving && this.owners.has(owner)) {
      this.kept = this.end;
      this.isLeaving = true;
    }
    this.owners.delete(owner);
    if (this.owners.size === 0)
      this.isLeaving = false;
  }

  // Keeps the end of a row drawn light, which no element of it marks, for the row after it.
  public keep(end: string | null): void {
    if (this.isOwned)
      return;
    this.kept = end;
    this.isLeaving = false;
  }

  public forget(): void {
    this.kept = null;
  }
}
