/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ITooltipPointerOwner } from "../../src/app/interfaces/i-tooltip-pointer-owner";
import type { PlacedBoxes } from "../../src/app/models/placed-boxes";

// Stands for the tooltip whose pointer TooltipPointer follows, and notes what it was told.
export class TooltipPointerRecordFixture implements ITooltipPointerOwner {
  private readonly notes: string[] = [];
  public placedBoxes: PlacedBoxes | null = null;

  public get told(): readonly string[] {
    return this.notes;
  }

  public keep(): void {
    this.notes.push("keep");
  }

  public lose(): void {
    this.notes.push("lose");
  }

  public loseUnlessBack(): void {
    this.notes.push("loseUnlessBack");
  }

  public pass(): void {
    this.notes.push("pass");
  }

  public release(): void {
    this.notes.push("release");
  }

  public press(): void {
    this.notes.push("press");
  }
}
