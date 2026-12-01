/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import { ArgumentException } from "@noldova/context.exceptions";

import { AddressSegmentResources } from "./address-segment.resources.js";
import type { IconName } from "./icon-name.js";

export class AddressSegment {
  public readonly label: string;
  public readonly path: string;
  public readonly icon: IconName | null;

  public constructor(label: string, path: string, icon: IconName | null = null) {
    ArgumentException.throwIfNullOrWhitespace(label, AddressSegmentResources.addressLabelParameter);
    ArgumentException.throwIfNullOrWhitespace(path, AddressSegmentResources.addressPathParameter);

    this.label = label;
    this.path = path;
    this.icon = icon;
  }
}
