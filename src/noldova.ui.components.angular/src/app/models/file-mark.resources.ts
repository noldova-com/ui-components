/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "./icon-name.js";

export class FileMarkResources {
  public static readonly fileBadgePlainGlyph: IconName = "draft";
  public static readonly fileBadgeFolderGlyph: IconName = "folder";
  public static readonly fileBadgeTerminalGlyph: IconName = "terminal";
  public static readonly fileBadgeTextGlyph: IconName = "description";
  public static readonly fileBadgeTreeGlyph: IconName = "account_tree";
  public static readonly fileBadgeObjectGlyph: IconName = "data_object";
  public static readonly fileBadgeSettingsGlyph: IconName = "settings";
  public static readonly fileBadgeImageGlyph: IconName = "image";
  public static readonly fileBadgeLockGlyph: IconName = "lock";
  public static readonly fileBadgeTestHue: string = "orange";
  public static readonly testName: RegExp = /.\.(?:test|spec)$/u;
}
