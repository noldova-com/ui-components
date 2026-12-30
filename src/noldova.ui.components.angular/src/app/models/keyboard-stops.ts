/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DomType } from "./dom-type.js";
import { ElementVisibility } from "./element-visibility.js";

// Which controls Tab stops at. A group of radio buttons is one stop: its checked one, or any of them while none is checked, and none of them once the
// focus is in the group, though each has a tabIndex of 0.
export class KeyboardStops {
  private static readonly DISABLED: string = ":disabled";
  private static readonly RADIO: string = "radio";
  private static readonly RADIOS: string = "input[type=\"radio\"]";

  public static has(element: HTMLElement, focused: Element): boolean {
    return element.tabIndex >= 0 && !element.matches(KeyboardStops.DISABLED) && ElementVisibility.isDrawn(element, true) && !KeyboardStops.isPassed(element, focused);
  }

  private static isPassed(element: HTMLElement, focused: Element): boolean {
    if (!KeyboardStops.isGrouped(element))
      return false;
    const group = [...element.ownerDocument.querySelectorAll<HTMLInputElement>(KeyboardStops.RADIOS)].filter(t => t.name === element.name && t.form === element.form);
    return group.some(t => t === focused || (t.checked && t !== element));
  }

  private static isGrouped(element: HTMLElement): element is HTMLInputElement {
    return DomType.is(element, HTMLInputElement) && element.type === KeyboardStops.RADIO && !String.isNullOrEmpty(element.name);
  }
}
