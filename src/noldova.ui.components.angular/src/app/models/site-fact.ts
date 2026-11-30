/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { IconName } from "./icon-name.js";

// A line of a repository card, after its glyph.
export class SiteFact {
  public readonly glyph: IconName;
  public readonly text: string;

  public constructor(glyph: IconName, text: string) {
    this.glyph = glyph;
    this.text = text;
  }
}
