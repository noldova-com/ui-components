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

  it("is due while a part waits to be measured", () => {
    const measures = new DrawnMeasures();
    const before = measures.isDue();
    measures.add(() => () => false);
    const waiting = measures.isDue();
    measures.measure();

    expect([before, waiting, measures.isDue()]).toEqual([false, true, false]);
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
