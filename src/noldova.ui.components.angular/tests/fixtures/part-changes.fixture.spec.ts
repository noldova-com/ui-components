/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { PartChangesFixture } from "./part-changes.fixture";
import { RenderedFrameFixture } from "./rendered-frame.fixture";

describe("PartChangesFixture", () => {
  it("records a part that comes back for one frame after the check passed, and the heights since it went again", async () => {
    const element = document.body.appendChild(document.createElement("div"));
    const part = document.createElement("button");
    part.style.cssText = "display: block; height: 20px";
    element.append(part);
    const flicker = async (): Promise<void> => {
      part.remove();
      await RenderedFrameFixture.nextAsync();
      element.append(part);
      await RenderedFrameFixture.nextAsync();
      part.remove();
    };

    const record = await PartChangesFixture.duringAsync(element, "button", () => void flicker(), () => expect(part.isConnected).toBe(false));
    element.remove();

    expect([record.seen, record.heights]).toEqual([["gone", "shown", "gone"], [0]]);
  });
});
