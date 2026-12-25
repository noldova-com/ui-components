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
});
