/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MaterialSymbolsResources {
  public static readonly family: string = "Material Symbols Rounded";
  public static readonly kitName: string = "@noldova/ui.components.angular";
  public static readonly noticeFile: string = "README.txt";
  public static readonly licenseFile: string = "MATERIAL-SYMBOLS-LICENSE.txt";
  public static readonly fontFilePrefix: string = "material-symbols";
  public static readonly checkOption: string = "--check";
  public static readonly encoding: BufferEncoding = "utf8";
  public static readonly missingFile: string = "ENOENT";
  public static readonly woff2Signature: string = "wOF2";
  public static readonly licenseTitle: string = "Apache License";
  public static readonly partsField: string = "parts";
  public static readonly modelsField: string = "models";
  public static readonly iconNamesParameter: string = "icon_names";
  public static readonly htmlExtension: string = ".html";
  public static readonly codeExtension: string = ".ts";
  public static readonly browser: string =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  public static readonly licenseAddress: string = "https://raw.githubusercontent.com/google/material-design-icons/master/LICENSE";
  public static readonly sourceAddress: string = "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0&icon_names=";
  public static readonly sourceEnd: string = "&display=swap";
  public static readonly noFont: string = "no font";
  public static readonly fontAddressMissing: string = "Expected an official Google Fonts font URL.";
  public static readonly notWoff2: string = "Expected a WOFF2 font.";
  public static readonly licenseDownloadFailed: string = "Material Symbols license download failed.";
  public static readonly subsetChanged: string = "The icons the site draws differ from the recorded subset; run npm run symbols.";
  public static readonly subsetSound: string = "The Material Symbols subset matches its recorded SHA-256, its notice and the icons the site draws.";
  public static formatFontName(digest: string): string {
    return `${MaterialSymbolsResources.fontFilePrefix}-${digest.slice(0, 8)}.woff2`;
  }
  public static formatStylesheetDownloadFailed(status: number): string {
    return `Font stylesheet download failed: ${status}`;
  }
  public static formatFontDownloadFailed(status: number): string {
    return `Font download failed: ${status}`;
  }
  public static formatSelfHosted(count: number, bytes: number, digest: string): string {
    return `Self-hosted ${count} Material Symbols in ${bytes} bytes, SHA-256 ${digest}.`;
  }
  public static formatNoRecord(notice: string): string {
    return `${notice} records no SHA-256 or source.`;
  }
  public static formatOtherFonts(fonts: string, held: readonly string[], filename: string): string {
    return `${fonts} holds ${held.join(", ") || MaterialSymbolsResources.noFont}, not only the recorded ${filename}.`;
  }
  public static formatFontChanged(filename: string): string {
    return `${filename} does not match its recorded SHA-256.`;
  }
  public static formatFontMisnamed(filename: string): string {
    return `${filename} is not named by its SHA-256.`;
  }
  public static formatStylesWithoutFont(styles: string, filename: string): string {
    return `${styles} does not load ${filename}.`;
  }
  public static formatLicenseMissing(license: string): string {
    return `${license} does not hold the Apache 2.0 license.`;
  }
  public static formatPageUnchecked(notice: string, page: string): string {
    return `${notice} records no subset, so ${page} can't be checked.`;
  }
  public static formatPageDrawsMissing(page: string, missing: readonly string[], record: string): string {
    return `${page} draws ${missing.join(", ")}, which the subset ${record} lacks; run npm run symbols.`;
  }
  public static formatPageLoadsOther(page: string, font: string, record: string): string {
    return `${page} loads ${font}, a copy of the symbol font other than the subset ${record}.`;
  }
  public static formatNoParts(kitGlyphs: string): string {
    return `${kitGlyphs} lists no parts.`;
  }
  public static formatModelsNotObject(kitGlyphs: string): string {
    return `${kitGlyphs} lists its models as something other than an object.`;
  }
  public static formatListNotList(kitGlyphs: string, part: string): string {
    return `${kitGlyphs} lists ${part}'s glyphs as something other than a list.`;
  }
  public static formatListNotNames(kitGlyphs: string, part: string): string {
    return `${kitGlyphs} lists ${part}'s glyphs as something other than names.`;
  }
  public static formatKitGlyphsUnread(kitGlyphs: string): string {
    return `${kitGlyphs} can't be read; the site needs ${MaterialSymbolsResources.kitName} 0.0.37 or later.`;
  }
  public static formatKitGlyphsNotJson(kitGlyphs: string): string {
    return `${kitGlyphs} isn't JSON.`;
  }
  public static formatNoticeFrom(): string {
    return `Material Symbols is from Google material-design-icons, under the Apache 2.0 license in ${MaterialSymbolsResources.licenseFile}.`;
  }
  public static formatNoticeServes(address: string): string {
    return `The site serves a subset of it, ${address}, holding only the icons it draws; refresh it with npm run symbols after adding an icon.`;
  }
  public static formatNoticeDigest(digest: string, filename: string): string {
    return `SHA-256: ${digest}  ${filename}`;
  }
  public static formatNoticeSource(address: string): string {
    return `Source: ${address}`;
  }
}
