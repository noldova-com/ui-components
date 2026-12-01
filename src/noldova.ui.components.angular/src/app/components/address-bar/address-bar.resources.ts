/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "../../models/icon-name.js";

export class AddressBarResources {
  public static readonly addressBarListIdSuffix: string = "-list";
  public static readonly addressBarMessageIdSuffix: string = "-message";
  public static readonly addressSeparators: readonly string[] = ["/", "\\"];
  public static readonly addressSegmentGlyph: IconName = "folder";
  public static readonly addressChevronGlyph: IconName = "chevron_right";
  public static readonly addressMoreGlyph: IconName = "more_horiz";
  public static readonly addressHistoryGlyph: IconName = "history";
  public static readonly addressSuggestionGlyph: IconName = "folder";
  public static readonly addressHistoryClosedGlyph: IconName = "keyboard_arrow_down";
  public static readonly addressHistoryOpenGlyph: IconName = "keyboard_arrow_up";
  public static readonly addressBrowseGlyph: IconName = "folder_open";
  public static readonly addressMoreLabel: string = "Show hidden locations";
  public static readonly addressMoreMenuLabel: string = "Hidden locations";
  public static readonly addressHistoryLabel: string = "Recent locations";
  public static readonly addressBrowseLabel: string = "Browse";
  public static readonly addressRecentGroup: string = "Recent";
  public static readonly addressNoHistory: string = "No recent locations";
  public static readonly addressLoading: string = "Loading";
  public static readonly addressNoChildren: string = "Empty";
  public static readonly addressListLabel: string = "Locations";
  public static readonly addressRightKey: string = "ArrowRight";
  public static readonly addressLeftKey: string = "ArrowLeft";
  public static readonly addressDeleteKey: string = "Delete";
  public static readonly rovingSelector: string = "[data-nol-roving=\"true\"]";
  public static readonly crumbSelector: string = ":scope > button";
  public static readonly measureSegmentSelector: string = ".nol-address-bar-segment";
  public static readonly measureChevronSelector: string = ".nol-address-bar-chevron";
  public static readonly measureMoreSelector: string = ".nol-address-bar-measure-more";
  public static readonly measureEndSelector: string = ".nol-address-bar-measure-end";

  public static formatAddressBarIdPrefix(count: number): string {
    return `nol-address-bar-${count}`;
  }
  public static formatAddressChildrenLabel(label: string): string {
    return `Inside ${label}`;
  }
}
