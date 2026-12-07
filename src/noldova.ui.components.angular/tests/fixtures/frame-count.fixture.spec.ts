/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { FrameCountFixture } from "./frame-count.fixture";
import { RenderedFrameFixture } from "./rendered-frame.fixture";

describe("FrameCountFixture", () => {
  it("counts one for each frame drawn from its start, and none after it stops", async () => {
    const count = new FrameCountFixture();
    count.start();
    await RenderedFrameFixture.animationFramesAsync(3);
    const counted = count.frames;
    count.stop();
    await RenderedFrameFixture.animationFramesAsync(2);

    expect([counted, count.frames]).toEqual([3, 3]);
  });

  it("starts again from none when it starts again", async () => {
    const count = new FrameCountFixture();
    count.start();
    await RenderedFrameFixture.animationFramesAsync(2);
    count.start();
    await RenderedFrameFixture.animationFramesAsync(1);
    count.stop();

    expect(count.frames).toBe(1);
  });
});
