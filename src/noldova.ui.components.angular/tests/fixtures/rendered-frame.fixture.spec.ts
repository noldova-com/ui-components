/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { RenderedFrameFixture } from "./rendered-frame.fixture";

describe("RenderedFrameFixture", () => {
  it("resolves after the next frame's animation callbacks, never before it asks for that frame", async () => {
    const order: string[] = [];
    requestAnimationFrame(() => order.push("frame"));
    const next = RenderedFrameFixture.nextAsync().then(() => order.push("next"));
    order.push("asked");
    await next;

    expect(order).toEqual(["asked", "frame", "next"]);
  });

  it("resolves in the animation callbacks of the frame its count names, after the earlier frames' and before that frame renders", async () => {
    const order: string[] = [];
    const frames = (left: number): void => {
      requestAnimationFrame(() => {
        order.push(`frame ${3 - left}`);
        if (left > 1)
          frames(left - 1);
      });
    };
    frames(3);
    const rendered = RenderedFrameFixture.nextAsync().then(() => order.push("first rendered"));
    await RenderedFrameFixture.animationFramesAsync(2).then(() => order.push("second"));
    await rendered;

    expect(order).toEqual(["frame 0", "first rendered", "frame 1", "second"]);
  });
});
