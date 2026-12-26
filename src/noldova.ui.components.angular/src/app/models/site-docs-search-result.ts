/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { SiteDocsPage } from "./site-docs-page.js";
import type { SiteDocsSearchSnippetPart } from "./site-docs-search-snippet-part.js";

export class SiteDocsSearchResult {
  public readonly page: SiteDocsPage;
  public readonly heading: string | null;
  public readonly fragment: string | null;
  public readonly snippet: readonly SiteDocsSearchSnippetPart[];

  public constructor(page: SiteDocsPage, heading: string | null, fragment: string | null, snippet: readonly SiteDocsSearchSnippetPart[]) {
    this.page = page;
    this.heading = heading;
    this.fragment = fragment;
    this.snippet = snippet;
  }

  public get link(): string {
    return Object.isNull(this.fragment) ? this.page.link : `${this.page.link}#${this.fragment}`;
  }
}
