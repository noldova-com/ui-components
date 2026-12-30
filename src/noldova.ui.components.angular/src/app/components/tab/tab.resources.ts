/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "../../models/icon-name.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { TooltipDefaults } from "../../models/tooltip-defaults.js";
import { Resources } from "../../../resources.js";

export class TabResources {
  public static readonly tabTooltip: TooltipDefaults = new TooltipDefaults(OverlaySide.below, true);
  public static readonly previewDescription: string = "Preview";
  public static readonly tabWaitingGlyph: IconName = "pan_tool";
  public static readonly tabWaitingDescription: string = "waiting for your answer";
  public static readonly tabTitleFieldLabel: string = "Tab title";
  public static readonly tabImageGlyph: IconName = "public";
  public static readonly menuPaneSelector: string = `.${Resources.menuPaneClass}`;
  public static readonly lineBreaks: RegExp = /[\t-\r\u0085\u2028\u2029]+/gu;

  // A title on the one line that a tab and its field have, with the spaces inside it.
  public static formatLine(label: string): string {
    return label.replace(TabResources.lineBreaks, " ").trim();
  }

  public static formatBadged(label: string, badge: string): string {
    return `${label}, ${badge}`;
  }

  // The close button's name and tooltip with a marker in its place: what the marker means, then what the button does.
  public static formatMarkedClose(marker: string, close: string): string {
    return `${marker}. ${close}`;
  }
}
