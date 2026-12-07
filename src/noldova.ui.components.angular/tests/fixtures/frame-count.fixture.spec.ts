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
    const rendered = count.nextAsync();
    await RenderedFrameFixture.animationFramesAsync(1);
    const beforeRendering = count.frames;
    const counted = await rendered;
    count.stop();

    expect([beforeRendering, counted]).toEqual([0, 1]);
  });

  it("counts one for each frame rendered from its start, and none after it stops", async () => {
    const count = new FrameCountFixture();
    count.start();
    const counts: number[] = [];
    for (let frame = 0; frame < 3; frame++)
      counts.push(await count.nextAsync());
    count.stop();
    for (let frame = 0; frame < 2; frame++)
      await RenderedFrameFixture.nextAsync();

    expect([...counts, count.frames]).toEqual([1, 2, 3, 3]);
  });

  it("starts again from none when it starts again", async () => {
    const count = new FrameCountFixture();
    count.start();
    for (let frame = 0; frame < 2; frame++)
      await count.nextAsync();
    count.start();
    const counted = await count.nextAsync();
    count.stop();

    expect(counted).toBe(1);
  });
});
