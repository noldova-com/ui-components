/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class MarkdownLightElement {
  public readonly name: string;
  public readonly style: string;

  public constructor(name: string, style: string = String.empty) {
    this.name = name;
    this.style = style;
  }
}
