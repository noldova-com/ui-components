/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { FieldKerningResources } from "./field-kerning.resources.js";
import { UnbrokenRun } from "./unbroken-run.js";
import { UnbrokenRunResources } from "./unbroken-run.resources.js";

// Draws a field on several lines without kerning while it holds a long run without a space, which the browser would measure again for each line at every letter typed.
export class FieldKerning {
  private readonly field: HTMLTextAreaElement;
  private isOff: boolean = false;
  private isExpected: boolean = false;
  private hasHadRun: boolean = false;

  public constructor(field: HTMLTextAreaElement) {
    this.field = field;
  }

  // Before the field takes a paste, or an undo that may bring a run back: laying it out once with kerning is slow already.
  // The field may still take less of it or nothing, with no event then, so when this returns true, the owner follows the text once more after the next render.
  public expect(event: InputEvent): boolean {
    const isDue = FieldKerningResources.kerningUndoInputs.has(event.inputType) ? this.hasHadRun : UnbrokenRun.isIn(event.data ?? String.empty);
    if (!isDue || !this.turn(true))
      return false;
    this.isExpected = true;
    return true;
  }

  public follow(text: string): boolean {
    const isKnown = this.isOff && !this.isExpected;
    const isOff = UnbrokenRun.isIn(text, isKnown ? UnbrokenRunResources.unbrokenReturnLength : UnbrokenRunResources.unbrokenLength);
    this.isExpected = false;
    this.hasHadRun ||= isOff;
    return this.turn(isOff);
  }

  private turn(isOff: boolean): boolean {
    if (isOff === this.isOff)
      return false;
    this.isOff = isOff;
    if (isOff)
      this.field.style.setProperty(FieldKerningResources.kerningProperty, FieldKerningResources.kerningOff);
    else
      this.field.style.removeProperty(FieldKerningResources.kerningProperty);
    return true;
  }
}
