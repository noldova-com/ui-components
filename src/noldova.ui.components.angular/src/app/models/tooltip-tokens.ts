/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { InjectionToken, type Signal } from "@angular/core";

import type { IPopupTrigger } from "../interfaces/i-popup-trigger.js";
import { DomResources } from "../../dom-resources.js";
import type { OverlaySide } from "./overlay-side.js";
import { TooltipTokensResources } from "./tooltip-tokens.resources.js";

export class TooltipTokens {
  public static readonly restDelay: InjectionToken<number> =
    new InjectionToken<number>(TooltipTokensResources.tooltipRestDelayToken, { providedIn: "root", factory: () => DomResources.tooltipRestDelay });
  // Each trigger of a popup or menu provides itself on its host, so a tooltip on the same host stays hidden while one is open (#715);
  // null for a row that opens a submenu, whose tooltip stays.
  public static readonly popupTriggers: InjectionToken<readonly (IPopupTrigger | null)[]> =
    new InjectionToken<readonly (IPopupTrigger | null)[]>(TooltipTokensResources.tooltipPopupTriggersToken);
  // The side a row's submenu stands on, which the row's trigger provides on its host; null for a trigger outside a menu.
  public static readonly submenuSide: InjectionToken<Signal<OverlaySide> | null> = new InjectionToken<Signal<OverlaySide> | null>(TooltipTokensResources.tooltipSubmenuSideToken);
  // The side of its area that a tooltip leaves free, so it never covers what stands there (#765).
  public static readonly avoidedSide: InjectionToken<Signal<OverlaySide> | null> = new InjectionToken<Signal<OverlaySide> | null>(TooltipTokensResources.tooltipAvoidedSideToken);
}
