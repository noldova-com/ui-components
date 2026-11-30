/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IEditCommands } from "../../src/app/interfaces/i-edit-commands";

export class FailingEditCommandsFixture implements IEditCommands {
  public execCommand(): boolean {
    return false;
  }
}
