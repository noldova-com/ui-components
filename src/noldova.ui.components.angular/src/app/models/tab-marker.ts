/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TabMarkerPlacement } from "../enums/tab-marker-placement.js";
import { TabMarkerTone } from "../enums/tab-marker-tone.js";
import type { IconName } from "./icon-name.js";

export class TabMarker {
  public readonly glyph: IconName | null;
  public readonly label: string;
  public readonly tone: TabMarkerTone;
  public readonly placement: TabMarkerPlacement;

  public constructor(glyph: IconName | null, label: string, tone: TabMarkerTone = TabMarkerTone.Accent, placement: TabMarkerPlacement = TabMarkerPlacement.Start) {
    this.glyph = glyph;
    this.label = label;
    this.tone = tone;
    this.placement = placement;
  }
}
