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

import type { IMaterialSymbolsSite } from "./interfaces/i-material-symbols-site.js";

// Self-hosts the subset of Material Symbols a site draws, and records its SHA-256 beside its license notice; its check fails when
// the committed font, its record, its notice or the icons the site draws disagree, and its page check when a built page draws a
// glyph the subset lacks or loads another copy of the font. Every path is under the site's root folder.
export class MaterialSymbols {
  public static readonly family: string = "Material Symbols Rounded";
  // A page expression that gives, as JSON, the sorted names each element drawn in the symbol font's own family shows as its text.
  public static readonly drawnGlyphs: string =
    `JSON.stringify([...new Set([...document.querySelectorAll('body *')].filter(t => getComputedStyle(t).fontFamily.split(',')[0].replaceAll('"', '').replaceAll("'", '').trim() === '${MaterialSymbols.family}' && [...t.childNodes].some(u => u.nodeType === Node.TEXT_NODE && (u.textContent ?? '').trim() !== '')).map(t => (t.textContent ?? '').trim()))].sort())`;
  // A page expression that gives, as JSON, the addresses of the fonts the page loaded, once its fonts are ready.
  public static readonly loadedFonts: string =
    "document.fonts.ready.then(() => JSON.stringify(performance.getEntriesByType('resource').map(t => t.name).filter(t => new URL(t).pathname.endsWith('.woff2'))))";
  private static readonly KIT_NAME: string = "@noldova/ui.components.angular";
  private static readonly DEFAULT_CODE: string = "src";
  private static readonly DEFAULT_STYLES: string = "src/styles.css";
  private static readonly DEFAULT_FONTS: string = "public/assets/fonts";
  private static readonly DEFAULT_LICENSES: string = "public/assets/licenses";
  private static readonly DEFAULT_FONTS_ADDRESS: string = "/assets/fonts/";
  private static readonly DEFAULT_KIT_GLYPHS: string = `node_modules/${MaterialSymbols.KIT_NAME}/glyphs.json`;
  private static readonly NOTICE: string = "README.txt";
  private static readonly LICENSE: string = "MATERIAL-SYMBOLS-LICENSE.txt";
  private static readonly CHECK_OPTION: string = "--check";
  private static readonly TIMEOUT: number = 30_000;
  private static readonly BROWSER: string =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  private static readonly LICENSE_ADDRESS: string = "https://raw.githubusercontent.com/google/material-design-icons/master/LICENSE";
  private static readonly SOURCE_ADDRESS: string = "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0&icon_names=";
  private static readonly SOURCE_END: string = "&display=swap";
  private static readonly FONT_ADDRESS: RegExp = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/u;
  // An icon a template draws by its name, written between the symbol font's span tags.
  private static readonly DRAWN_ICON: RegExp = /<span[^>]*material-symbols-rounded[^>]*>\s*([a-z0-9_]+)\s*<\/span\s*>/gu;
  // An icon a template hands a part by its name, as its icon attribute.
  private static readonly GIVEN_ICON: RegExp = /\sicon="([a-z0-9_]+)"/gu;
  // A glyph the site's code keeps by its name, in a field or constant whose name ends in glyph or Glyph.
  private static readonly KEPT_GLYPH: RegExp = /[gG]lyph(?:: (?:IconName|string) =|:) "([a-z0-9_]+)"/gu;
  // The names the site's code imports from any of the kit's entry points.
  private static readonly KIT_IMPORT: RegExp = /import (?:type )?\{([^}]+)\} from "@noldova\/ui\.components\.angular(?:\/[a-z-]+)*";/gu;
  private static readonly FONT_NAME: RegExp = /^material-symbols-([a-f0-9]{8})\.woff2$/u;
  private static readonly ANY_FONT_NAME: RegExp = /^material-symbols(?:-[a-f0-9]{8})?\.woff2$/u;
  private static readonly STYLES_FONT: RegExp = /material-symbols(?:-[a-f0-9]{8})?\.woff2/gu;
  private static readonly RECORD: RegExp = /^SHA-256: ([a-f0-9]{64}) {2}(\S+)$/mu;
  private static readonly SOURCE: RegExp = /^Source: (\S+)$/mu;
  private static readonly LINES: RegExp = /\r?\n/u;
  // A line of the subset's own record in the notice, which a refresh writes again.
  private static readonly RECORD_LINE: RegExp =
    /^(?:Material Symbols is from |The site serves a subset of it, |SHA-256: [a-f0-9]{64} {2}material-symbols-[a-f0-9]{8}\.woff2$|Source: https:\/\/fonts\.googleapis\.com\/)/u;
  private static readonly ENCODING: BufferEncoding = "utf8";
  private static readonly MISSING_FILE: string = "ENOENT";

  private readonly root: string;
  private readonly code: string;
  private readonly styles: string;
  private readonly fonts: string;
  private readonly notice: string;
  private readonly license: string;
  private readonly fontsAddress: string;
  private readonly kitGlyphs: string;
  private readonly names: readonly string[];
  private readonly wholeFontParts: ReadonlySet<string>;

  public constructor(site: IMaterialSymbolsSite) {
    this.root = site.root;
    this.code = site.code ?? MaterialSymbols.DEFAULT_CODE;
    this.styles = site.styles ?? MaterialSymbols.DEFAULT_STYLES;
    this.fonts = site.fonts ?? MaterialSymbols.DEFAULT_FONTS;
    const licenses = site.licenses ?? MaterialSymbols.DEFAULT_LICENSES;
    this.notice = path.posix.join(licenses, MaterialSymbols.NOTICE);
    this.license = path.posix.join(licenses, MaterialSymbols.LICENSE);
    this.fontsAddress = site.fontsAddress ?? MaterialSymbols.DEFAULT_FONTS_ADDRESS;
    this.kitGlyphs = site.kitGlyphs ?? MaterialSymbols.DEFAULT_KIT_GLYPHS;
    this.names = site.names ?? [];
    this.wholeFontParts = new Set(site.wholeFontParts);
  }

  // What the command line asks for: with --check, the check, and otherwise the refresh.
  public async runAsync(args: readonly string[]): Promise<void> {
    await (args.includes(MaterialSymbols.CHECK_OPTION) ? this.checkAsync() : this.refreshAsync());
  }

  public async refreshAsync(): Promise<void> {
    const names = await this.iconNamesAsync();
    const address = MaterialSymbols.sourceAddress(names);
    const response = await fetch(address, { headers: { "User-Agent": MaterialSymbols.BROWSER }, signal: AbortSignal.timeout(MaterialSymbols.TIMEOUT) });
    if (!response.ok)
      throw new Error(`Font stylesheet download failed: ${response.status}`);
    const match = MaterialSymbols.FONT_ADDRESS.exec(await response.text());
    if (Object.isUndefined(match?.[1]))
      throw new Error("Expected an official Google Fonts font URL.");
    const font = await fetch(match[1], { signal: AbortSignal.timeout(MaterialSymbols.TIMEOUT) });
    if (!font.ok)
      throw new Error(`Font download failed: ${font.status}`);
    const bytes = Buffer.from(await font.arrayBuffer());
    if (bytes.subarray(0, 4).toString() !== "wOF2")
      throw new Error("Expected a WOFF2 font.");
    await mkdir(this.at(this.fonts), { recursive: true });
    const digest = MaterialSymbols.sha256(bytes);
    const filename = `material-symbols-${digest.slice(0, 8)}.woff2`;
    await writeFile(path.join(this.at(this.fonts), filename), bytes);
    for (const entry of await readdir(this.at(this.fonts)))
      if (MaterialSymbols.ANY_FONT_NAME.test(entry) && entry !== filename)
        await rm(path.join(this.at(this.fonts), entry));
    const styles = await readFile(this.at(this.styles), MaterialSymbols.ENCODING);
    await writeFile(this.at(this.styles), styles.replace(MaterialSymbols.STYLES_FONT, filename));
    const license = await fetch(MaterialSymbols.LICENSE_ADDRESS, { signal: AbortSignal.timeout(MaterialSymbols.TIMEOUT) });
    if (!license.ok)
      throw new Error("Material Symbols license download failed.");
    await mkdir(path.dirname(this.at(this.license)), { recursive: true });
    await writeFile(this.at(this.license), `${(await license.text()).trimEnd()}\n`);
    const notice = await this.noticeTextAsync();
    await writeFile(this.at(this.notice), this.noticeOf(notice, filename, digest, address));
    console.log(`Self-hosted ${names.size} Material Symbols in ${bytes.length} bytes, SHA-256 ${digest}.`);
  }

  public async checkAsync(): Promise<void> {
    const problems: string[] = [];
    const notice = await readFile(this.at(this.notice), MaterialSymbols.ENCODING);
    const record = MaterialSymbols.RECORD.exec(notice);
    const source = MaterialSymbols.SOURCE.exec(notice);
    const fonts = (await readdir(this.at(this.fonts))).filter(t => t.startsWith("material-symbols")).sort();
    if (Object.isUndefined(record?.[1]) || Object.isUndefined(record[2]) || Object.isUndefined(source?.[1]))
      problems.push(`${this.notice} records no SHA-256 or source.`);
    else {
      const digest = record[1];
      const filename = record[2];
      if (fonts.length !== 1 || fonts[0] !== filename)
        problems.push(`${this.fonts} holds ${fonts.join(", ") || "no font"}, not only the recorded ${filename}.`);
      else if (MaterialSymbols.sha256(await readFile(path.join(this.at(this.fonts), filename))) !== digest)
        problems.push(`${filename} does not match its recorded SHA-256.`);
      if (MaterialSymbols.FONT_NAME.exec(filename)?.[1] !== digest.slice(0, 8))
        problems.push(`${filename} is not named by its SHA-256.`);
      if (!(await readFile(this.at(this.styles), MaterialSymbols.ENCODING)).includes(`${this.fontsAddress}${filename}`))
        problems.push(`${this.styles} does not load ${filename}.`);
      if (source[1] !== MaterialSymbols.sourceAddress(await this.iconNamesAsync()))
        problems.push("The icons the site draws differ from the recorded subset; run npm run symbols.");
    }
    if (!(await readFile(this.at(this.license), MaterialSymbols.ENCODING).catch(() => "")).includes("Apache License"))
      problems.push(`${this.license} does not hold the Apache 2.0 license.`);
    if (problems.length > 0)
      throw new Error(problems.join("\n"));
    console.log("The Material Symbols subset matches its recorded SHA-256, its notice and the icons the site draws.");
  }

  // What is wrong with one built page: each glyph it draws that the recorded subset lacks, and each copy of the symbol font it loads
  // other than the recorded subset, given the glyphs drawnGlyphs read and the fonts loadedFonts read.
  public async findPageProblemsAsync(page: string, drawn: readonly string[], fonts: readonly string[]): Promise<readonly string[]> {
    const notice = await readFile(this.at(this.notice), MaterialSymbols.ENCODING);
    const record = MaterialSymbols.RECORD.exec(notice)?.[2];
    const source = MaterialSymbols.SOURCE.exec(notice)?.[1];
    if (Object.isUndefined(record) || Object.isUndefined(source))
      return [`${this.notice} records no subset, so ${page} can't be checked.`];
    const subset = new Set(new URL(source).searchParams.get("icon_names")?.split(",") ?? []);
    const missing = drawn.filter(t => !subset.has(t));
    const others = fonts.filter(t => {
      const name = path.posix.basename(new URL(t).pathname);
      return name.includes("material-symbols") && name !== record;
    });
    return [
      ...missing.length === 0 ? [] : [`${page} draws ${missing.join(", ")}, which the subset ${record} lacks; run npm run symbols.`],
      ...others.map(t => `${page} loads ${t}, a copy of the symbol font other than the subset ${record}.`)
    ];
  }

  private async iconNamesAsync(): Promise<Set<string>> {
    const names = await this.kitIconNamesAsync();
    for (const name of this.names)
      names.add(name);
    await this.collectAsync(this.at(this.code), names);
    return names;
  }

  // The icons the site's templates draw or hand its parts, and the glyphs its code keeps by name.
  private async collectAsync(directory: string, names: Set<string>): Promise<void> {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory())
        await this.collectAsync(filename, names);
      else if (filename.endsWith(".html")) {
        const text = await readFile(filename, MaterialSymbols.ENCODING);
        for (const name of [...MaterialSymbols.groupsOf(text, MaterialSymbols.DRAWN_ICON), ...MaterialSymbols.groupsOf(text, MaterialSymbols.GIVEN_ICON)])
          names.add(name);
      }
      else if (filename.endsWith(".ts"))
        for (const name of MaterialSymbols.groupsOf(await readFile(filename, MaterialSymbols.ENCODING), MaterialSymbols.KEPT_GLYPH))
          names.add(name);
    }
  }

  // The glyphs the kit's parts the site's code imports can draw: the union of their lists in the kit's glyphs.json. A name the
  // site imports that is no part, such as a model or a type, has no list there, and a part the site shows only in the whole font
  // adds nothing.
  private async kitIconNamesAsync(): Promise<Set<string>> {
    const parts = MaterialSymbols.field(await this.kitGlyphListAsync(), "parts");
    if (!Object.isObject(parts))
      throw new Error(`${this.kitGlyphs} lists no parts.`);
    const lists = new Map(Object.entries(parts));
    const imported = new Set<string>();
    await this.collectKitImportsAsync(this.at(this.code), imported);
    const names = new Set<string>();
    for (const part of imported) {
      if (!lists.has(part) || this.wholeFontParts.has(part))
        continue;
      const list = lists.get(part);
      if (!Array.isArray(list))
        throw new Error(`${this.kitGlyphs} lists ${part}'s glyphs as something other than a list.`);
      const glyphs: readonly unknown[] = list;
      for (const glyph of glyphs) {
        if (!Object.isString(glyph))
          throw new Error(`${this.kitGlyphs} lists ${part}'s glyphs as something other than names.`);
        names.add(glyph);
      }
    }
    return names;
  }

  // The kit's glyphs.json, which kits from 0.0.37 on publish.
  private async kitGlyphListAsync(): Promise<unknown> {
    let text: string;
    try {
      text = await readFile(this.at(this.kitGlyphs), MaterialSymbols.ENCODING);
    }
    catch (error) {
      throw new Error(`${this.kitGlyphs} can't be read; the site needs ${MaterialSymbols.KIT_NAME} 0.0.37 or later.`, { cause: error });
    }
    try {
      return JSON.parse(text);
    }
    catch (error) {
      throw new Error(`${this.kitGlyphs} isn't JSON.`, { cause: error });
    }
  }

  private async collectKitImportsAsync(directory: string, imported: Set<string>): Promise<void> {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory())
        await this.collectKitImportsAsync(filename, imported);
      else if (filename.endsWith(".ts"))
        for (const list of MaterialSymbols.groupsOf(await readFile(filename, MaterialSymbols.ENCODING), MaterialSymbols.KIT_IMPORT))
          for (const name of list.split(","))
            imported.add(name.trim());
    }
  }

  private at(relative: string): string {
    return path.join(this.root, relative);
  }

  // The notice as it stands, or none when there is no file yet; any other failure to read it stops the refresh, so a notice it
  // couldn't read is never written over.
  private async noticeTextAsync(): Promise<string> {
    try {
      return await readFile(this.at(this.notice), MaterialSymbols.ENCODING);
    }
    catch (error) {
      if (error instanceof Error && "code" in error && error.code === MaterialSymbols.MISSING_FILE)
        return "";
      throw error;
    }
  }

  // The notice with the subset's record at its top, in place of the old one, and every other line in it kept, in its order.
  private noticeOf(notice: string, filename: string, digest: string, address: string): string {
    const record = [
      `Material Symbols is from Google material-design-icons, under the Apache 2.0 license in ${MaterialSymbols.LICENSE}.`,
      `The site serves a subset of it, ${path.posix.join(this.fonts, filename)}, holding only the icons it draws; refresh it with npm run symbols after adding an icon.`,
      `SHA-256: ${digest}  ${filename}`,
      `Source: ${address}`
    ];
    const others = notice.split(MaterialSymbols.LINES).filter(t => t !== "" && !MaterialSymbols.RECORD_LINE.test(t));
    return [...record, ...others, ""].join("\n");
  }

  // The first group of each match of a pattern in a text.
  private static groupsOf(text: string, pattern: RegExp): readonly string[] {
    return [...text.matchAll(pattern)].flatMap(t => t[1] ?? []);
  }

  // A JSON object's field, or undefined when the value isn't an object or has no such field.
  private static field(value: unknown, key: string): unknown {
    return Object.isObject(value) ? new Map(Object.entries(value)).get(key) : undefined;
  }

  private static sourceAddress(names: ReadonlySet<string>): string {
    return `${MaterialSymbols.SOURCE_ADDRESS}${[...names].sort().join(",")}${MaterialSymbols.SOURCE_END}`;
  }

  private static sha256(bytes: Buffer): string {
    return createHash("sha256").update(bytes).digest("hex");
  }
}
