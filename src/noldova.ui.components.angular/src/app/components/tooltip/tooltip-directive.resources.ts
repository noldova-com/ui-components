/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class TooltipDirectiveResources {
  public static readonly tooltipHideDelay: number = 0;
  public static readonly tooltipCrossingDelay: number = 300;
  public static readonly tooltipPaneClass: string = "nol-tooltip-pane";
  public static readonly tooltipTextInput: string = "text";
  public static readonly tooltipDescriptionInput: string = "description";
  public static readonly tooltipSpacePattern: RegExp = /\s+/gu;
  // What carries a word on, a hyphen or an apostrophe too.
  public static readonly tooltipWordPattern: RegExp = /^[\p{L}\p{N}\p{M}_'\u2019-]/u;
  public static readonly tooltipNameChanges: MutationObserverInit = { attributes: true, attributeFilter: ["aria-label", "aria-labelledby", "aria-hidden"], characterData: true, childList: true, subtree: true };
  public static readonly tooltipNameSensitivity: Intl.CollatorOptions["sensitivity"] = "accent";
  public static readonly ariaLabelAttribute: string = "aria-label";
  public static readonly ariaLabelledByAttribute: string = "aria-labelledby";
  public static readonly embeddedPageSelector: string = "iframe, webview, object, embed";
  public static readonly coverElement: "div" = "div";
  public static readonly truncationSelector: string = "[data-truncates]";
  public static readonly keyboardFocusedSelector: string = ":focus-visible";

  public static formatCoverStyle(part: DOMRectReadOnly): string {
    return `position: fixed; left: ${part.left}px; top: ${part.top}px; width: ${part.width}px; height: ${part.height}px; pointer-events: auto;`;
  }
}
