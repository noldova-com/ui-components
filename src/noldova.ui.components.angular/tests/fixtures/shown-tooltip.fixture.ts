/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DomFixture } from "./dom.fixture";

export class ShownTooltipFixture {
  private static readonly SELECTOR: string = ".cdk-overlay-container nol-tooltip";

  // The text of the tooltip the page shows, or undefined while it shows none.
  public static text(): string | undefined {
    return document.querySelector(ShownTooltipFixture.SELECTOR)?.textContent?.trim();
  }

  public static box(): DOMRect {
    return DomFixture.one(document, ShownTooltipFixture.SELECTOR).getBoundingClientRect();
  }

  // The space a tooltip keeps from what it stands beside, 0.5rem, in pixels.
  public static gap(): number {
    return parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.5;
  }
}
