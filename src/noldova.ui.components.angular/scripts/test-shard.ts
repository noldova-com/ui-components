/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { SpecTimes } from "./angular/spec-times.ts";

export class TestShard {
  private static readonly PATTERN: RegExp = /^--shard=([1-8])\/([2-8])$/;

  public readonly part: number;
  public readonly parts: number;

  public constructor(part: number, parts: number) {
    this.part = part;
    this.parts = parts;
  }

  public static parse(argument: string): TestShard | null {
    const match = TestShard.PATTERN.exec(argument);
    return Object.isNull(match) || Number(match[1]) > Number(match[2]) ? null : new TestShard(Number(match[1]), Number(match[2]));
  }

  // The part's spec files: each file, longest first, goes to the part with the least time so far, the first part starting with the time of
  // the checks and the Node.js tests that only it runs. Every part works out the same split, so each file runs in exactly one.
  public async selectAsync(specs: readonly string[], times: SpecTimes): Promise<readonly string[]> {
    const loads = Array.from({ length: this.parts }, (_, index) => index === 0 ? times.firstPartSeconds : 0);
    const seconds = new Map<string, number>();
    for (const spec of specs)
      seconds.set(spec, await times.secondsOfAsync(spec));
    const chosen: string[] = [];
    for (const [spec, size] of [...seconds].sort(([left, a], [right, b]) => b - a || (left < right ? -1 : 1))) {
      const lightest = loads.indexOf(Math.min(...loads));
      loads[lightest] = (loads[lightest] ?? 0) + size;
      if (lightest === this.part - 1)
        chosen.push(spec);
    }
    return chosen.sort();
  }
}
