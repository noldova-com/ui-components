/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { LayoutSettleFixture } from "./layout-settle.fixture";

// Records where a virtual list's rows stand each time it draws more of them, before any later frame can move them, so a spec can compare that
// with where they stand once the layout has settled.
export class DrawnRowsFixture {
  private readonly root: HTMLElement;
  private readonly watch: MutationObserver;
  private drawn: ReadonlyMap<string, string> = new Map<string, string>();
  private growths: number = 0;

  public constructor(root: HTMLElement) {
    this.root = root;
    this.watch = new MutationObserver(() => {
      const now = this.places();
      if (now.size <= this.drawn.size)
        return;
      this.growths++;
      this.drawn = now;
    });
    this.watch.observe(root, { childList: true, subtree: true });
  }

  public placeOf(row: string): string | undefined {
    return this.places().get(row);
  }

  public settleAsync(passAsync: () => Promise<void>): Promise<void> {
    return LayoutSettleFixture.settledAsync("the rows' places", () => JSON.stringify([...this.places()]), passAsync);
  }

  // Compares where the rows stand now, at the end of a render, with where they stand once the layout has settled. Rows that grew can push the last
  // ones out of the range, so only the rows still drawn count.
  public async expectStandingAsync(passAsync: () => Promise<void>): Promise<void> {
    const drawn = this.places();
    await this.settleAsync(passAsync);
    const settled = this.places();
    const kept = [...drawn].filter(([key]) => settled.has(key));

    expect(kept.length).toBeGreaterThan(3);
    expect(kept).toEqual(kept.map(([key]) => [key, settled.get(key)]));
  }

  public async expectSettledAsync(passAsync: () => Promise<void>): Promise<void> {
    await this.settleAsync(passAsync);
    this.watch.disconnect();
    const settled = this.places();

    expect(this.growths).toBeGreaterThan(1);
    expect([...this.drawn]).toEqual([...this.drawn.keys()].map(t => [t, settled.get(t)]));
  }

  private places(): ReadonlyMap<string, string> {
    return new Map([...this.root.querySelectorAll<HTMLElement>("[data-nol-row]")].map(t => {
      const box = t.getBoundingClientRect();
      return [t.dataset["nolRow"] ?? String.empty, `${box.top.toFixed(1)} ${box.height.toFixed(1)}`];
    }));
  }
}
