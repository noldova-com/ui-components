/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * Where a site keeps what its subset of the symbol font needs. Every path is
 * relative to `root`, written with forward slashes.
 */
export interface IMaterialSymbolsSite {
  /**
   * The site's own folder, such as its Angular project's, from which every
   * other path is read.
   */
  readonly root: string;

  /**
   * The folder of the site's code, read for the kit's parts it imports, the
   * icons its templates draw or give a part's `icon`, and the glyphs its code
   * keeps by name; `src` when left out.
   */
  readonly code?: string;

  /**
   * The stylesheet whose `@font-face` loads the subset, which a refresh
   * points at the new font; `src/styles.css` when left out.
   */
  readonly styles?: string;

  /**
   * The folder that holds the subset and nothing else of the font;
   * `public/assets/fonts` when left out.
   */
  readonly fonts?: string;

  /**
   * The folder of the site's license notice, `README.txt`, and of the
   * font's license, `MATERIAL-SYMBOLS-LICENSE.txt`; `public/assets/licenses`
   * when left out.
   */
  readonly licenses?: string;

  /**
   * The address the site serves the fonts folder at, which the stylesheet's
   * `@font-face` names; `/assets/fonts/` when left out.
   */
  readonly fontsAddress?: string;

  /**
   * The kit's `glyphs.json`, the glyphs each part can draw; the installed
   * kit's, `node_modules/@noldova/ui.components.angular/glyphs.json`, when
   * left out.
   */
  readonly kitGlyphs?: string;

  /**
   * The icons the site draws that its code doesn't name where the subset's
   * reading finds them, such as an icon its code builds or reads from data.
   */
  readonly names?: readonly string[];

  /**
   * The kit's parts, by class name, that the site shows only on pages that
   * load the whole font under a family of their own, such as
   * `IconChooserComponent`, whose list holds every glyph of the set: the
   * subset leaves their `glyphs.json` lists out.
   */
  readonly wholeFontParts?: readonly string[];
}

/**
 * Serves a site only the Material Symbols glyphs it draws, rather than the
 * whole font, about 5.4 MB, that `styles/kit.css` loads: a Node.js tool,
 * which loads in no browser.
 *
 * The subset holds the union of the `glyphs.json` lists of the kit's parts the
 * site's code imports, with the icons its templates draw or give a part's
 * `icon`, the glyphs its code keeps in a field whose name ends in glyph, and
 * the site's own `names`. A refresh asks Google Fonts for that subset, keeps
 * it in the fonts folder named by its SHA-256, points the stylesheet at it
 * and records its SHA-256 and source address in the license notice; the check
 * reads it all again and fails where any of it disagrees, and the site's
 * check of its built pages fails on a page that draws a glyph the subset lacks
 * or loads another copy of the font.
 *
 * @example
 * ```ts
 * import { MaterialSymbols } from "@noldova/ui.components.angular/symbols";
 *
 * // npm run symbols refreshes the subset; npm run symbols -- --check checks it.
 * await new MaterialSymbols({ root: process.cwd() }).runAsync(process.argv.slice(2));
 * ```
 */
export declare class MaterialSymbols {
  /**
   * The font's family, `Material Symbols Rounded`, which the site's
   * `@font-face` gives the subset.
   */
  public static readonly family: string;

  /**
   * An expression to evaluate in a built page, such as with Playwright's
   * `page.evaluate`, that gives as JSON the sorted names of the glyphs the
   * page shows in {@link MaterialSymbols.family}: the text of each element
   * whose first font family it is.
   */
  public static readonly drawnGlyphs: string;

  /**
   * An expression to evaluate in a built page, as {@link MaterialSymbols.drawnGlyphs}
   * is, that waits for the page's fonts to be ready and gives as JSON the
   * full addresses of the WOFF2 fonts it loaded.
   */
  public static readonly loadedFonts: string;

  /**
   * @param site Where the site keeps its subset.
   */
  public constructor(site: IMaterialSymbolsSite);

  /**
   * Checks the subset when the arguments hold `--check`, and refreshes it
   * otherwise.
   *
   * @param args The command line's arguments.
   * @returns Resolves once the check or the refresh is done, and rejects with
   * the check's problems or the refresh's failure.
   */
  public runAsync(args: readonly string[]): Promise<void>;

  /**
   * Downloads the subset of the icons the site draws from Google Fonts, with
   * the font's license, and writes the font, the stylesheet's address of it
   * and the notice's record of it, keeping the notice's other lines.
   *
   * @returns Resolves once the subset is written, and rejects, leaving the
   * notice as it was, when a download fails or answers something else.
   */
  public refreshAsync(): Promise<void>;

  /**
   * Fails, naming each problem, unless the fonts folder holds only the
   * recorded subset, named by its SHA-256 and matching it, the stylesheet
   * loads it, it holds exactly the icons the site draws, and the license is
   * there.
   *
   * @returns Resolves when the subset agrees with all of it.
   */
  public checkAsync(): Promise<void>;

  /**
   * What is wrong with one built page: each glyph it draws that the recorded
   * subset lacks, and each font it loads whose name holds `material-symbols`
   * other than the subset, such as the whole font.
   *
   * @param page The page's address, which each problem names.
   * @param drawn The glyphs {@link MaterialSymbols.drawnGlyphs} gave.
   * @param fonts The fonts {@link MaterialSymbols.loadedFonts} gave.
   * @returns The problems, none when the page is right.
   */
  public findPageProblemsAsync(page: string, drawn: readonly string[], fonts: readonly string[]): Promise<readonly string[]>;
}
