/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListException } from "../../../src/app/exceptions/virtual-list.exception";
import { VirtualListCache } from "../../../src/app/services/virtual-list-cache";
import { KeyedVirtualListSourceFixture } from "../../fixtures/keyed-virtual-list-source.fixture";
import { TestTimeSource } from "../../fixtures/test-time-source";
import { VirtualListSourceFixture } from "../../fixtures/virtual-list-source.fixture";

describe("VirtualListCache", () => {
  let errors: unknown[];
  let time: TestTimeSource;

  beforeEach(() => {
    errors = [];
    time = new TestTimeSource();
  });

  function createCache(source: VirtualListSourceFixture): VirtualListCache<string> {
    const cache = new VirtualListCache(source, t => errors.push(t), time);
    cache.attach();
    return cache;
  }

  async function answerAllAsync(source: VirtualListSourceFixture): Promise<void> {
    for (const read of source.reads.filter(t => !t.abort.aborted && !t.isSettled))
      await read.answerAsync();
  }

  it("reads the pages of 50 that cover a request once each, the last one only up to the length, and gives their items", async () => {
    const source = new VirtualListSourceFixture(220);
    const cache = createCache(source);

    cache.request(60, 120);
    cache.request(60, 120);
    expect(source.describeReads()).toEqual(["50-100", "100-150"]);
    const revision = cache.revision();
    await source.readAt(0).answerAsync();
    await source.readAt(1).answerAsync();
    expect([cache.itemAt(50), cache.itemAt(149), cache.itemAt(150), cache.size, cache.revision()]).toEqual(["item 50", "item 149", undefined, 100, revision + 2]);
    cache.request(50, 150);
    cache.request(190, 400);
    expect(source.describeReads()).toEqual(["50-100", "100-150", "150-200", "200-220"]);
    expect(errors).toEqual([]);
  });

  it("finds the nearest placed item on each side of an index across a gap of half a million, and none in an empty cache or among items that have just landed", async () => {
    const source = new VirtualListSourceFixture(1_000_000);
    const cache = createCache(source);
    const empty = [cache.firstPlacedFrom(0), cache.lastPlacedBefore(1_000_000)];

    cache.request(0, 50);
    await answerAllAsync(source);
    cache.request(500_000, 500_050);
    await answerAllAsync(source);
    const landed = [cache.firstPlacedFrom(0), cache.lastPlacedBefore(1_000_000), cache.isPlaced(0)];
    cache.placeAll();

    expect([landed, cache.isPlaced(0)]).toEqual([[null, null, false], true]);
    expect([empty, cache.firstPlacedFrom(50), cache.lastPlacedBefore(500_000), cache.firstPlacedFrom(25), cache.lastPlacedBefore(25),
      cache.firstPlacedFrom(500_050), cache.lastPlacedBefore(0)]).toEqual([[null, null], 500_000, 49, 25, 24, null, null]);
  });

  it("keeps which items have just landed as items are added and removed before them", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    cache.request(0, 50);
    await answerAllAsync(source);
    cache.placeAll();
    cache.request(50, 100);
    await answerAllAsync(source);

    cache.onInserted(0, 2);
    const added = [cache.isPlaced(51), cache.isPlaced(52), cache.isPlaced(101)];
    cache.onRemoved(51, 2);

    expect([added, [cache.isPlaced(50), cache.isPlaced(51)]]).toEqual([[true, false, false], [true, false]]);
  });

  it("holds no item as placed that the source has just made known, on its own or in a page partly here, and keeps one placed as its update comes", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    source.know(0, 10);
    cache.request(0, 50);
    const known = [cache.itemAt(0), cache.isPlaced(0)];
    cache.placeAll();

    source.know(10, 20);
    cache.onUpdated(0, 20);
    const updated = [cache.isPlaced(0), cache.itemAt(10), cache.isPlaced(10)];
    await answerAllAsync(source);

    expect([known, updated]).toEqual([["item 0", false], [true, "item 10", false]]);
    expect([cache.isPlaced(0), cache.itemAt(20), cache.isPlaced(20)]).toEqual([true, "item 20", false]);
  });

  it("keeps a request inside the list, so it never reads before the first item", () => {
    const source = new VirtualListSourceFixture(30);
    const cache = createCache(source);

    cache.request(-10, 40);
    cache.request(-100, 10);

    expect(source.describeReads()).toEqual(["0-30"]);
  });

  it("aborts the pages no longer requested, before or after the request, and ignores what they answer later", async () => {
    const source = new VirtualListSourceFixture(300);
    const cache = createCache(source);

    cache.request(0, 50);
    cache.request(200, 250);
    cache.request(0, 50);
    expect(source.describeReads()).toEqual(["0-50 aborted", "200-250 aborted", "0-50"]);
    const revision = cache.revision();
    await source.readAt(0).answerAsync();
    await source.readAt(1).refuseAsync(new Error("The store went away."));
    expect([cache.itemAt(0), cache.revision(), cache.isFailed(200), errors]).toEqual([undefined, revision, false, []]);
    await source.readAt(2).answerAsync();
    expect(cache.itemAt(0)).toBe("item 0");
  });

  it("keeps no more than 150 items, dropping those farthest from the request first and never a requested one", async () => {
    const source = new VirtualListSourceFixture(300);
    const cache = createCache(source);

    for (const start of [0, 50, 100, 150]) {
      cache.request(start, start + 50);
      await answerAllAsync(source);
    }
    expect([cache.size, cache.itemAt(49), cache.itemAt(50), cache.itemAt(199)]).toEqual([150, undefined, "item 50", "item 199"]);
    cache.request(0, 50);
    await answerAllAsync(source);
    expect([cache.size, cache.itemAt(0), cache.itemAt(149), cache.itemAt(150)]).toEqual([150, "item 0", "item 149", undefined]);
  });

  it("reads a request of more than 150 items whole, and keeps it with a page beside each end", async () => {
    const source = new VirtualListSourceFixture(500);
    const cache = createCache(source);

    cache.request(0, 400);
    await answerAllAsync(source);
    cache.request(100, 400);
    await answerAllAsync(source);
    const kept = [cache.size, cache.itemAt(0), cache.itemAt(399)];
    cache.request(200, 400);
    await answerAllAsync(source);

    expect([source.reads.length, kept, cache.size, cache.itemAt(99), cache.itemAt(100), cache.itemAt(399)]).toEqual([8, [400, "item 0", "item 399"], 300, undefined, "item 100", "item 399"]);
  });

  it("narrows a request of more than 1,000 items to the drawn ones and as many on each side of them", async () => {
    const source = new VirtualListSourceFixture(1500);
    const cache = createCache(source);

    cache.request(0, 1400, 650, 750);
    await answerAllAsync(source);

    expect([source.reads.length, source.reads[0]?.start, source.reads.at(-1)?.end]).toEqual([20, 200, 1200]);
    expect([cache.size, cache.itemAt(199), cache.itemAt(200), cache.itemAt(1199), cache.itemAt(1200)]).toEqual([1000, undefined, "item 200", "item 1199", undefined]);
  });

  it("reads the drawn items at either end of a longer request, and gives what one side leaves of the 1,000 to the other", async () => {
    const source = new VirtualListSourceFixture(3000);
    const cache = createCache(source);

    cache.request(0, 3000, 2900, 3000);
    await answerAllAsync(source);
    const end = [cache.size, cache.itemAt(1999), cache.itemAt(2000), cache.itemAt(2999)];
    cache.request(0, 3000, 100, 200);
    await answerAllAsync(source);

    expect([end, cache.itemAt(0), cache.itemAt(999)]).toEqual([[1000, undefined, "item 2000", "item 2999"], "item 0", "item 999"]);
    expect(source.reads.map(t => t.start).filter(t => t >= 1000 && t < 2000)).toEqual([]);
  });

  it("reads every drawn item however many there are, and none ahead of them once they reach 1,000", async () => {
    const source = new VirtualListSourceFixture(3000);
    const cache = createCache(source);

    cache.request(0, 3000, 500, 2000);
    await answerAllAsync(source);

    expect([cache.size, cache.itemAt(499), cache.itemAt(500), cache.itemAt(1999), cache.itemAt(2000)]).toEqual([1500, undefined, "item 500", "item 1999", undefined]);
  });

  it("reads the drawn items at their new places when items added among those ahead of them make the request longer than 1,000", async () => {
    const source = new VirtualListSourceFixture(3000);
    const cache = createCache(source);
    cache.request(0, 3000, 2900, 3000);

    source.reportInserted(2100, 500);
    cache.retry();
    await answerAllAsync(source);

    expect(Array.from({ length: 100 }, (_, t) => cache.itemAt(3400 + t))).toEqual(Array.from({ length: 100 }, (_, t) => `item ${3400 + t}`));
  });

  it("reads the drawn items at their new places when items before them are removed and they alone are more than 1,000", async () => {
    const source = new VirtualListSourceFixture(3000);
    const cache = createCache(source);
    cache.request(0, 3000, 500, 2000);

    source.reportRemoved(0, 100);
    cache.retry();
    await answerAllAsync(source);

    expect(Array.from({ length: 100 }, (_, t) => cache.itemAt(400 + t))).toEqual(Array.from({ length: 100 }, (_, t) => `item ${400 + t}`));
  });

  it("marks a page slow once its read has taken a second, until the read answers, fails or stops, and never a page read sooner", async () => {
    const source = new VirtualListSourceFixture(300);
    const cache = createCache(source);
    cache.request(200, 250);
    await source.readAt(0).answerAsync();
    time.advance(1000);
    const quick = [cache.isSlow(200), time.timerCount];

    cache.request(0, 150);
    time.advance(999);
    const early = [cache.isSlow(0), cache.isSlow(149)];
    const revision = cache.revision();
    time.advance(1);
    const late = [cache.isSlow(0), cache.isSlow(60), cache.isSlow(149), cache.isSlow(150), cache.revision() - revision];
    await source.readAt(1).answerAsync();
    await source.readAt(2).refuseAsync(new Error("The store went away."));
    cache.request(0, 100);

    expect([quick, early, late, [cache.isSlow(0), cache.isSlow(50), cache.isSlow(100)], time.timerCount]).toEqual([[false, 0], [false, false], [true, true, true, false, 3], [false, false, false], 0]);
  });

  it("marks a page failed when the source refuses it or answers another number of items, reports why, and reads it again only on a retry", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    const refusal = new Error("The store went away.");

    cache.request(0, 100);
    const revision = cache.revision();
    await source.readAt(0).refuseAsync(refusal);
    await source.readAt(1).answerAsync(["item 50"]);
    expect(errors).toEqual([refusal, new VirtualListException("A read of the 50 items from 50 to 99 answered 1.")]);
    expect([cache.isFailed(0), cache.isFailed(99), cache.itemAt(0), cache.itemAt(50), cache.revision()]).toEqual([true, true, undefined, undefined, revision + 2]);
    cache.request(0, 100);
    expect(source.reads.length).toBe(2);
    cache.retry();
    await source.readAt(2).answerAsync();
    await source.readAt(3).answerAsync();
    expect(source.describeReads()).toEqual(["0-50", "50-100", "0-50", "50-100"]);
    expect([cache.isFailed(0), cache.itemAt(99)]).toEqual([false, "item 99"]);
  });

  it("reads only the failed pages again on a retry, leaving a page still loading to finish", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    cache.request(0, 100);
    await source.readAt(0).refuseAsync(new Error("The store went away."));

    cache.retry();
    await answerAllAsync(source);

    expect([source.describeReads(), cache.itemAt(0), cache.itemAt(99)]).toEqual([["0-50", "50-100", "0-50"], "item 0", "item 99"]);
  });

  it("gives the rows its source already knows at once while the rest of their page loads, and reads no page whose wanted rows it knows", async () => {
    const source = new VirtualListSourceFixture(61);
    source.know(11, 61);
    const cache = createCache(source);
    const revision = cache.revision();

    cache.request(0, 61);
    const known = [cache.itemAt(10), cache.itemAt(11), cache.itemAt(49), cache.itemAt(60), cache.revision() > revision, source.describeReads()];
    await source.readAt(0).answerAsync();

    expect(known).toEqual([undefined, "item 11", "item 49", "item 60", true, ["0-50"]]);
    expect([cache.itemAt(0), cache.size, source.describeReads(), errors]).toEqual(["item 0", 61, ["0-50"], []]);
  });

  it("keeps the rows its source knew when the rest of their page fails to read, and takes rows it learns later without reading the page", async () => {
    const source = new VirtualListSourceFixture(100);
    source.know(11, 50);
    const cache = createCache(source);
    cache.request(0, 50);

    await source.readAt(0).refuseAsync(new Error("The store went away."));
    const failed = [cache.isFailed(0), cache.itemAt(10), cache.itemAt(11), cache.itemAt(49)];
    source.know(0, 11);
    const revision = cache.revision();
    cache.request(0, 50);

    expect(failed).toEqual([true, undefined, "item 11", "item 49"]);
    expect([cache.itemAt(0), cache.itemAt(10), cache.revision(), source.describeReads()]).toEqual(["item 0", "item 10", revision + 1, ["0-50"]]);
  });

  it("keeps a row its source knows over the older item a read started before the row changed answers", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    cache.request(0, 50);

    source.known.set(5, "item 5 changed");
    source.reportUpdated(5, 1);
    const taken = cache.itemAt(5);
    await source.readAt(0).answerAsync();

    expect([taken, cache.itemAt(5), cache.itemAt(6), errors]).toEqual(["item 5 changed", "item 5 changed", "item 6", []]);
  });

  it("takes a row its source knows again each time it changes, after the read of its page failed, without reading the page", async () => {
    const source = new VirtualListSourceFixture(100);
    source.know(11, 50);
    const cache = createCache(source);
    cache.request(0, 50);
    await source.readAt(0).refuseAsync(new Error("The store went away."));

    const shown = ["item 20 written", "item 20 ended"].map(t => {
      const revision = cache.revision();
      source.known.set(20, t);
      source.reportUpdated(20, 1);
      cache.request(0, 50);
      return [cache.itemAt(20), cache.revision() - revision];
    });

    expect(shown).toEqual([["item 20 written", 1], ["item 20 ended", 1]]);
    expect([cache.isFailed(0), cache.itemAt(0), source.describeReads()]).toEqual([true, undefined, ["0-50"]]);
  });

  it("takes every row its source knows again on a full refresh after a failed read, and the whole page once a retry answers", async () => {
    const source = new VirtualListSourceFixture(100);
    source.know(11, 50);
    const cache = createCache(source);
    cache.request(0, 50);
    await source.readAt(0).refuseAsync(new Error("The store went away."));

    for (let index = 11; index < 50; index++)
      source.known.set(index, `item ${index} refreshed`);
    source.reportUpdated(0, 100);
    const refreshed = [cache.itemAt(10), cache.itemAt(11), cache.itemAt(49), source.describeReads()];
    cache.retry();
    await source.readAt(1).answerAsync();

    expect(refreshed).toEqual([undefined, "item 11 refreshed", "item 49 refreshed", ["0-50"]]);
    expect([cache.itemAt(10), cache.itemAt(11), cache.itemAt(49), source.describeReads()]).toEqual(["item 10", "item 11 refreshed", "item 49 refreshed", ["0-50", "0-50"]]);
  });

  it("moves the rows its source knows up when one is removed after a failed read, and takes a later change of one", async () => {
    const source = new VirtualListSourceFixture(100);
    source.know(11, 51);
    const cache = createCache(source);
    cache.request(0, 50);
    await source.readAt(0).refuseAsync(new Error("The store went away."));

    for (let index = 20; index < 50; index++)
      source.known.set(index, `item ${index + 1}`);
    source.known.delete(50);
    source.reportRemoved(20, 1);
    cache.request(0, 50);
    const moved = [cache.itemAt(19), cache.itemAt(20), cache.itemAt(49)];
    await source.readAt(1).refuseAsync(new Error("The store went away."));
    source.known.set(20, "item 21 changed");
    source.reportUpdated(20, 1);

    expect(moved).toEqual(["item 19", "item 21", "item 50"]);
    expect([cache.itemAt(20), cache.isFailed(0), source.describeReads()]).toEqual(["item 21 changed", true, ["0-50", "0-50"]]);
  });

  it("takes a row its source knows again when it changes while its page is read, keeps it when the page arrives, and reads nothing more", async () => {
    const source = new VirtualListSourceFixture(100);
    source.know(11, 50);
    const cache = createCache(source);
    cache.request(0, 50);

    source.known.set(20, "item 20 changed");
    source.reportUpdated(20, 1);
    const pending = cache.itemAt(20);
    await source.readAt(0).answerAsync();

    expect([pending, cache.itemAt(20), cache.itemAt(0), source.describeReads()]).toEqual(["item 20 changed", "item 20 changed", "item 0", ["0-50"]]);
  });

  it.each([
    { change: "an update", first: 20, last: 20, words: ["written"] },
    { change: "an update and its end", first: 20, last: 20, words: ["written", "ended"] },
    { change: "a full refresh", first: 11, last: 49, words: ["refreshed"] }
  ])("never puts an older answer over a row changed by $change during the read, once its source stopped knowing it: not as that read answers, nor when the second read answers or fails", async ({ first, last, words }) => {
    const changed = Array.from({ length: last - first + 1 }, (_, offset) => first + offset);
    const rows = Array.from({ length: 50 }, (_, index) => changed.includes(index) ? `item ${index} ${words.at(-1)}` : `item ${index}`);
    const shownOf = (cache: VirtualListCache<string>): (string | undefined)[] => rows.map((_, index) => cache.itemAt(index));
    for (const isRefused of [false, true]) {
      const source = new VirtualListSourceFixture(100);
      source.know(11, 50);
      const cache = createCache(source);
      cache.request(0, 50);
      for (const word of words) {
        changed.forEach(t => source.known.set(t, `item ${t} ${word}`));
        source.reportUpdated(changed.length === 1 ? first : 0, changed.length === 1 ? 1 : 100);
      }
      changed.forEach(t => source.known.delete(t));

      await source.readAt(0).answerAsync();
      const afterFirst = shownOf(cache);
      if (isRefused)
        await source.readAt(1).refuseAsync(new Error("The store went away."));
      else
        await source.readAt(1).answerAsync(rows);

      expect([afterFirst, shownOf(cache), cache.isFailed(0), source.describeReads()]).toEqual([rows, rows, isRefused, ["0-50", "0-50"]]);
      if (isRefused) {
        cache.retry();
        await source.readAt(2).answerAsync(rows.map(t => `${t} again`));
        expect([cache.itemAt(first), cache.isFailed(0), source.reads.length]).toEqual([`${rows[first]} again`, false, 3]);
      }
    }
  });

  it("keeps a row's newest known item when it changes once more after its source stopped knowing it", async () => {
    const source = new VirtualListSourceFixture(100);
    source.know(11, 50);
    const cache = createCache(source);
    cache.request(0, 50);

    source.known.set(20, "item 20 written");
    source.reportUpdated(20, 1);
    source.known.delete(20);
    source.reportUpdated(20, 1);
    await source.readAt(0).answerAsync();
    const afterFirst = cache.itemAt(20);
    await source.readAt(1).answerAsync(Array.from({ length: 50 }, (_, index) => index === 20 ? "item 20 ended" : `item ${index}`));

    expect([afterFirst, cache.itemAt(20), source.describeReads()]).toEqual(["item 20 written", "item 20 ended", ["0-50", "0-50"]]);
  });

  it("finds the place of the first loaded item that passes a test", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);

    cache.request(0, 50);
    await source.readAt(0).answerAsync();

    expect([cache.findIndex(t => t === "item 7"), cache.findIndex(t => t === "item 70")]).toEqual([7, -1]);
  });

  it("takes a read that throws instead of answering as a failed read", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    const thrown = new Error("The store is closed.");
    source.readError = thrown;

    expect(() => cache.request(0, 50)).not.toThrow();
    source.readError = null;
    const failed = [cache.isFailed(0), errors];
    cache.retry();
    await answerAllAsync(source);

    expect([failed, cache.itemAt(0)]).toEqual([[true, [thrown]], "item 0"]);
  });

  it("keeps an updated item until its new one arrives, and reads its page again without stopping the other reads", async () => {
    const source = new VirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 100);
    await source.readAt(0).answerAsync();

    source.reportUpdated(3, 1);
    const kept = cache.itemAt(3);
    source.reportUpdated(3, 1);
    await source.readAt(2).answerAsync(Array.from({ length: 50 }, (_, t) => t === 3 ? "older 3" : `item ${t}`));
    const between = cache.itemAt(3);
    await source.readAt(3).answerAsync(Array.from({ length: 50 }, (_, t) => t === 3 ? "newest 3" : `item ${t}`));
    await source.readAt(1).answerAsync();

    expect([kept, between, cache.itemAt(3), cache.itemAt(99)]).toEqual(["item 3", "older 3", "newest 3", "item 99"]);
    expect(source.describeReads()).toEqual(["0-50", "50-100", "0-50", "0-50"]);
  });

  it("reads a page again once it finishes when an item in it changed while it loaded, and ignores changes to items it neither holds nor reads", async () => {
    const source = new VirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 50);

    source.reportUpdated(10, 1);
    source.reportUpdated(150, 50);
    await source.readAt(0).answerAsync();
    await answerAllAsync(source);

    expect(source.describeReads()).toEqual(["0-50", "0-50"]);
  });

  it("reads an updated page again when its refresh is stopped by a request that leaves it", async () => {
    const source = new VirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 100);
    await answerAllAsync(source);

    source.reportUpdated(60, 1);
    cache.request(0, 50);
    cache.request(0, 100);

    expect(source.describeReads()).toEqual(["0-50", "50-100", "50-100 aborted", "50-100"]);
  });

  it("reads an updated page again when its refresh is stopped by a removal inside the page", async () => {
    const source = new VirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 100);
    await answerAllAsync(source);

    source.reportUpdated(60, 1);
    source.reportRemoved(80, 1);
    cache.request(0, 99);

    expect(source.describeReads()).toEqual(["0-50", "50-100", "50-100 aborted", "50-100"]);
  });

  it("reads an updated page again on a retry when its refresh failed", async () => {
    const source = new VirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 100);
    await answerAllAsync(source);

    source.reportUpdated(60, 1);
    await source.readAt(2).refuseAsync(new Error("The store went away."));
    const failed = cache.isFailed(60);
    cache.retry();

    expect([failed, source.describeReads()]).toEqual([true, ["0-50", "50-100", "50-100", "50-100"]]);
  });

  it("forgets a failure of the last page once items are added after it", async () => {
    const source = new VirtualListSourceFixture(70);
    const cache = createCache(source);
    cache.request(0, 70);
    await source.readAt(0).answerAsync();
    await source.readAt(1).refuseAsync(new Error("The store went away."));
    const failed = cache.isFailed(60);

    source.reportInserted(70, 5);

    expect([failed, cache.isFailed(60)]).toEqual([true, false]);
  });

  it("moves the items it was asked for with the items inserted or removed before them", async () => {
    const source = new VirtualListSourceFixture(300);
    const cache = createCache(source);
    cache.request(100, 150);
    await source.readAt(0).answerAsync();

    source.reportInserted(250, 1);
    source.reportInserted(0, 50);
    source.reportUpdated(160, 1);
    await source.readAt(1).answerAsync();
    source.reportRemoved(300, 1);
    source.reportRemoved(0, 60);
    source.reportUpdated(100, 1);

    expect(source.describeReads()).toEqual(["100-150", "150-200", "100-150"]);
  });

  it("goes on reading an earlier page while one item streams updates", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    cache.request(0, 100);
    await source.readAt(1).answerAsync();

    for (let update = 0; update < 5; update++)
      source.reportUpdated(99, 1);
    await source.readAt(0).answerAsync();

    expect([source.readAt(0).abort.aborted, cache.itemAt(0)]).toEqual([false, "item 0"]);
  });

  it("moves its items with the items inserted or removed before them, and stops only the reads and failures that reach the change", async () => {
    const source = new VirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 150);
    await source.readAt(0).answerAsync();
    await source.readAt(1).refuseAsync(new Error("The store went away."));
    const revision = cache.revision();

    source.reportInserted(120, 5);
    const later = [source.readAt(2).abort.aborted, cache.isFailed(50), cache.revision()];
    source.reportInserted(0, 5);
    const earlier = [cache.isFailed(50), cache.itemAt(4), cache.itemAt(5), cache.itemAt(54), cache.itemAt(55)];
    source.reportRemoved(0, 5);
    source.reportRemoved(10, 5);
    cache.request(0, 45);

    expect([later, earlier]).toEqual([[true, true, revision + 1], [false, undefined, "item 0", "item 49", undefined]]);
    expect([cache.itemAt(9), cache.itemAt(10), cache.itemAt(44), cache.itemAt(45)]).toEqual(["item 9", "item 15", "item 49", undefined]);
    expect(source.describeReads()).toEqual(["0-50", "50-100", "100-150 aborted"]);
  });

  it("goes on reading a page that ends before an insert or a remove, and reads the stopped page again once it arrives", async () => {
    const source = new VirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 100);

    source.reportInserted(60, 1);
    source.reportRemoved(150, 1);
    await source.readAt(0).answerAsync();

    expect([source.describeReads(), cache.itemAt(49)]).toEqual([["0-50", "50-100 aborted", "50-100", "100-150"], "item 49"]);
  });

  it("moves a changed item it holds outside the request with the items inserted before it, and forgets it once it is removed", async () => {
    const source = new VirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 50);
    await source.readAt(0).answerAsync();
    cache.request(100, 150);

    source.reportUpdated(10, 1);
    source.reportInserted(0, 1);
    const moved = cache.itemAt(11);
    source.reportRemoved(11, 1);

    expect([moved, cache.itemAt(10), cache.itemAt(11), source.reads.length]).toEqual(["item 10", "item 9", "item 11", 2]);
  });

  it("reads the page of the row it keeps, holds that row beyond its bound and outside the request, and keeps reading that page when the request moves", async () => {
    const source = new VirtualListSourceFixture(1000);
    const cache = createCache(source);
    cache.keep(990);

    cache.request(0, 150);
    cache.request(0, 150);
    await answerAllAsync(source);
    cache.request(300, 450);
    await answerAllAsync(source);
    const held = [cache.itemAt(990), cache.itemAt(991), cache.size];
    cache.keep(null);
    cache.request(300, 350);
    await answerAllAsync(source);

    expect(source.describeReads()).toEqual(["0-50", "50-100", "100-150", "950-1000", "300-350", "350-400", "400-450"]);
    expect([held, cache.itemAt(990), cache.size]).toEqual([["item 990", undefined, 250], undefined, 150]);
  });

  it("reads the pages of each row it keeps and holds every one of them outside the request", async () => {
    const source = new VirtualListSourceFixture(1000);
    const cache = createCache(source);
    cache.keep(990, null, 400);

    cache.request(0, 150);
    await answerAllAsync(source);
    cache.request(200, 350);
    await answerAllAsync(source);

    expect(source.describeReads()).toEqual(["0-50", "50-100", "100-150", "950-1000", "400-450", "200-250", "250-300", "300-350"]);
    expect([cache.itemAt(990), cache.itemAt(400), cache.itemAt(991), cache.itemAt(0)]).toEqual(["item 990", "item 400", undefined, undefined]);
  });

  it("does not read the page of a kept row beyond the end of its source, or one whose read failed", async () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    cache.keep(400);
    cache.request(0, 50);
    cache.keep(80);
    cache.request(0, 50);
    await source.readAt(1).refuseAsync("gone");

    cache.request(0, 50);

    expect(source.describeReads()).toEqual(["0-50", "50-100"]);
  });

  it("takes a swapped item for a row it holds, in or out of the request, at once, without a read, and keeps the row placed", async () => {
    const source = new KeyedVirtualListSourceFixture(100);
    const cache = createCache(source);
    cache.request(0, 50);
    await answerAllAsync(source);
    cache.placeAll();
    cache.request(50, 100);
    await answerAllAsync(source);
    const revision = cache.revision();

    source.reportSwapped(5, "item 5 short");
    source.reportSwapped(60, "item 60 short");
    const swapped = [cache.itemAt(5), cache.isPlaced(5), cache.itemAt(60), cache.revision() - revision];
    cache.request(0, 50);

    expect([swapped, cache.itemAt(5), source.describeReads()]).toEqual([["item 5 short", true, "item 60 short", 2], "item 5 short", ["0-50", "50-100"]]);
  });

  it("ignores a swapped item whose row was removed or replaced meanwhile, or that it doesn't hold", async () => {
    const source = new KeyedVirtualListSourceFixture(200);
    const cache = createCache(source);
    cache.request(0, 100);
    await answerAllAsync(source);
    source.reportRemoved(5, 1);
    await answerAllAsync(source);
    source.reportUpdated(80, 1);
    await source.readAt(source.reads.length - 1).answerAsync(Array.from({ length: 50 }, (_, t) => `other ${t + 50}`));
    const revision = cache.revision();

    source.reportSwapped(4, "item 5 short");
    source.reportSwapped(80, "item 80 short");
    source.reportSwapped(150, "item 150 short");

    expect([cache.itemAt(4), cache.itemAt(80), cache.itemAt(150), cache.revision() - revision, errors]).toEqual(["item 4", "other 80", undefined, 0, []]);
  });

  it("keeps an item swapped while its page is read over the older one the read answers, for a row it held and one it didn't", async () => {
    const source = new KeyedVirtualListSourceFixture(100);
    const cache = createCache(source);
    cache.request(0, 100);
    await source.readAt(0).answerAsync();
    source.reportUpdated(5, 1);

    source.reportSwapped(6, "item 6 short");
    source.reportSwapped(60, "item 60 short");
    source.reportSwapped(61, "other 61 short");
    const held = [cache.itemAt(6), cache.itemAt(60)];
    await answerAllAsync(source);

    expect([held, cache.itemAt(6), cache.itemAt(60), cache.itemAt(61)]).toEqual([["item 6 short", undefined], "item 6 short", "item 60 short", "item 61"]);
    expect(source.describeReads()).toEqual(["0-50", "50-100", "0-50"]);
  });

  it("reads a row again that changes after its item was swapped while its page is read, and takes the new item", async () => {
    const source = new KeyedVirtualListSourceFixture(50);
    const cache = createCache(source);
    cache.request(0, 50);

    source.reportSwapped(5, "item 5 short");
    source.reportUpdated(5, 1);
    await source.readAt(0).answerAsync();
    await source.readAt(1).answerAsync(Array.from({ length: 50 }, (_, t) => `item ${t} changed`));

    expect([cache.itemAt(5), source.describeReads()]).toEqual(["item 5 changed", ["0-50", "0-50"]]);
  });

  it("stops its reads and no longer follows its source once disposed", () => {
    const source = new VirtualListSourceFixture(100);
    const cache = createCache(source);
    cache.request(0, 50);
    const revision = cache.revision();

    cache.dispose();
    source.reportInserted(0, 1);

    expect([source.readAt(0).abort.aborted, cache.revision(), time.timerCount]).toEqual([true, revision, 0]);
  });
});
