/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ICanvasContexts } from "../../src/app/interfaces/i-canvas-contexts";

export class NoCanvasContextsFixture implements ICanvasContexts {
  public count: number = 0;

  public contextIn(): null {
    this.count++;
    return null;
  }
}
