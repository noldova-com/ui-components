/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "../../models/icon-name.js";

export class StepRowResources {
  public static readonly rowIdPrefix: string = "nol-step-row-";
  public static readonly arrowGlyph: IconName = "chevron_right";
  public static readonly lineBreak: string = "\n";
  public static readonly contents: string = "contents";
  public static readonly titleFloor: number = 3;
  public static readonly openSlack: number = 2;
}
