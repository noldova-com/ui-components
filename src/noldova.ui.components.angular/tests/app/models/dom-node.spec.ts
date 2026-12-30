/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DomNode } from "../../../src/app/models/dom-node";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";

describe("DomNode", () => {
  it("finds the focused element inside another in its own document", () => {
    const layer = new FrameOverlayLayerFixture().document;
    const box = layer.body.appendChild(layer.createElement("div"));
    const button = box.appendChild(layer.createElement("button"));
    const seen = [DomNode.focusedIn(box)];
    button.focus();
    seen.push(DomNode.focusedIn(box));

    expect(seen).toEqual([null, button]);
  });
});
