/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { RenderedText } from "../../src/app/models/rendered-text";

export class RenderedTextHostFixture {
  public readonly root: HTMLElement = document.createElement("div");
  public readonly text: RenderedText;

  public constructor(html: string) {
    this.root.innerHTML = html;
    this.text = new RenderedText(this.root);
  }
}
