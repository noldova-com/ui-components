/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ClipboardWriter } from "@noldova/ui.components.angular/code-block";

export class BrowserClipboardWriter extends ClipboardWriter {
  public async writeTextAsync(text: string): Promise<boolean> {
    await navigator.clipboard.writeText(text);
    return true;
  }
}
