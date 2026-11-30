/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */


import { CopyState } from "./app/enums/copy-state.js";
import type { IconName } from "./app/models/icon-name.js";

export class CopyResources {
  public static readonly copyGlyphs: Readonly<Record<CopyState, IconName>> = {
    [CopyState.Ready]: "content_copy",
    [CopyState.Copied]: "check",
    [CopyState.Failed]: "content_copy"
  };

  public static readonly copyLabels: Readonly<Record<CopyState, string>> = {
    [CopyState.Ready]: "Copy",
    [CopyState.Copied]: "Copied",
    [CopyState.Failed]: "Couldn't copy"
  };

  public static readonly copyFeedbackDuration: number = 1500;
}
