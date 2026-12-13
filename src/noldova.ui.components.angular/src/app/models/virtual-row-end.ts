/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { WritableSignal } from "@angular/core";
import "@noldova/context.core";

export class VirtualRowEnd {
  private readonly key: string;
  private readonly ends: WritableSignal<ReadonlyMap<string, string>>;

  public constructor(key: string, ends: WritableSignal<ReadonlyMap<string, string>>) {
    this.key = key;
    this.ends = ends;
  }

  public set(end: string | null): void {
    if ((this.ends().get(this.key) ?? null) === end)
      return;
    const next = new Map(this.ends());
    if (Object.isNull(end))
      next.delete(this.key);
    else
      next.set(this.key, end);
    this.ends.set(next);
  }
}
