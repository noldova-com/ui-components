/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { ExceptionOptions } from "@noldova/context.exceptions";

import { MaterialSymbolsException } from "../app/exceptions/material-symbols.exception.js";
import type { IMaterialSymbolsSite } from "./interfaces/i-material-symbols-site.js";
import { MaterialSymbolsResources } from "./material-symbols.resources.js";

// Self-hosts the subset of Material Symbols a site draws, and records its SHA-256 beside its license notice; its check fails when
// the committed font, its record, its notice or the icons the site draws disagree, and its page check when a built page draws a
// glyph the subset lacks or loads another copy of the font. Every path is under the site's root folder.
export class MaterialSymbols {
  public static readonly family: string = MaterialSymbolsResources.family;
  // A page expression that gives, as JSON, the sorted names each element drawn in the symbol font's own family shows as its text.
  public static readonly drawnGlyphs: string =
    `JSON.stringify([...new Set([...document.querySelectorAll('body *')].filter(t => getComputedStyle(t).fontFamily.split(',')[0].replaceAll('"', '').replaceAll("'", '').trim() === '${MaterialSymbols.family}' && [...t.childNodes].some(u => u.nodeType === Node.TEXT_NODE && (u.textContent ?? '').trim() !== '')).map(t => (t.textContent ?? '').trim()))].sort())`;
  // A page expression that gives, as JSON, the addresses of the fonts the page loaded, once its fonts are ready.
  public static readonly loadedFonts: string =
    "document.fonts.ready.then(() => JSON.stringify(performance.getEntriesByType('resource').map(t => t.name).filter(t => new URL(t).pathname.endsWith('.woff2'))))";
  private static readonly TIMEOUT: number = 30_000;
  private static readonly FONT_ADDRESS: RegExp = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/u;
  // An icon a template draws by its name, written between the symbol font's span tags.
  private static readonly DRAWN_ICON: RegExp = /<span[^>]*material-symbols-rounded[^>]*>\s*([a-z0-9_]+)\s*<\/span\s*>/gu;
  // An icon a template hands a part by its name, as its icon attribute.
  private static readonly GIVEN_ICON: RegExp = /\sicon="([a-z0-9_]+)"/gu;
  // A glyph the site's code keeps by its name, in a field or constant whose name ends in glyph or Glyph, or starts with glyph.
  private static readonly KEPT_GLYPH: RegExp = /(?:[gG]lyph|\bglyph[A-Z]\w*)(?:: (?:IconName|string) =|:) "([a-z0-9_]+)"/gu;
  // The names the site's code imports from any of the kit's entry points.
  private static readonly KIT_IMPORT: RegExp = /import (?:type )?\{([^}]+)\} from "@noldova\/ui\.components\.angular(?:\/[a-z-]+)*";/gu;
  // Any named import, such as the kit's own source's relative imports of its models.
  private static readonly ANY_IMPORT: RegExp = /import (?:type )?\{([^}]+)\} from "[^"]+";/gu;
  private static readonly FONT_NAME: RegExp = /^material-symbols-([a-f0-9]{8})\.woff2$/u;
  private static readonly ANY_FONT_NAME: RegExp = /^material-symbols(?:-[a-f0-9]{8})?\.woff2$/u;
  private static readonly STYLES_FONT: RegExp = /material-symbols(?:-[a-f0-9]{8})?\.woff2/gu;
  private static readonly RECORD: RegExp = /^SHA-256: ([a-f0-9]{64}) {2}(\S+)$/mu;
  private static readonly SOURCE: RegExp = /^Source: (\S+)$/mu;
  private static readonly LINES: RegExp = /\r?\n/u;
  // A line of the subset's own record in the notice, which a refresh writes again.
  private static readonly RECORD_LINE: RegExp =
    /^(?:Material Symbols is from |The site serves a subset of it, |SHA-256: [a-f0-9]{64} {2}material-symbols-[a-f0-9]{8}\.woff2$|Source: https:\/\/fonts\.googleapis\.com\/)/u;

  private readonly site: IMaterialSymbolsSite;
  private readonly notice: string;
  private readonly license: string;

  public constructor(site: IMaterialSymbolsSite) {
    this.site = site;
    this.notice = path.posix.join(site.licenses, MaterialSymbolsResources.noticeFile);
    this.license = path.posix.join(site.licenses, MaterialSymbolsResources.licenseFile);
  }

  // What the command line asks for: with --check, the check, and otherwise the refresh.
  public async runAsync(args: readonly string[]): Promise<void> {
    await (args.includes(MaterialSymbolsResources.checkOption) ? this.checkAsync() : this.refreshAsync());
  }

  public async refreshAsync(): Promise<void> {
    const names = await this.iconNamesAsync();
    const address = MaterialSymbols.sourceAddress(names);
    const response = await fetch(address, { headers: { "User-Agent": MaterialSymbolsResources.browser }, signal: AbortSignal.timeout(MaterialSymbols.TIMEOUT) });
    if (!response.ok)
      throw new MaterialSymbolsException(MaterialSymbolsResources.formatStylesheetDownloadFailed(response.status));
    const match = MaterialSymbols.FONT_ADDRESS.exec(await response.text());
    if (Object.isUndefined(match?.[1]))
      throw new MaterialSymbolsException(MaterialSymbolsResources.fontAddressMissing);
    const font = await fetch(match[1], { signal: AbortSignal.timeout(MaterialSymbols.TIMEOUT) });
    if (!font.ok)
      throw new MaterialSymbolsException(MaterialSymbolsResources.formatFontDownloadFailed(font.status));
    const bytes = Buffer.from(await font.arrayBuffer());
    if (bytes.subarray(0, 4).toString() !== MaterialSymbolsResources.woff2Signature)
      throw new MaterialSymbolsException(MaterialSymbolsResources.notWoff2);
    const fonts = this.at(this.site.fonts);
    await mkdir(fonts, { recursive: true });
    const digest = MaterialSymbols.sha256(bytes);
    const filename = MaterialSymbolsResources.formatFontName(digest);
    await writeFile(path.join(fonts, filename), bytes);
    for (const entry of await readdir(fonts))
      if (MaterialSymbols.ANY_FONT_NAME.test(entry) && entry !== filename)
        await rm(path.join(fonts, entry));
    const styles = await readFile(this.at(this.site.styles), MaterialSymbolsResources.encoding);
    await writeFile(this.at(this.site.styles), styles.replace(MaterialSymbols.STYLES_FONT, filename));
    const license = await fetch(MaterialSymbolsResources.licenseAddress, { signal: AbortSignal.timeout(MaterialSymbols.TIMEOUT) });
    if (!license.ok)
      throw new MaterialSymbolsException(MaterialSymbolsResources.licenseDownloadFailed);
    await mkdir(path.dirname(this.at(this.license)), { recursive: true });
    await writeFile(this.at(this.license), `${(await license.text()).trimEnd()}\n`);
    const notice = await this.noticeTextAsync();
    await writeFile(this.at(this.notice), this.noticeOf(notice, filename, digest, address));
    console.log(MaterialSymbolsResources.formatSelfHosted(names.size, bytes.length, digest));
  }

  public async checkAsync(): Promise<void> {
    const problems: string[] = [];
    const notice = await readFile(this.at(this.notice), MaterialSymbolsResources.encoding);
    const record = MaterialSymbols.RECORD.exec(notice);
    const source = MaterialSymbols.SOURCE.exec(notice);
    const fonts = (await readdir(this.at(this.site.fonts))).filter(t => t.startsWith(MaterialSymbolsResources.fontFilePrefix)).sort();
    if (Object.isUndefined(record?.[1]) || Object.isUndefined(record[2]) || Object.isUndefined(source?.[1]))
      problems.push(MaterialSymbolsResources.formatNoRecord(this.notice));
    else {
      const digest = record[1];
      const filename = record[2];
      if (fonts.length !== 1 || fonts[0] !== filename)
        problems.push(MaterialSymbolsResources.formatOtherFonts(this.site.fonts, fonts, filename));
      else if (MaterialSymbols.sha256(await readFile(path.join(this.at(this.site.fonts), filename))) !== digest)
        problems.push(MaterialSymbolsResources.formatFontChanged(filename));
      if (MaterialSymbols.FONT_NAME.exec(filename)?.[1] !== digest.slice(0, 8))
        problems.push(MaterialSymbolsResources.formatFontMisnamed(filename));
      if (!(await readFile(this.at(this.site.styles), MaterialSymbolsResources.encoding)).includes(`${this.site.fontsAddress}${filename}`))
        problems.push(MaterialSymbolsResources.formatStylesWithoutFont(this.site.styles, filename));
      if (source[1] !== MaterialSymbols.sourceAddress(await this.iconNamesAsync()))
        problems.push(MaterialSymbolsResources.subsetChanged);
    }
    if (!(await readFile(this.at(this.license), MaterialSymbolsResources.encoding).catch(() => "")).includes(MaterialSymbolsResources.licenseTitle))
      problems.push(MaterialSymbolsResources.formatLicenseMissing(this.license));
    if (problems.length > 0)
      throw new MaterialSymbolsException(problems.join("\n"));
    console.log(MaterialSymbolsResources.subsetSound);
  }

  // What is wrong with one built page: each glyph it draws that the recorded subset lacks, and each copy of the symbol font it loads
  // other than the recorded subset, given the glyphs drawnGlyphs read and the fonts loadedFonts read.
  public async findPageProblemsAsync(page: string, drawn: readonly string[], fonts: readonly string[]): Promise<readonly string[]> {
    const notice = await readFile(this.at(this.notice), MaterialSymbolsResources.encoding);
    const record = MaterialSymbols.RECORD.exec(notice)?.[2];
    const source = MaterialSymbols.SOURCE.exec(notice)?.[1];
    if (Object.isUndefined(record) || Object.isUndefined(source))
      return [MaterialSymbolsResources.formatPageUnchecked(this.notice, page)];
    const subset = new Set(new URL(source).searchParams.get(MaterialSymbolsResources.iconNamesParameter)?.split(",") ?? []);
    const missing = drawn.filter(t => !subset.has(t));
    const others = fonts.filter(t => {
      const name = path.posix.basename(new URL(t).pathname);
      return name.includes(MaterialSymbolsResources.fontFilePrefix) && name !== record;
    });
    return [
      ...missing.length === 0 ? [] : [MaterialSymbolsResources.formatPageDrawsMissing(page, missing, record)],
      ...others.map(t => MaterialSymbolsResources.formatPageLoadsOther(page, t, record))
    ];
  }

  private async iconNamesAsync(): Promise<Set<string>> {
    const names = await this.kitIconNamesAsync();
    for (const name of this.site.names)
      names.add(name);
    for (const folder of [this.site.code, ...this.site.moreCode])
      await this.collectAsync(this.at(folder), names);
    return names;
  }

  // The icons the site's templates draw or hand its parts, and the glyphs its code keeps by name.
  private async collectAsync(directory: string, names: Set<string>): Promise<void> {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory())
        await this.collectAsync(filename, names);
      else if (filename.endsWith(MaterialSymbolsResources.htmlExtension)) {
        const text = await readFile(filename, MaterialSymbolsResources.encoding);
        for (const name of [...MaterialSymbols.groupsOf(text, MaterialSymbols.DRAWN_ICON), ...MaterialSymbols.groupsOf(text, MaterialSymbols.GIVEN_ICON)])
          names.add(name);
      }
      else if (filename.endsWith(MaterialSymbolsResources.codeExtension))
        for (const name of MaterialSymbols.groupsOf(await readFile(filename, MaterialSymbolsResources.encoding), MaterialSymbols.KEPT_GLYPH))
          names.add(name);
    }
  }

  // The glyphs the kit's parts and models the site's code imports can draw: the union of their lists in the kit's glyphs.json, with
  // those of the models the other folders of code import by any path. A name the site imports that is neither, such as a type, has
  // no list there, a part the site shows only in the whole font adds nothing, and a glyphs.json from before models has none.
  private async kitIconNamesAsync(): Promise<Set<string>> {
    const kitGlyphs = this.site.kitGlyphs;
    const file = await this.kitGlyphListAsync();
    const parts = MaterialSymbols.field(file, MaterialSymbolsResources.partsField);
    if (!Object.isObject(parts))
      throw new MaterialSymbolsException(MaterialSymbolsResources.formatNoParts(kitGlyphs));
    const models = MaterialSymbols.field(file, MaterialSymbolsResources.modelsField) ?? {};
    if (!Object.isObject(models))
      throw new MaterialSymbolsException(MaterialSymbolsResources.formatModelsNotObject(kitGlyphs));
    const partLists = new Map(Object.entries(parts));
    const modelLists = new Map(Object.entries(models));
    const imported = new Set<string>();
    await this.collectImportsAsync(this.at(this.site.code), MaterialSymbols.KIT_IMPORT, imported);
    const modelImports = new Set(imported);
    for (const folder of this.site.moreCode)
      await this.collectImportsAsync(this.at(folder), MaterialSymbols.ANY_IMPORT, modelImports);
    const names = new Set<string>();
    for (const part of imported)
      if (!this.site.wholeFontParts.includes(part))
        this.addList(partLists, part, names);
    for (const model of modelImports)
      this.addList(modelLists, model, names);
    return names;
  }

  private addList(lists: ReadonlyMap<string, unknown>, name: string, names: Set<string>): void {
    const list = lists.get(name);
    if (Object.isUndefined(list))
      return;
    if (!Array.isArray(list))
      throw new MaterialSymbolsException(MaterialSymbolsResources.formatListNotList(this.site.kitGlyphs, name));
    const glyphs: readonly unknown[] = list;
    for (const glyph of glyphs) {
      if (!Object.isString(glyph))
        throw new MaterialSymbolsException(MaterialSymbolsResources.formatListNotNames(this.site.kitGlyphs, name));
      names.add(glyph);
    }
  }

  // The kit's glyphs.json, which kits from 0.0.37 on publish.
  private async kitGlyphListAsync(): Promise<unknown> {
    let text: string;
    try {
      text = await readFile(this.at(this.site.kitGlyphs), MaterialSymbolsResources.encoding);
    }
    catch (error) {
      throw new MaterialSymbolsException(MaterialSymbolsResources.formatKitGlyphsUnread(this.site.kitGlyphs), new ExceptionOptions(error));
    }
    try {
      return JSON.parse(text);
    }
    catch (error) {
      throw new MaterialSymbolsException(MaterialSymbolsResources.formatKitGlyphsNotJson(this.site.kitGlyphs), new ExceptionOptions(error));
    }
  }

  private async collectImportsAsync(directory: string, pattern: RegExp, imported: Set<string>): Promise<void> {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory())
        await this.collectImportsAsync(filename, pattern, imported);
      else if (filename.endsWith(MaterialSymbolsResources.codeExtension))
        for (const list of MaterialSymbols.groupsOf(await readFile(filename, MaterialSymbolsResources.encoding), pattern))
          for (const name of list.split(","))
            imported.add(name.trim());
    }
  }

  private at(relative: string): string {
    return path.join(this.site.root, relative);
  }

  // The notice as it stands, or none when there is no file yet; any other failure to read it stops the refresh, so a notice it
  // couldn't read is never written over.
  private async noticeTextAsync(): Promise<string> {
    try {
      return await readFile(this.at(this.notice), MaterialSymbolsResources.encoding);
    }
    catch (error) {
      if (error instanceof Error && "code" in error && error.code === MaterialSymbolsResources.missingFile)
        return "";
      throw error;
    }
  }

  // The notice with the subset's record at its top, in place of the old one, and every other line in it kept, in its order; it
  // names the font by the address the site serves it at.
  private noticeOf(notice: string, filename: string, digest: string, address: string): string {
    const record = [
      MaterialSymbolsResources.formatNoticeFrom(),
      MaterialSymbolsResources.formatNoticeServes(`${this.site.fontsAddress}${filename}`),
      MaterialSymbolsResources.formatNoticeDigest(digest, filename),
      MaterialSymbolsResources.formatNoticeSource(address)
    ];
    const others = notice.split(MaterialSymbols.LINES).filter(t => t !== "" && !MaterialSymbols.RECORD_LINE.test(t));
    return [...record, ...others, ""].join("\n");
  }

  // The first group of each match of a pattern in a text.
  private static groupsOf(text: string, pattern: RegExp): readonly string[] {
    return [...text.matchAll(pattern)].map(t => t[1]).filter(t => Object.isString(t));
  }

  // A JSON object's field, or undefined when the value isn't an object or has no such field.
  private static field(value: unknown, key: string): unknown {
    return Object.isObject(value) ? new Map(Object.entries(value)).get(key) : undefined;
  }

  private static sourceAddress(names: ReadonlySet<string>): string {
    return `${MaterialSymbolsResources.sourceAddress}${[...names].sort().join(",")}${MaterialSymbolsResources.sourceEnd}`;
  }

  private static sha256(bytes: Buffer): string {
    return createHash("sha256").update(bytes).digest("hex");
  }
}
