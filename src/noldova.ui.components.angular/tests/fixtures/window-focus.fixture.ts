/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IWindowFocus } from "../../src/app/interfaces/i-window-focus";

export class WindowFocusFixture implements IWindowFocus {
  public isFocused: boolean = true;

  public hasFocus(): boolean {
    return this.isFocused;
  }
}
