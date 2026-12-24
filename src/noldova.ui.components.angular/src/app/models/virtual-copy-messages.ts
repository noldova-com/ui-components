/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { VirtualCopyMessagesResources } from "./virtual-copy-messages.resources.js";

// What a virtual list says when it can't copy the whole selection.
export class VirtualCopyMessages {
  public readonly loading: string;
  public readonly failed: string;
  public readonly tooMany: string;

  public constructor(loading: string = VirtualCopyMessagesResources.virtualCopyLoading, failed: string = VirtualCopyMessagesResources.virtualCopyFailed,
    tooMany: string = VirtualCopyMessagesResources.virtualCopyTooMany) {
    this.loading = loading;
    this.failed = failed;
    this.tooMany = tooMany;
  }
}
