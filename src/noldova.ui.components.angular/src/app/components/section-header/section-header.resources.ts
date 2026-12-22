/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "../../models/icon-name.js";

export class SectionHeaderResources {
  public static readonly sectionHeaderLevel: number = 3;
  public static readonly sectionHeaderCaretGlyph: IconName = "keyboard_arrow_down";
  public static readonly sectionHeaderCountPattern: RegExp = /^(?=.*\p{Nd})[\p{Nd}\p{P}\p{S}\s]+$/u;
}
