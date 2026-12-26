/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Resources } from "../../resources.js";

export class LayerFocusResources {
  public static readonly lostEvents: readonly ("blur" | "focusout")[] = [Resources.blurEvent, "focusout"];
}
