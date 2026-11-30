/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { INativeElementHolder } from "./interfaces/i-native-element-holder";

export class NativeElementHolderFixture implements INativeElementHolder {
  public readonly nativeElement: unknown;

  public constructor(nativeElement: unknown) {
    this.nativeElement = nativeElement;
  }
}
