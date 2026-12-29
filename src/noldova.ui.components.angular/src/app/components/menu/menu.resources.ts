/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MenuResources {
  public static readonly mouseenterEvent: "mouseenter" = "mouseenter";
  public static readonly hoverSelector: string = ":hover";
  public static readonly menuSeparatorSelector: string = "nol-menu-separator";
  public static readonly menuSeparatorStrayClass: string = "nol-menu-separator-stray";
  public static readonly describedByAttribute: string = "aria-describedby";
  public static readonly menuLeftKey: string = "ArrowLeft";
  public static readonly menuRightKey: string = "ArrowRight";
  public static readonly noDisplay: string = "none";
  public static formatMenuMinWidth(rem: number): string {
    return `min(${rem}rem, calc(100cqw - var(--nol-space-4)))`;
  }
}
