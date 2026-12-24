/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MessagePart } from "./message-part.js";
import type { MessagePartEdges } from "./message-part-edges.js";

export class MessageShownPart {
  public readonly element: Element;
  public readonly part: MessagePart;
  public readonly edges: MessagePartEdges;
  public readonly afterLine: boolean;

  public constructor(element: Element, part: MessagePart, edges: MessagePartEdges, afterLine: boolean) {
    this.element = element;
    this.part = part;
    this.edges = edges;
    this.afterLine = afterLine;
  }
}
