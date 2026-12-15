/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class ThemePainterResources {
  public static readonly shapes: ReadonlyMap<string, readonly string[]> = new Map([["tab", ["pill"]]]);
  public static readonly colorSchemeProperty: string = "color-scheme";
  public static readonly scopeClass: string = "nol-theme-scope";
  public static readonly listSeparator: RegExp = /\s/u;
  public static readonly kitVariable: RegExp = /var\(\s*--nol-([a-z0-9-]+)/gu;
  public static readonly grownSizes: readonly string[] = [
    "text-panel", "text-label", "text-small", "text-title", "text-heading", "text-avatar-byline", "text-display", "line-panel",
    "line-title", "line-label", "line-tooltip", "line-heading", "pointer-target", "icon-button-target", "message-block-gap",
    "message-sender-gap"
  ];
  public static readonly unsetValue: string = "initial";
}
