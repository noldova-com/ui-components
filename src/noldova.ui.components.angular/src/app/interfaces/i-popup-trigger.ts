/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OutputRef } from "@angular/core";

// What a tooltip's engine reads of a popup or menu trigger on the tooltip's own host.
export interface IPopupTrigger {
  readonly opened: OutputRef<void>;
  readonly isOpen: () => boolean;
}
