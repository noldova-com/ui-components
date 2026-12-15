/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DomChangeFixture } from "./dom-change.fixture";
import { RenderedFrameFixture } from "./rendered-frame.fixture";

// Records each time a part comes to an element or goes from it while a change is made, until the check passes and for some frames after it,
// so a part that comes and goes in between shows, and the element's height in each frame rendered since the part's last change.
export class PartChangesFixture {
  private static readonly FRAMES_AFTER: number = 10;
  private readonly changes: string[] = [];
  private frameHeights: number[] = [];

  public get seen(): readonly string[] {
    return this.changes;
  }

  public get heights(): readonly number[] {
    return [...new Set(this.frameHeights)];
  }

  public static async duringAsync(element: HTMLElement, selector: string, change: () => void, check: () => void): Promise<PartChangesFixture> {
    const record = new PartChangesFixture();
    const observer = new MutationObserver(t => record.add(t, selector));
    observer.observe(element, { childList: true, subtree: true });
    change();
    await DomChangeFixture.untilAsync(check);
    for (let frame = 0; frame < PartChangesFixture.FRAMES_AFTER; frame++) {
      await RenderedFrameFixture.nextAsync();
      record.frameHeights.push(element.getBoundingClientRect().height);
    }
    observer.disconnect();
    return record;
  }

  private add(mutations: readonly MutationRecord[], selector: string): void {
    const changes = mutations.flatMap(t => [
      ...[...t.removedNodes].filter(u => u instanceof Element && u.matches(selector)).map(() => "gone"),
      ...[...t.addedNodes].filter(u => u instanceof Element && u.matches(selector)).map(() => "shown")
    ]);
    if (changes.length === 0)
      return;
    this.changes.push(...changes);
    this.frameHeights = [];
  }
}
