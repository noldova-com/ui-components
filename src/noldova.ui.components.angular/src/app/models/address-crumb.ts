/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { AddressCrumbKind } from "../enums/address-crumb-kind.js";
import type { AddressSegment } from "./address-segment.js";

export class AddressCrumb {
  public readonly kind: AddressCrumbKind;
  public readonly segment: AddressSegment | null;
  public readonly isCurrent: boolean;

  public constructor(kind: AddressCrumbKind, segment: AddressSegment | null, isCurrent: boolean = false) {
    this.kind = kind;
    this.segment = segment;
    this.isCurrent = isCurrent;
  }

  public static of(segments: readonly AddressSegment[], folded: number): readonly AddressCrumb[] {
    const more = folded > 0 ? [new AddressCrumb(AddressCrumbKind.More, null)] : [];
    return [...more, ...segments.flatMap((segment, index) => {
      if (index < folded - 1)
        return [];
      const chevron = new AddressCrumb(AddressCrumbKind.Chevron, segment);
      if (index === folded - 1)
        return [chevron];
      const shown = new AddressCrumb(AddressCrumbKind.Segment, segment, index === segments.length - 1);
      return index === segments.length - 1 ? [shown] : [shown, chevron];
    })];
  }
}
