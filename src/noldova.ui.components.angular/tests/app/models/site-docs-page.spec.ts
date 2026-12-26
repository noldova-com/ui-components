/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { SiteDocsPage } from "../../../src/app/models/site-docs-page";

describe("SiteDocsPage", () => {
  it("links to its path from the site's root", () => {
    expect(new SiteDocsPage("Install", "install", "").link).toBe("/install");
    expect(new SiteDocsPage("Example", "", "").link).toBe("/");
  });
});
