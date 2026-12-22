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
        return () => calls.push(`write ${part}`);
      });

    measures.measure();
    measures.measure();

    expect(calls).toEqual(["read one", "read two", "write one", "write two"]);
  });
});
