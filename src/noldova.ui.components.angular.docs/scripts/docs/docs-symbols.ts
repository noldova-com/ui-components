/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { KitGlyphs } from "../../../noldova.ui.components.angular/scripts/glyphs/kit-glyphs.ts";
import { PartGlyphs } from "../../../noldova.ui.components.angular/scripts/glyphs/part-glyphs.ts";
import { MaterialSymbolsSite } from "../../../noldova.ui.components.angular/src/symbols/material-symbols-site.ts";
import { MaterialSymbols } from "../../../noldova.ui.components.angular/src/symbols/material-symbols.ts";

// The docs site, which reads the kit's glyphs from its source rather than an installed kit, shows the kit's gallery parts from the
// kit's source too, and shows the icon chooser only on its own page, which loads the whole font under a family of its own.
class DocsSymbolsSite extends MaterialSymbolsSite {
  public override readonly moreCode: readonly string[] = ["../noldova.ui.components.angular/src/app/components/gallery"];
  public override readonly kitGlyphs: string;
  public override readonly wholeFontParts: readonly string[] = ["IconChooserComponent"];
  // The glyphs no reading finds: those the examples give a part's model by position, such as a tree node's, a quick input item's or a site
  // action's or an address segment's icon, and the gallery's option and address segment icons.
  public override readonly names: readonly string[] = ["arrow_forward", "arrow_outward", "book", "bookmark", "dns", "groups", "hard_drive", "keyboard_arrow_right", "person"];

  public constructor(root: string, kitGlyphs: string) {
    super(root);
    this.kitGlyphs = kitGlyphs;
  }
}

// The docs site's subset of the symbol font, from the glyphs of the kit's source as its build writes them to glyphs.json.
export class DocsSymbols {
  public static readonly wholeFontPage: string = "/components/icon-chooser/";
  public static readonly wholeFontFile: RegExp = /\/material-symbols-rounded[^/]*\.woff2$/u;
  private static readonly SITE_FOLDER: string = "src/noldova.ui.components.angular.docs";
  private static readonly GLYPHS_FILE: string = "_build/docs-symbols/glyphs.json";

  public static async createAsync(root: string): Promise<MaterialSymbols> {
    const glyphs = path.join(root, DocsSymbols.GLYPHS_FILE);
    await mkdir(path.dirname(glyphs), { recursive: true });
    await writeFile(glyphs, PartGlyphs.render(await KitGlyphs.readAsync(root)));
    const site = path.join(root, DocsSymbols.SITE_FOLDER);
    return new MaterialSymbols(new DocsSymbolsSite(site, path.relative(site, glyphs).split(path.sep).join(path.posix.sep)));
  }
}
