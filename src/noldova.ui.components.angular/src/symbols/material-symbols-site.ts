/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IMaterialSymbolsSite } from "./interfaces/i-material-symbols-site.js";
import { MaterialSymbolsSiteResources } from "./material-symbols-site.resources.js";

// A site that keeps its subset where the kit's defaults put it; a site that keeps it elsewhere overrides the fields that differ.
export class MaterialSymbolsSite implements IMaterialSymbolsSite {
  public readonly root: string;
  public readonly code: string = MaterialSymbolsSiteResources.code;
  public readonly moreCode: readonly string[] = [];
  public readonly styles: string = MaterialSymbolsSiteResources.styles;
  public readonly fonts: string = MaterialSymbolsSiteResources.fonts;
  public readonly licenses: string = MaterialSymbolsSiteResources.licenses;
  public readonly fontsAddress: string = MaterialSymbolsSiteResources.fontsAddress;
  public readonly kitGlyphs: string = MaterialSymbolsSiteResources.kitGlyphs;
  public readonly names: readonly string[] = [];
  public readonly wholeFontParts: readonly string[] = [];

  public constructor(root: string) {
    this.root = root;
  }
}
