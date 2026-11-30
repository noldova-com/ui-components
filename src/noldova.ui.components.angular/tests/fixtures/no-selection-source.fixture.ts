/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ISelectionSource } from "../../src/app/interfaces/i-selection-source";

export class NoSelectionSourceFixture implements ISelectionSource {
  public getSelection(): null {
    return null;
  }
}
