/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { BrowserMediaQueries } from "../../../src/app/services/browser-media-queries";

describe("BrowserMediaQueries", () => {
  it("reads a browser media query, which matches as the page's own width says", () => {
    const query = new BrowserMediaQueries().match(`(min-width: ${window.innerWidth}px)`);

    expect([query.media, query.matches]).toEqual([`(min-width: ${window.innerWidth}px)`, true]);
  });
});
