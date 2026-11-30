/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { BrowserImageLoads } from "../../../src/app/services/browser-image-loads";

describe("BrowserImageLoads", () => {
  const pixel = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

  it("takes an image with no source as loaded, and one as loaded once it has decoded", async () => {
    const loads = new BrowserImageLoads();
    const image = new Image();
    const isEmptyLoaded = loads.isLoaded(image);
    image.src = pixel;
    await loads.decodeAsync(image);

    expect([isEmptyLoaded, loads.isLoaded(image), image.naturalWidth]).toEqual([true, true, 1]);
  });

  it("rejects the decoding of an image the browser can't read", async () => {
    const image = new Image();
    image.src = "data:image/png;base64,AAAA";

    await expect(new BrowserImageLoads().decodeAsync(image)).rejects.toBeInstanceOf(DOMException);
  });
});
