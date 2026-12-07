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
  it("counts a frame only once it has rendered, not in its animation callbacks before that", async () => {
    const count = new FrameCountFixture();
    count.start();
    const rendered = RenderedFrameFixture.nextAsync();
    await RenderedFrameFixture.animationFramesAsync(1);
    const beforeRendering = count.frames;
    await rendered;
    count.stop();

    expect([beforeRendering, count.frames]).toEqual([0, 1]);
  });

  it("counts one for each frame rendered from its start, and none after it stops", async () => {
    const count = new FrameCountFixture();
    count.start();
    for (let frame = 0; frame < 3; frame++)
      await RenderedFrameFixture.nextAsync();
    const counted = count.frames;
    count.stop();
    for (let frame = 0; frame < 2; frame++)
      await RenderedFrameFixture.nextAsync();

    expect([counted, count.frames]).toEqual([3, 3]);
  });

  it("starts again from none when it starts again", async () => {
    const count = new FrameCountFixture();
    count.start();
    for (let frame = 0; frame < 2; frame++)
      await RenderedFrameFixture.nextAsync();
    count.start();
    await RenderedFrameFixture.nextAsync();
    count.stop();

    expect(count.frames).toBe(1);
  });
});
