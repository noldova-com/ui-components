/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { AddressCrumbKind } from "../../../src/app/enums/address-crumb-kind";
import { AddressCrumb } from "../../../src/app/models/address-crumb";
import { AddressSegment } from "../../../src/app/models/address-segment";

describe("AddressCrumb", () => {
  const segments = ["D:", "Projects", "noldova", "src"].map(t => new AddressSegment(t, t));
  const shown = (folded: number): string[] => AddressCrumb.of(segments, folded).map(t => `${t.kind} ${t.segment?.label ?? "-"}${t.isCurrent ? " current" : String.empty}`);

  it("lists every segment with a chevron after each but the last, which is the current one, while none is folded", () => {
    expect(shown(0)).toEqual(["Segment D:", "Chevron D:", "Segment Projects", "Chevron Projects", "Segment noldova", "Chevron noldova", "Segment src current"]);
  });

  it("puts the folded segments behind More, followed by the last folded one's chevron", () => {
    expect(shown(2)).toEqual(["More -", "Chevron Projects", "Segment noldova", "Chevron noldova", "Segment src current"]);
    expect(shown(3)).toEqual(["More -", "Chevron noldova", "Segment src current"]);
    expect(AddressCrumb.of(segments, 1).filter(t => t.kind === AddressCrumbKind.More).length).toBe(1);
  });
});
