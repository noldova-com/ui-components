/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ArgumentException } from "@noldova/context.exceptions";

import { AddressSegment } from "../../../src/app/models/address-segment";

describe("AddressSegment", () => {
  it("keeps its label, path and icon, with no icon unless given", () => {
    expect([new AddressSegment("D:", "D:\\", "hard_drive"), new AddressSegment("src", "D:\\src")].map(t => [t.label, t.path, t.icon]))
      .toEqual([["D:", "D:\\", "hard_drive"], ["src", "D:\\src", null]]);
  });

  it("takes a label and a path only when they are not blank, naming the one that is", () => {
    const named = (create: () => AddressSegment): string | null | undefined => {
      try {
        create();
        return null;
      } catch (error) {
        return error instanceof ArgumentException ? error.parameterName : "other";
      }
    };

    expect([named(() => new AddressSegment(" ", "D:\\")), named(() => new AddressSegment("D:", String.empty)), named(() => new AddressSegment("D:", "D:\\"))])
      .toEqual(["label", "path", null]);
  });
});
