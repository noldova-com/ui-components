/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { SiteDocsSearchSection } from "./site-docs-search-section.js";

export class SiteDocsSearchHit {
  public readonly section: SiteDocsSearchSection;
  public readonly rank: number;
  public readonly hits: number;

  public constructor(section: SiteDocsSearchSection, rank: number, hits: number) {
    this.section = section;
    this.rank = rank;
    this.hits = hits;
  }
}
