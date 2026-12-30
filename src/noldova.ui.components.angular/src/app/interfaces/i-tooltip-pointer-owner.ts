/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { PlacedBoxes } from "../models/placed-boxes.js";

// The tooltip whose pointer TooltipPointer follows, and what it does as the pointer goes.
export interface ITooltipPointerOwner {
  readonly placedBoxes: PlacedBoxes | null;
  keep(): void;
  lose(): void;
  pass(): void;
  loseUnlessBack(): void;
  release(target: EventTarget | null): void;
  press(): void;
}
