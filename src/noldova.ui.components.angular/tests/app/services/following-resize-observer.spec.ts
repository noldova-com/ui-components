/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { FollowingResizeObserver } from "../../../src/app/services/following-resize-observer";
import { LayerMoves } from "../../../src/app/services/layer-moves";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";
import { WindowResizeObserversFixture } from "../../fixtures/window-resize-observers.fixture";

describe("FollowingResizeObserver", () => {
  it("goes on in the window its place has moved into, stays when something else moves, and watches nothing once it ends", () => {
    const layer = new FrameOverlayLayerFixture();
    const observers = new WindowResizeObserversFixture();
    const moves = new LayerMoves();
    const place = document.createElement("div");
    const row = document.createElement("div");
    place.append(row);
    const observer = new FollowingResizeObserver(observers, moves, place, () => undefined);
    observer.observe(row);

    moves.tell(document.createElement("div"));
    const before = observers.documentsWatching(row);
    layer.document.body.append(place);
    moves.tell(place);
    const after = observers.documentsWatching(row);
    observer.end();
    moves.tell(place);

    expect([before, after, observers.documentsWatching(row), observers.documents]).toEqual([[document], [layer.document], [], [document, layer.document]]);
  });
});
