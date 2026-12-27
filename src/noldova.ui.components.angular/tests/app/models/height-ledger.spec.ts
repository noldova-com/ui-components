/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListException } from "../../../src/app/exceptions/virtual-list.exception";
import { HeightLedger } from "../../../src/app/models/height-ledger";
import { VirtualListAnchor } from "../../../src/app/models/virtual-list-anchor";
import { VirtualRange } from "../../../src/app/models/virtual-range";

describe("HeightLedger", () => {
  it("starts every row at the estimate, adds up their offsets and finds the row under any position", () => {
    const ledger = new HeightLedger(4, 100);

    expect([ledger.count, ledger.total, ledger.offsetOf(2), ledger.heightOf(1)]).toEqual([4, 400, 200, 100]);
    expect([-5, 0, 99, 100, 250, 399, 400, 1000].map(t => ledger.indexAt(t))).toEqual([0, 0, 0, 1, 2, 3, 3, 3]);
  });

  it("measures rows, telling a real change from a repeated height, and adds up offsets again from the lowest change", () => {
    const ledger = new HeightLedger(4, 100);

    expect(ledger.measure(3, 10)).toBe(true);
    expect([ledger.offsetOf(3), ledger.total]).toEqual([300, 310]);
    expect(ledger.measure(1, 50)).toBe(true);
    expect(ledger.measure(1, 50)).toBe(false);
    expect([ledger.offsetOf(1), ledger.offsetOf(2), ledger.offsetOf(3), ledger.total]).toEqual([100, 150, 250, 260]);
    expect(ledger.measure(0, 20)).toBe(true);
    expect([ledger.offsetOf(2), ledger.total, ledger.heightOf(0), ledger.heightOf(2)]).toEqual([70, 180, 20, 100]);
    expect([69, 70, 169, 170].map(t => ledger.indexAt(t))).toEqual([1, 2, 2, 3]);
  });

  it("gives the rows within a margin around the view with the space above and below them, and nothing for an empty list", () => {
    const ledger = new HeightLedger(10, 100);

    expect(ledger.rangeFor(450, 200, 100)).toEqual(new VirtualRange(3, 8, 300, 200));
    expect(ledger.rangeFor(0, 250, 600)).toEqual(new VirtualRange(0, 9, 0, 100));
    expect(ledger.rangeFor(900, 100, 600)).toEqual(new VirtualRange(3, 10, 300, 0));
    expect(new HeightLedger(0, 100).rangeFor(0, 500, 600)).toBe(VirtualRange.empty);
  });

  it("renders further over rows not yet measured, as far as rows of the measured rows' mean height fill the view and its margins", () => {
    const ledger = new HeightLedger(100, 100);
    const unmeasured = [ledger.rangeFor(1500, 10, 50), ledger.renderRangeFor(1500, 10, 50)];
    for (let index = 15; index < 20; index++)
      ledger.measure(index, 10);

    expect(unmeasured).toEqual([new VirtualRange(14, 16, 1400, 8400), new VirtualRange(14, 16, 1400, 8400)]);
    expect([ledger.rangeFor(1500, 10, 50), ledger.renderRangeFor(1500, 10, 50)]).toEqual([new VirtualRange(14, 21, 1400, 7900), new VirtualRange(10, 21, 1000, 7900)]);
    expect(new HeightLedger(0, 100).renderRangeFor(0, 500, 600)).toBe(VirtualRange.empty);
  });

  it("renders past every row known to be hidden at once, on both sides and right at the end of its reach, and no hidden row past one that takes space", () => {
    const ledger = new HeightLedger(1000, 100);
    const isHidden = (index: number): boolean => index % 100 !== 99;
    for (let index = 450; index < 550; index++)
      ledger.measure(index, isHidden(index) ? 0 : 60);
    const top = ledger.offsetOf(499);
    const atEdge = ledger.renderRangeFor(top, 60, 0, 0, isHidden);
    const before = ledger.renderRangeFor(top, 60, 1, 0, isHidden);
    const within = ledger.renderRangeFor(top, 50, 0, 0, isHidden);

    expect([atEdge.start, atEdge.end, before.start, before.end, within.start, within.end]).toEqual([499, 599, 399, 599, 499, 500]);
    expect(ledger.renderRangeFor(top, 60, 0).end).toBe(551);
  });

  it("counts a row known to be shown as the measured rows that take space, not as the mean the hidden ones lower, also once some are removed or change", () => {
    const ledger = new HeightLedger(1000, 100);
    const isHidden = (index: number): boolean => index % 10 !== 9;
    ledger.measure(0, 0);
    const estimated = ledger.renderRangeFor(0, 60, 0, 300, isHidden).end;
    for (let index = 1; index < 500; index++)
      ledger.measure(index, isHidden(index) ? 0 : 60);
    const ends = [ledger.renderRangeFor(ledger.offsetOf(499), 60, 0, 300, isHidden).end];
    ledger.measure(9, 0);
    ends.push(ledger.renderRangeFor(ledger.offsetOf(499), 60, 0, 300, isHidden).end);
    ledger.remove(10, 10);
    ends.push(ledger.renderRangeFor(ledger.offsetOf(489), 60, 0, 300, isHidden).end);

    expect([estimated, ends]).toEqual([40, [559, 559, 549]]);
  });

  it("expects the estimate of a row until one that takes space is measured, then their mean, and a measured row's own height", () => {
    const ledger = new HeightLedger(4, 100);
    ledger.measure(0, 0);
    const estimated = ledger.expectedOf(3);
    ledger.measure(1, 30);
    ledger.measure(2, 50);

    expect([estimated, ledger.expectedOf(0), ledger.expectedOf(1), ledger.expectedOf(3)]).toEqual([100, 0, 30, 40]);
  });

  it("reaches past hidden rows by the estimate while no measured row takes space", () => {
    const ledger = new HeightLedger(1000, 100);
    ledger.measure(998, 0);
    ledger.measure(999, 0);

    const range = ledger.renderRangeFor(ledger.total - 300, 300, 400, 400, () => null, true);
    expect([range.start, range.end]).toEqual([991, 1000]);
  });

  it("fills a view held at the end of the rows from that end, by the measured rows' mean height", () => {
    const ledger = new HeightLedger(100, 100);
    ledger.measure(99, 20);
    const top = ledger.total - 100;

    expect([ledger.renderRangeFor(top, 100, 0), ledger.renderRangeFor(top, 100, 0, 0, () => null, true)].map(t => [t.start, t.end])).toEqual([[98, 100], [95, 100]]);
  });

  it("takes a margin of its own for each side of the view, over measured rows and over rows not yet measured", () => {
    const ledger = new HeightLedger(100, 100);
    const unmeasured = [ledger.rangeFor(1500, 100, 100, 450), ledger.renderRangeFor(1500, 100, 450, 100)];
    for (let index = 5; index < 25; index++)
      ledger.measure(index, 50);
    const measured = [ledger.renderRangeFor(1000, 100, 100, 250), ledger.renderRangeFor(1000, 100, 250, 100)];

    expect(unmeasured).toEqual([new VirtualRange(14, 21, 1400, 7900), new VirtualRange(10, 18, 1000, 8200)]);
    expect(measured).toEqual([new VirtualRange(13, 23, 900, 7600), new VirtualRange(10, 20, 750, 7750)]);
  });

  it("renders every row before the range from the start when one of them isn't measured and they lie within the margin of the start", () => {
    const ledger = new HeightLedger(100, 8);
    for (let index = 1; index <= 40; index++)
      ledger.measure(index, 30);
    const unmeasured = ledger.renderRangeFor(608, 300, 600);
    ledger.measure(0, 30);
    const measured = ledger.renderRangeFor(630, 300, 600);

    expect([unmeasured.start, unmeasured.top, measured.start, measured.top]).toEqual([0, 0, 1, 30]);
  });

  it("gives no negative space below the rows when fractional heights add up differently in the total and the offsets", () => {
    const ledger = new HeightLedger(2, 1);
    ledger.measure(0, 0.2);
    ledger.measure(1, 0.1);

    expect([ledger.offsetOf(2) > ledger.total, ledger.rangeFor(0, 100, 0).bottom]).toEqual([true, 0]);
  });

  it("anchors to the row under a position and finds that place again after rows above it change, are inserted or removed", () => {
    const ledger = new HeightLedger(10, 100);
    const anchor = ledger.anchorAt(250);

    expect(anchor).toEqual(new VirtualListAnchor(2, 50));
    ledger.measure(0, 300);
    expect(ledger.topOf(anchor)).toBe(450);
    ledger.insert(0, 2);
    expect(ledger.topOf(anchor.afterInsert(0, 2))).toBe(650);
    ledger.remove(0, 3);
    expect(ledger.topOf(anchor.afterInsert(0, 2).afterRemove(0, 3))).toBe(150);
    expect(ledger.topOf(new VirtualListAnchor(40, 10))).toBe(ledger.total + 10);
    expect(new HeightLedger(0, 100).anchorAt(80)).toEqual(new VirtualListAnchor(0, 0));
  });

  it("inserts rows at the estimate and removes rows, keeping the measured heights of the rest", () => {
    const ledger = new HeightLedger(3, 100);
    ledger.measure(0, 10);
    ledger.measure(2, 30);

    expect(ledger.total).toBe(140);
    ledger.insert(1, 2);
    expect([0, 1, 2, 3, 4].map(t => ledger.heightOf(t))).toEqual([10, 100, 100, 100, 30]);
    expect([ledger.count, ledger.total, ledger.offsetOf(4)]).toEqual([5, 340, 310]);
    ledger.remove(0, 2);
    expect([ledger.count, ledger.total, ledger.heightOf(2)]).toEqual([3, 230, 30]);
    ledger.insert(3, 1);
    expect([ledger.count, ledger.total, ledger.offsetOf(3)]).toEqual([4, 330, 230]);
    ledger.remove(3, 1);
    expect([ledger.count, ledger.total]).toEqual([3, 230]);
  });

  it("keeps a list of 100,000 rows and follows the height of its last row as it grows", () => {
    const ledger = new HeightLedger(100_000, 120);

    expect(ledger.total).toBe(12_000_000);
    for (let height = 121; height <= 130; height++)
      ledger.measure(99_999, height);
    expect([ledger.total, ledger.indexAt(11_999_999), ledger.indexAt(6_000_000)]).toEqual([12_000_010, 99_999, 50_000]);
  });

  it("tells whether every row of a run has measured, a measure as tall as the estimate included, within the list and for an empty run", () => {
    const ledger = new HeightLedger(5, 100);
    ledger.measure(1, 40);
    ledger.measure(2, 100);
    ledger.measure(4, 60);

    expect([ledger.isMeasured(1, 3), ledger.isMeasured(1, 4), ledger.isMeasured(4, 9), ledger.isMeasured(-2, 1), ledger.isMeasured(3, 3)])
      .toEqual([true, false, true, false, true]);
  });

  it("ignores a measure of a row outside the list and refuses a height that is not a number of pixels of 0 or more", () => {
    const ledger = new HeightLedger(3, 100);

    expect([-1, 3, 1.5].map(t => ledger.measure(t, 40))).toEqual([false, false, false]);
    expect([ledger.count, ledger.total]).toEqual([3, 300]);
    for (const height of [Number.NaN, Number.POSITIVE_INFINITY, -1])
      expect(() => ledger.measure(0, height)).toThrow(new VirtualListException(`A row's height must be a number of pixels of 0 or more, not ${height}.`));
    expect([ledger.measure(0, 0), ledger.total, ledger.offsetOf(-1), ledger.offsetOf(9), ledger.heightOf(9)]).toEqual([true, 200, 0, 200, 100]);
  });

  it("keeps the total's part of a pixel in a row not measured yet, until that row is measured, also as other rows come or go", () => {
    const ledger = new HeightLedger(5, 100);
    ledger.measure(4, 40.25);
    ledger.measure(3, 40.5);
    ledger.level(2, 0.25);
    const kept = [ledger.total, ledger.heightOf(2), ledger.offsetOf(3)];
    ledger.measure(2, 60);
    const measured = [ledger.total, ledger.offsetOf(3)];
    ledger.level(1, 0.25);
    ledger.level(0, 0);
    const moved = [ledger.total, ledger.offsetOf(1), ledger.offsetOf(2)];
    ledger.insert(5, 1);
    const added = [ledger.total, ledger.offsetOf(1)];
    ledger.level(0, 0);
    ledger.remove(5, 1);

    expect([kept, measured, moved, added, [ledger.total, ledger.offsetOf(1)]])
      .toEqual([[380.25, 99.5, 299.5], [340.75, 260], [341, 100.25, 200.25], [441, 100.25], [341, 100.25]]);
  });

  it("keeps the part with its row as rows come or go before it, and drops it with that row", () => {
    const ledger = new HeightLedger(4, 100);
    ledger.measure(3, 40.25);
    ledger.level(2, 0);
    const placesOf = (): readonly number[] => [ledger.total, ledger.heightOf(1), ledger.heightOf(2), ledger.heightOf(4)];
    const kept = placesOf();
    ledger.insert(2, 2);
    const moved = placesOf();
    ledger.remove(0, 2);
    const back = placesOf();
    ledger.remove(2, 1);

    expect([kept, moved, back, placesOf()]).toEqual([[340, 100, 99.75, 100], [540, 100, 100, 99.75], [340, 100, 99.75, 100], [240.25, 100, 40.25, 100]]);
  });

  it("keeps the total's part of a pixel in the last row not measured before measured ones, and above the first row when all are measured", () => {
    const ledger = new HeightLedger(4, 100);
    ledger.measure(1, 0);
    ledger.measure(2, 0);
    ledger.measure(3, 40.25);
    ledger.level(2, 0);
    const before = [ledger.total, ledger.heightOf(0), ledger.heightOf(2)];
    ledger.measure(0, 60);
    ledger.level(2, 0);

    expect([before, [ledger.total, ledger.offsetOf(0), ledger.heightOf(0)]]).toEqual([[140, 99.75, 0], [101, 0.75, 60]]);
  });

  it("keeps the total's part of a pixel in a space above the first row, until it is leveled again or every row goes", () => {
    const ledger = new HeightLedger(2, 100);
    ledger.measure(0, 40.25);
    ledger.measure(1, 60);
    const placesOf = (): readonly number[] => [ledger.total, ledger.offsetOf(0), ledger.offsetOf(1), ledger.heightOf(0)];
    ledger.level(-1, 0);
    const kept = placesOf();
    ledger.measure(0, 40.5);
    const measured = placesOf();
    ledger.level(-1, -0.25);
    const again = placesOf();
    ledger.insert(2, 1);
    const added = placesOf();
    ledger.remove(0, 3);

    expect([kept, measured, again, added, [ledger.total, ledger.offsetOf(0)]])
      .toEqual([[101, 0.75, 41, 40.25], [101.25, 0.75, 41.25, 40.5], [100.75, 0.25, 40.75, 40.5], [200.75, 0.25, 40.75, 40.5], [0, 0]]);
  });

  it("agrees with a plain list of heights through any mix of measures, inserts and removals", () => {
    const ledger = new HeightLedger(40, 30);
    const heights = Array.from({ length: 40 }, () => 30);
    let seed = 7;
    const next = (limit: number): number => {
      seed = seed * 48_271 % 2_147_483_647;
      return seed % limit;
    };
    const offsetOf = (index: number): number => heights.slice(0, index).reduce((sum, t) => sum + t, 0);
    const indexAt = (position: number): number => Math.max(0, heights.findLastIndex((_, t) => offsetOf(t) <= position));

    for (let step = 0; step < 400; step++) {
      const kind = next(3);
      if (kind === 0 && heights.length > 0) {
        const index = next(heights.length);
        const height = next(90);
        ledger.measure(index, height);
        heights[index] = height;
      }
      else if (kind === 1) {
        const at = next(heights.length + 1);
        const count = 1 + next(5);
        ledger.insert(at, count);
        heights.splice(at, 0, ...Array.from({ length: count }, () => 30));
      }
      else if (heights.length > 0) {
        const at = next(heights.length);
        const count = 1 + next(Math.min(5, heights.length - at));
        ledger.remove(at, count);
        heights.splice(at, count);
      }
      const position = next(offsetOf(heights.length) + 50);
      const index = next(heights.length + 1);
      expect([ledger.count, ledger.total, ledger.offsetOf(index), ledger.indexAt(position)]).toEqual([heights.length, offsetOf(heights.length), offsetOf(index), indexAt(position)]);
    }
  });
});
