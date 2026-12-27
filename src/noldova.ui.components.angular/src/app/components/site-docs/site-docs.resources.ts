/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "../../models/icon-name.js";

export class SiteDocsResources {
  public static readonly menuId: string = "nol-site-docs-menu";
  public static readonly menuLabel: string = "Pages";
  public static readonly menuGroupLevel: number = 2;
  public static readonly menuGlyph: IconName = "toc";
  public static readonly onThisPageLabel: string = "On this page";
  public static readonly currentPage: string = "page";
  public static readonly currentLocation: string = "location";
  public static readonly searchGlyph: IconName = "search";
  public static readonly searchLabel: string = "Search the docs";
  public static readonly searchResultsLabel: string = "Search results";
  public static readonly searchEmpty: string = "No page matches.";
}
