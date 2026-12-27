/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DrawnMeasures } from "../../../src/app/models/drawn-measures";

describe("DrawnMeasures", () => {
  it("reads every waiting part before it writes any, and each once", () => {
    const calls: string[] = [];
    const measures = new DrawnMeasures();
    for (const part of ["one", "two"])
      measures.add(() => {
        calls.push(`read ${part}`);
        return () => {
          calls.push(`write ${part}`);
          return false;
        };
      });

    measures.measure();
    measures.measure();

    expect(calls).toEqual(["read one", "read two", "write one", "write two"]);
  });

  it("has a read due while a part that reads waits, and none for a part that only writes, whose write it still makes", () => {
    const writes: string[] = [];
    const measures = new DrawnMeasures();
    measures.addWrite(() => {
      writes.push("marks");
      return false;
    });
    const written = measures.isReadDue();
    measures.add(() => () => false);
    const waiting = measures.isReadDue();
    measures.measure();

    expect([written, waiting, measures.isReadDue()]).toEqual([false, true, false]);
    expect(writes).toEqual(["marks"]);
  });

  it("asks for another render once any write needs one, and still makes every write", () => {
    const writes: string[] = [];
    const measures = new DrawnMeasures();
    for (const part of ["still", "redrawn", "last"])
      measures.add(() => () => {
        writes.push(part);
        return part === "redrawn";
      });

    const asked = [measures.measure(), measures.measure()];

    expect(asked).toEqual([true, false]);
    expect(writes).toEqual(["still", "redrawn", "last"]);
  });

  it("reads a part that isn't laid out again after each redraw, until it is shown", () => {
    const calls: string[] = [];
    const measures = new DrawnMeasures();
    let left = 2;
    const redraw = (): boolean => {
      left--;
      if (left > 0)
        measures.add(() => redraw);
      return true;
    };
    measures.add(() => {
      calls.push(left > 0 ? "hidden" : "shown");
      return left > 0 ? null : (): boolean => false;
    });
    measures.add(() => redraw);

    const asked = [measures.measure(), measures.isReadDue(), measures.measure(), measures.measure(), measures.measure()];

    expect(asked).toEqual([true, true, true, false, false]);
    expect(calls).toEqual(["hidden", "hidden", "shown"]);
  });

  it("drops a part that isn't laid out once nothing is drawn again", () => {
    let reads = 0;
    const measures = new DrawnMeasures();
    measures.add(() => {
      reads++;
      return null;
    });

    const asked = [measures.measure(), measures.isReadDue(), measures.measure()];

    expect(asked).toEqual([false, false, false]);
    expect(reads).toBe(1);
  });
});
