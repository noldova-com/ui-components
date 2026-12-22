/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { InjectionToken } from "@angular/core";

import type { IPopupTrigger } from "../interfaces/i-popup-trigger.js";
import { DomResources } from "../../dom-resources.js";
import { TooltipTokensResources } from "./tooltip-tokens.resources.js";

export class TooltipTokens {
  public static readonly restDelay: InjectionToken<number> =
    new InjectionToken<number>(TooltipTokensResources.tooltipRestDelayToken, { providedIn: "root", factory: () => DomResources.tooltipRestDelay });
  // Each trigger of a popup or menu provides itself on its host, so a tooltip on the same host stays hidden while one is open (#715);
  // null for a row that opens a submenu, whose tooltip stays.
  public static readonly popupTriggers: InjectionToken<readonly (IPopupTrigger | null)[]> =
    new InjectionToken<readonly (IPopupTrigger | null)[]>(TooltipTokensResources.tooltipPopupTriggersToken);
}
