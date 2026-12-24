/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

// A row's whole text for a copy: plain, and as Markdown, which is the plain text when a row has no other.
export class VirtualRowCopy {
  public readonly text: string;
  public readonly markdown: string;

  public constructor(text: string, markdown: string = text) {
    this.text = text;
    this.markdown = markdown;
  }
}
