/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DropdownRadius } from "../../src/app/enums/dropdown-radius";
import type { Theme } from "../../src/app/models/theme";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";

// A dropdown radius look and the theme's radius token its frame takes.
export class RadiusLook {
  public static readonly all: readonly RadiusLook[] = [new RadiusLook(DropdownRadius.Medium, "radius-medium"),
    new RadiusLook(DropdownRadius.Small, "radius-small"), new RadiusLook(DropdownRadius.Large, "radius-large")];

  public readonly radius: DropdownRadius;
  public readonly frame: string;

  public constructor(radius: DropdownRadius, frame: string) {
    this.radius = radius;
    this.frame = frame;
  }

  // Expects the element's, or its pseudo-element's, top start corner to have the theme's radius token.
  public static expectRadius(element: Element, pseudo: string | null, theme: Theme, name: string): void {
    AppearanceFixture.expectLook(getComputedStyle(element, pseudo).borderTopLeftRadius, theme, name, "border-top-left-radius", "border-radius");
  }
}
