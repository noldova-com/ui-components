/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type Signal, type WritableSignal, signal } from "@angular/core";
import "@noldova/context.core";

import type { VirtualLightRowEnd } from "./virtual-light-row-end.js";
import { VirtualRowMarks } from "./virtual-row-marks.js";

export class VirtualRowEnds {
  private readonly version: WritableSignal<number> = signal(0);
  private readonly marks: Map<string, VirtualRowMarks> = new Map<string, VirtualRowMarks>();
  private readonly changed: Set<string> = new Set<string>();
  private unconfirmed: Set<string> = new Set<string>();
  private rendered: ReadonlySet<string> = new Set<string>();
  private rejoined: string[] = [];

  public get revision(): Signal<number> {
    return this.version.asReadonly();
  }

  public get size(): number {
    return this.marks.size;
  }

  public of(key: string): string | null {
    this.unconfirmed.delete(key);
    return this.marks.get(key)?.end ?? null;
  }

  public mark(key: string, owner: object, end: string | null): void {
    this.unconfirmed.delete(key);
    const marks = this.marksOf(key);
    const before = marks.end;
    marks.mark(owner, end);
    this.after(key, marks, before);
  }

  public release(key: string, owner: object): void {
    const marks = this.marksOf(key);
    const before = marks.end;
    marks.release(owner, !this.rendered.has(key));
    this.after(key, marks, before);
  }

  // Takes the end of a light row, which no element of it marks. One that became full marks its own, and a full row that marks none has none.
  public keep({ key, end, isLight }: VirtualLightRowEnd): void {
    this.unconfirmed.delete(key);
    this.rejoined = this.rejoined.filter(t => t !== key);
    const marks = this.marksOf(key);
    const before = marks.end;
    marks.keep(end);
    if (!isLight && this.rendered.has(key))
      this.rejoined.push(key);
    this.after(key, marks, before);
  }

  public render(keys: ReadonlySet<string>): void {
    for (const key of keys) {
      this.unconfirmed.delete(key);
      if (!this.rendered.has(key))
        this.rejoined.push(key);
    }
    this.rendered = keys;
  }

  public settle(): void {
    const rejoined = this.rejoined;
    this.rejoined = [];
    for (const key of rejoined) {
      const marks = this.marks.get(key);
      if (Object.isUndefined(marks) || marks.isOwned || !this.rendered.has(key))
        continue;
      const before = marks.end;
      marks.forget();
      this.after(key, marks, before);
    }
  }

  public renew(): void {
    for (const key of this.marks.keys())
      if (this.unconfirmed.has(key))
        this.marks.delete(key);
    this.unconfirmed = new Set<string>([...this.marks].filter(([, t]) => !t.isOwned).map(([t]) => t));
  }

  public takeChanged(): readonly string[] {
    const changed = [...this.changed];
    this.changed.clear();
    return changed;
  }

  private marksOf(key: string): VirtualRowMarks {
    const marks = this.marks.get(key) ?? new VirtualRowMarks();
    this.marks.set(key, marks);
    return marks;
  }

  private after(key: string, marks: VirtualRowMarks, before: string | null): void {
    if (!marks.isOwned && Object.isNull(marks.end))
      this.marks.delete(key);
    if (marks.end === before)
      return;
    this.changed.add(key);
    this.version.update(t => t + 1);
  }
}
