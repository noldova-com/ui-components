/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { SiteDocsPage } from "./site-docs-page.js";

export class SiteDocsGroup {
  public readonly label: string;
  public readonly pages: readonly SiteDocsPage[];

  public constructor(label: string, pages: readonly SiteDocsPage[]) {
    this.label = label;
    this.pages = pages;
  }
}
