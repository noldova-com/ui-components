/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MessagePart } from "./message-part.js";

export class MessageShownPart {
  public readonly element: Element;
  public readonly part: MessagePart;
  public readonly afterLine: boolean;

  public constructor(element: Element, part: MessagePart, afterLine: boolean) {
    this.element = element;
    this.part = part;
    this.afterLine = afterLine;
  }
}
