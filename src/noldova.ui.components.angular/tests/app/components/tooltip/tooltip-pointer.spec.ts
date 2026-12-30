/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TooltipPointer } from "../../../../src/app/components/tooltip/tooltip-pointer";
import { PlacedBoxes } from "../../../../src/app/models/placed-boxes";
import { TooltipPointerRecordFixture } from "../../../fixtures/tooltip-pointer-record.fixture";

describe("TooltipPointer", () => {
  it("follows no pointer while its tooltip has no place, follows it once it has one, and nothing after it stopped", () => {
    const host = document.body.appendChild(document.createElement("button"));
    const pane = document.body.appendChild(document.createElement("div"));
    const owner = new TooltipPointerRecordFixture();
    const pointer = new TooltipPointer(document, host, pane, owner);
    const pressAsWell = (): void => {
      for (const type of ["pointermove", "pointerdown"])
        document.body.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 15, clientY: 45 }));
    };
    try {
      pressAsWell();
      const unplaced = [...owner.told, pointer.isOnTooltip];
      owner.placedBoxes = new PlacedBoxes(new DOMRect(0, 0, 30, 30), new DOMRect(0, 38, 30, 20));
      pressAsWell();
      const placed = [...owner.told, pointer.isOnTooltip];
      pointer.stop();
      pressAsWell();

      expect([unplaced, placed, owner.told]).toEqual([[false], ["keep", "press", true], ["keep", "press"]]);
    } finally {
      pointer.stop();
      host.remove();
      pane.remove();
    }
  });

  it("gives the pointer a short time on a web page between its control and it, and all of its time once it is beside that page or on the tooltip", () => {
    const host = document.body.appendChild(document.createElement("button"));
    const pane = document.body.appendChild(document.createElement("div"));
    const page = document.body.appendChild(document.createElement("iframe"));
    const owner = new TooltipPointerRecordFixture();
    const boxes = new PlacedBoxes(new DOMRect(0, 0, 30, 30), new DOMRect(0, 38, 30, 20));
    owner.placedBoxes = boxes;
    const pointer = new TooltipPointer(document, host, pane, owner);
    const move = (target: Element, clientY: number): void => void target.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, clientX: 15, clientY }));
    try {
      pointer.leaveHost(new DOMPoint(15, 31), boxes, false);
      move(page, 33);
      move(document.body, 34);
      move(page, 35);
      move(pane, 45);
      move(page, 36);
      move(host, 29);

      expect(owner.told).toEqual(["keep", "loseUnlessBack", "keep", "loseUnlessBack", "keep", "keep", "loseUnlessBack", "release", "keep"]);
    } finally {
      pointer.stop();
      page.remove();
      host.remove();
      pane.remove();
    }
  });
});
