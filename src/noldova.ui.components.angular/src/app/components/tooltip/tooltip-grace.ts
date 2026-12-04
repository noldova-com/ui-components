/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { PointerGraceArea } from "../../models/pointer-grace-area.js";
import { DomResources } from "../../../dom-resources.js";

// Watches the pointer once it has left a tooltip's anchor or its tooltip inside the area between them: reaching the other
// one keeps the tooltip, and leaving the area lets it hide.
export class TooltipGrace {
  private readonly document: Document;
  private readonly area: PointerGraceArea;
  private readonly toward: Element;
  private readonly reached: () => void;
  private readonly left: () => void;
  private readonly move: (moved: PointerEvent) => void = moved => {
    if (moved.target instanceof Node && this.toward.contains(moved.target))
      this.reached();
    else if (!this.area.contains(new DOMPoint(moved.clientX, moved.clientY)))
      this.left();
  };

  public constructor(document: Document, area: PointerGraceArea, toward: Element, reached: () => void, left: () => void) {
    this.document = document;
    this.area = area;
    this.toward = toward;
    this.reached = reached;
    this.left = left;
    this.document.addEventListener(DomResources.pointermoveEvent, this.move, { capture: true, passive: true });
  }

  public stop(): void {
    this.document.removeEventListener(DomResources.pointermoveEvent, this.move, { capture: true });
  }
}
