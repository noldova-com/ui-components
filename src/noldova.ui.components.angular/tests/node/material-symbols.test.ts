/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { UiComponentsException } from "../../src/app/exceptions/ui-components.exception.ts";
import { MaterialSymbols, MaterialSymbolsException, MaterialSymbolsSite } from "../../src/api/symbols.ts";

const font = Buffer.from("wOF2 a subset of two icons");
const digest = createHash("sha256").update(font).digest("hex");
const filename = `material-symbols-${digest.slice(0, 8)}.woff2`;
const source =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0&icon_names=arrow_forward,close,dark_mode,desktop_windows,download,light_mode,menu,search&display=swap";
const changed = "The icons the site draws differ from the recorded subset; run npm run symbols.";
const kitGlyphs = "node_modules/@noldova/ui.components.angular/glyphs.json";

// A site that names icons its code builds, which no template or field shows.
class NamingSite extends MaterialSymbolsSite {
  public override readonly names: readonly string[];

  public constructor(root: string, names: readonly string[]) {
    super(root);
    this.names = names;
  }
}

// A site that shows some of the kit's parts only on pages that load the whole font.
class WholeFontSite extends MaterialSymbolsSite {
  public override readonly wholeFontParts: readonly string[];

  public constructor(root: string, wholeFontParts: readonly string[]) {
    super(root);
    this.wholeFontParts = wholeFontParts;
  }
}

// A site whose pages also show code from a folder outside its own.
class MoreCodeSite extends MaterialSymbolsSite {
  public override readonly moreCode: readonly string[] = ["shared"];
}

// A site that keeps its code, stylesheet, font, notice and the kit's glyphs.json in folders of its own.
class OwnFoldersSite extends MaterialSymbolsSite {
  public override readonly code: string = "site";
  public override readonly styles: string = "site/theme.css";
  public override readonly fonts: string = "web/fonts";
  public override readonly licenses: string = "web/notices";
  public override readonly fontsAddress: string = "/static/";
  public override readonly kitGlyphs: string = "kit/glyphs.json";
}

// A site whose subset agrees with its record, its notice and its code; each test breaks one of them.
class Site {
  public readonly root: string;

  public constructor(root: string) {
    this.root = root;
  }

  public static async createAsync(): Promise<Site> {
    const site = new Site(await mkdtemp(path.join(tmpdir(), "material-symbols-")));
    await site.writeAsync(`public/assets/fonts/${filename}`, font);
    await site.writeAsync("public/assets/licenses/README.txt", Site.notice(digest, filename, source));
    await site.writeAsync("public/assets/licenses/MATERIAL-SYMBOLS-LICENSE.txt", "Apache License\nVersion 2.0\n");
    await site.writeAsync("src/styles.css", `@font-face { src: url('/assets/fonts/${filename}'); }\n`);
    await site.writeAsync("src/app/page.html", "<span class=\"material-symbols-rounded symbol\" aria-hidden=\"true\">arrow_forward</span>\n");
    await site.writeAsync("src/resources.ts", "export class Resources {}\n");
    await site.writeAsync("src/app/frame.ts", "import { SiteHeaderComponent, SiteLink } from \"@noldova/ui.components.angular/site\";\n");
    await site.writeAsync("src/app/page.ts",
      "import type { IconName } from \"@noldova/ui.components.angular\";\nimport { ButtonComponent } from \"@noldova/ui.components.angular\";\nimport { SiteLink } from \"@noldova/ui.components.angular/site\";\n");
    await site.writeKitGlyphsAsync({
      ButtonComponent: [],
      SiteCanvasComponent: ["zoom_in"],
      SiteHeaderComponent: ["close", "dark_mode", "desktop_windows", "download", "light_mode", "menu", "search"]
    });
    return site;
  }

  public async writeKitAsync(relative: string, content: string): Promise<void> {
    await this.writeAsync(`node_modules/@noldova/ui.components.angular/${relative}`, content);
  }

  public async writeKitGlyphsAsync(parts: Readonly<Record<string, readonly unknown[]>>, models: Readonly<Record<string, unknown>> = {}): Promise<void> {
    await this.writeKitAsync("glyphs.json", JSON.stringify({ parts, models }));
  }

  public static notice(sha: string, name: string, address: string): string {
    return `Material Symbols\nSHA-256: ${sha}  ${name}\nSource: ${address}\n`;
  }

  public async writeAsync(relative: string, content: string | Buffer): Promise<void> {
    const file = path.join(this.root, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
  }

  public async removeAsync(relative: string): Promise<void> {
    await rm(path.join(this.root, relative));
  }

  public symbols(site: MaterialSymbolsSite = new MaterialSymbolsSite(this.root)): MaterialSymbols {
    return new MaterialSymbols(site);
  }

  public async refusalAsync(site: MaterialSymbolsSite = new MaterialSymbolsSite(this.root)): Promise<string> {
    try {
      await this.symbols(site).checkAsync();
    }
    catch (error) {
      if (error instanceof MaterialSymbolsException)
        return error.message;
      throw error;
    }
    return "";
  }
}

describe("MaterialSymbols.checkAsync", () => {
  let site: Site | null = null;

  beforeEach(async () => {
    site = await Site.createAsync();
    mock.method(console, "log", () => undefined);
  });

  afterEach(async () => {
    mock.restoreAll();
    if (!Object.isNull(site))
      await rm(site.root, { recursive: true, force: true });
  });

  const current = (): Site => {
    assert.ok(!Object.isNull(site));
    return site;
  };

  it("passes a subset that agrees with its record, its notice and its code", async () => {
    assert.equal(await current().refusalAsync(), "");
  });

  it("checks, and changes nothing, when the command line asks with --check", async () => {
    await current().writeAsync("public/assets/licenses/README.txt", "Material Symbols\n");

    await assert.rejects(current().symbols().runAsync(["--check"]), { name: "MaterialSymbolsException", message: "public/assets/licenses/README.txt records no SHA-256 or source." });
    assert.equal(await readFile(path.join(current().root, "public/assets/licenses/README.txt"), "utf8"), "Material Symbols\n");
  });

  it("refuses a fonts folder with no font", async () => {
    await current().removeAsync(`public/assets/fonts/${filename}`);
    assert.equal(await current().refusalAsync(), `public/assets/fonts holds no font, not only the recorded ${filename}.`);
  });

  it("reads the icons of templates in folders under the code too", async () => {
    await current().writeAsync("src/app/home/home.html", "<span class=\"material-symbols-rounded\">star</span>\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads an icon a template gives a part by its icon attribute", async () => {
    await current().writeAsync("src/app/home/home.html", "<nol-site-card icon=\"rocket_launch\" title=\"Fast\" />\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads a drawn icon whose name holds a digit", async () => {
    await current().writeAsync("src/app/home/home.html", "<span class=\"material-symbols-rounded\">looks_3</span>\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads a given icon whose name holds a digit", async () => {
    await current().writeAsync("src/app/home/home.html", "<nol-site-card icon=\"filter_9_plus\" title=\"Nine\" />\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads a kept glyph whose name holds a digit", async () => {
    await current().writeAsync("src/resources.ts", "public static readonly stepGlyph: IconName = \"counter_2\";\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("fails as a MaterialSymbolsException, which is a UiComponentsException", async () => {
    await current().writeAsync("public/assets/licenses/README.txt", "Material Symbols\n");
    const failure = await current().symbols().checkAsync().then(() => null, (error: unknown) => error);
    assert.ok(failure instanceof MaterialSymbolsException);
    assert.ok(failure instanceof UiComponentsException);
    assert.equal(failure.name, "MaterialSymbolsException");
  });

  it("refuses a notice with no record", async () => {
    await current().writeAsync("public/assets/licenses/README.txt", "Material Symbols\n");
    assert.equal(await current().refusalAsync(), "public/assets/licenses/README.txt records no SHA-256 or source.");
  });

  it("refuses a font that is not the recorded one", async () => {
    await current().removeAsync(`public/assets/fonts/${filename}`);
    await current().writeAsync("public/assets/fonts/material-symbols-00000000.woff2", font);
    assert.equal(await current().refusalAsync(), `public/assets/fonts holds material-symbols-00000000.woff2, not only the recorded ${filename}.`);
  });

  it("refuses a second font beside the recorded one", async () => {
    await current().writeAsync("public/assets/fonts/material-symbols-00000000.woff2", font);
    assert.equal(await current().refusalAsync(),
      `public/assets/fonts holds ${[filename, "material-symbols-00000000.woff2"].sort().join(", ")}, not only the recorded ${filename}.`);
  });

  it("refuses a font whose bytes changed", async () => {
    await current().writeAsync(`public/assets/fonts/${filename}`, Buffer.from("wOF2 another subset"));
    assert.equal(await current().refusalAsync(), `${filename} does not match its recorded SHA-256.`);
  });

  it("refuses a font not named by its SHA-256", async () => {
    const other = "material-symbols-00000000.woff2";
    await current().removeAsync(`public/assets/fonts/${filename}`);
    await current().writeAsync(`public/assets/fonts/${other}`, font);
    await current().writeAsync("public/assets/licenses/README.txt", Site.notice(digest, other, source));
    await current().writeAsync("src/styles.css", `@font-face { src: url('/assets/fonts/${other}'); }\n`);
    assert.equal(await current().refusalAsync(), `${other} is not named by its SHA-256.`);
  });

  it("refuses styles that do not load the recorded font", async () => {
    await current().writeAsync("src/styles.css", "@font-face { src: url('/assets/fonts/material-symbols.woff2'); }\n");
    assert.equal(await current().refusalAsync(), `src/styles.css does not load ${filename}.`);
  });

  it("reads the glyphs the site's data names, which the kit's parts draw", async () => {
    await current().writeAsync("src/resources.ts", "const card = { glyph: \"undo\" };\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads a glyph the site's data keeps by name", async () => {
    await current().writeAsync("src/resources.ts", "public static readonly saveGlyph: IconName = \"save\";\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads a glyph the site's code keeps in a field whose name starts with glyph", async () => {
    await current().writeAsync("src/resources.ts", "export const parts = { glyphShield: \"shield\" };\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads the icons and glyphs of the other folders of code the site shows, and none of their kit imports", async () => {
    await current().writeAsync("shared/canvas.ts", "import { SiteCanvasComponent } from \"@noldova/ui.components.angular/site\";\n");
    assert.equal(await current().refusalAsync(new MoreCodeSite(current().root)), "");
    await current().writeAsync("shared/card.html", "<nol-site-card icon=\"rocket_launch\" title=\"Fast\" />\n");
    assert.equal(await current().refusalAsync(new MoreCodeSite(current().root)), changed);
    assert.equal(await current().refusalAsync(), "");
  });

  it("reads the glyphs.json list of a kit model the site's code imports, and none of a model it doesn't", async () => {
    const parts = { SiteHeaderComponent: ["close", "dark_mode", "desktop_windows", "download", "light_mode", "menu", "search"] };
    await current().writeKitGlyphsAsync(parts, { LinkReferenceAction: ["open_in_new"] });
    assert.equal(await current().refusalAsync(), "");
    await current().writeKitGlyphsAsync(parts, { SiteLink: ["open_in_new"] });
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads the lists of the kit models the other folders of code import by any path, and none of the parts they import", async () => {
    const parts = { SiteCanvasComponent: ["zoom_in"], SiteHeaderComponent: ["close", "dark_mode", "desktop_windows", "download", "light_mode", "menu", "search"] };
    await current().writeKitGlyphsAsync(parts, { LinkReferenceAction: ["open_in_new"] });
    await current().writeAsync("shared/canvas.ts", "import { SiteCanvasComponent } from \"../site/site-canvas.component.js\";\n");
    assert.equal(await current().refusalAsync(new MoreCodeSite(current().root)), "");
    await current().writeAsync("shared/references.ts", "import { LinkReferenceAction } from \"../models/link-reference-action.js\";\n");
    assert.equal(await current().refusalAsync(new MoreCodeSite(current().root)), changed);
    assert.equal(await current().refusalAsync(), "");
  });

  it("reads the glyphs.json of a kit from before models, which lists none", async () => {
    await current().writeKitAsync("glyphs.json", JSON.stringify({ parts: { SiteHeaderComponent: ["close", "dark_mode", "desktop_windows", "download", "light_mode", "menu", "search"] } }));
    assert.equal(await current().refusalAsync(), "");
  });

  it("reads a glyph the site's code keeps as a string by name", async () => {
    await current().writeAsync("src/resources.ts", "public static readonly menuGlyph: string = \"toc\";\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("passes the data's glyphs once the subset holds them", async () => {
    await current().writeAsync("src/resources.ts", "const card = { glyph: \"menu\" };\n");
    assert.equal(await current().refusalAsync(), "");
  });

  it("refuses templates that draw an icon the subset lacks", async () => {
    await current().writeAsync("src/app/other.html", "<span class=\"material-symbols-rounded symbol\" aria-hidden=\"true\">settings</span>\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("refuses a subset that holds an icon the site no longer draws", async () => {
    await current().writeAsync("src/app/page.html", "<p>No icons.</p>\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("reads the icons the site names itself", async () => {
    await current().writeAsync("src/app/page.html", "<p>No icons.</p>\n");
    assert.equal(await current().refusalAsync(new NamingSite(current().root, ["arrow_forward"])), "");
    assert.equal(await current().refusalAsync(new NamingSite(current().root, ["arrow_forward", "star"])), changed);
  });

  it("reads the union of the glyphs.json lists of the kit's parts the site imports, the header's search included, and none of the parts it doesn't", async () => {
    assert.equal(await current().refusalAsync(), "");
  });

  it("refuses a subset that lacks a glyph a kit part's list gained", async () => {
    await current().writeKitGlyphsAsync({ SiteHeaderComponent: ["arrow_back", "close", "dark_mode", "desktop_windows", "download", "light_mode", "menu", "search"] });
    assert.equal(await current().refusalAsync(), changed);
  });

  it("refuses a subset that lacks the glyphs of a kit part the site begins to import", async () => {
    await current().writeAsync("src/app/canvas.ts", "import { SiteCanvasComponent } from \"@noldova/ui.components.angular/site\";\n");
    assert.equal(await current().refusalAsync(), changed);
  });

  it("leaves out the lists of the kit parts the site shows only in the whole font, and only theirs", async () => {
    await current().writeAsync("src/app/canvas.ts", "import { SiteCanvasComponent } from \"@noldova/ui.components.angular/site\";\n");
    assert.equal(await current().refusalAsync(new WholeFontSite(current().root, ["SiteCanvasComponent"])), "");
    assert.equal(await current().refusalAsync(new WholeFontSite(current().root, ["SiteCanvasComponent", "SiteHeaderComponent"])), changed);
  });

  it("reads the site's own folders, stylesheet, font address and glyphs.json", async () => {
    await current().writeAsync(`web/fonts/${filename}`, font);
    await current().writeAsync("web/notices/README.txt", Site.notice(digest, filename, source));
    await current().writeAsync("web/notices/MATERIAL-SYMBOLS-LICENSE.txt", "Apache License\n");
    await current().writeAsync("site/theme.css", `@font-face { src: url('/static/${filename}'); }\n`);
    await current().writeAsync("site/app/page.html", "<span class=\"material-symbols-rounded\">arrow_forward</span>\n");
    await current().writeAsync("site/app/frame.ts", "import { SiteHeaderComponent } from \"@noldova/ui.components.angular/site\";\n");
    await current().writeAsync("kit/glyphs.json", JSON.stringify({ parts: { SiteHeaderComponent: ["close", "dark_mode", "desktop_windows", "download", "light_mode", "menu", "search"] } }));
    await rm(path.join(current().root, "src"), { recursive: true });
    await rm(path.join(current().root, "public"), { recursive: true });
    await rm(path.join(current().root, "node_modules"), { recursive: true });

    assert.equal(await current().refusalAsync(new OwnFoldersSite(current().root)), "");
  });

  it("stops when the installed kit publishes no glyphs.json", async () => {
    await current().removeAsync(kitGlyphs);
    await assert.rejects(current().symbols().checkAsync(), { name: "MaterialSymbolsException", message: `${kitGlyphs} can't be read; the site needs @noldova/ui.components.angular 0.0.37 or later.` });
  });

  it("stops when the kit's glyphs.json lists no parts", async () => {
    await current().writeKitAsync("glyphs.json", "{}");
    await assert.rejects(current().symbols().checkAsync(), { name: "MaterialSymbolsException", message: `${kitGlyphs} lists no parts.` });
  });

  it("stops when the kit's glyphs.json is no object", async () => {
    await current().writeKitAsync("glyphs.json", "7");
    await assert.rejects(current().symbols().checkAsync(), { name: "MaterialSymbolsException", message: `${kitGlyphs} lists no parts.` });
  });

  it("stops when the kit's glyphs.json lists a part's glyphs as anything but names", async () => {
    await current().writeKitGlyphsAsync({ SiteHeaderComponent: ["close", 7] });
    await assert.rejects(current().symbols().checkAsync(), { name: "MaterialSymbolsException", message: `${kitGlyphs} lists SiteHeaderComponent's glyphs as something other than names.` });
  });

  it("stops when the kit's glyphs.json lists a part's glyphs as anything but a list", async () => {
    await current().writeKitAsync("glyphs.json", JSON.stringify({ parts: { ButtonComponent: [], SiteHeaderComponent: "close" } }));
    await assert.rejects(current().symbols().checkAsync(), { name: "MaterialSymbolsException", message: `${kitGlyphs} lists SiteHeaderComponent's glyphs as something other than a list.` });
  });

  it("stops when the kit's glyphs.json lists its models as anything but an object", async () => {
    await current().writeKitAsync("glyphs.json", JSON.stringify({ parts: { SiteHeaderComponent: [] }, models: 7 }));
    await assert.rejects(current().symbols().checkAsync(), { name: "MaterialSymbolsException", message: `${kitGlyphs} lists its models as something other than an object.` });
  });

  it("stops when the kit's glyphs.json lists a model's glyphs as anything but a list", async () => {
    await current().writeKitGlyphsAsync({ SiteHeaderComponent: [] }, { SiteLink: "open_in_new" });
    await assert.rejects(current().symbols().checkAsync(), { name: "MaterialSymbolsException", message: `${kitGlyphs} lists SiteLink's glyphs as something other than a list.` });
  });

  it("stops when the kit's glyphs.json isn't JSON", async () => {
    await current().writeKitAsync("glyphs.json", "{ \"parts\": ");
    await assert.rejects(current().symbols().checkAsync(), { name: "MaterialSymbolsException", message: `${kitGlyphs} isn't JSON.` });
  });

  it("refuses a missing license", async () => {
    await current().removeAsync("public/assets/licenses/MATERIAL-SYMBOLS-LICENSE.txt");
    assert.equal(await current().refusalAsync(), "public/assets/licenses/MATERIAL-SYMBOLS-LICENSE.txt does not hold the Apache 2.0 license.");
  });
});

describe("MaterialSymbols.findPageProblemsAsync", () => {
  let site: Site | null = null;

  beforeEach(async () => {
    site = await Site.createAsync();
  });

  afterEach(async () => {
    if (!Object.isNull(site))
      await rm(site.root, { recursive: true, force: true });
  });

  const current = (): Site => {
    assert.ok(!Object.isNull(site));
    return site;
  };

  it("finds nothing wrong with a page that draws only the subset's glyphs and loads only the subset", async () => {
    assert.deepEqual(await current().symbols().findPageProblemsAsync("/", ["close", "menu"], [`https://docs.test/assets/fonts/${filename}`, "https://docs.test/media/noldova-sans.woff2"]), []);
  });

  it("names each glyph a page draws that the subset lacks", async () => {
    assert.deepEqual(await current().symbols().findPageProblemsAsync("/a", ["close", "star", "zoom_in"], []),
      [`/a draws star, zoom_in, which the subset ${filename} lacks; run npm run symbols.`]);
  });

  it("names each other copy of the symbol font a page loads, such as the whole font the kit's stylesheet brings", async () => {
    const whole = "https://docs.test/media/material-symbols-rounded-2PAJMT5W.woff2";
    assert.deepEqual(await current().symbols().findPageProblemsAsync("/b", [], [whole, `https://docs.test/assets/fonts/${filename}`]),
      [`/b loads ${whole}, a copy of the symbol font other than the subset ${filename}.`]);
  });

  it("says a page can't be checked when the notice records no subset", async () => {
    await current().writeAsync("public/assets/licenses/README.txt", "Material Symbols\n");
    assert.deepEqual(await current().symbols().findPageProblemsAsync("/c", ["close"], []),
      ["public/assets/licenses/README.txt records no subset, so /c can't be checked."]);
  });

  it("names every glyph a page draws when the recorded source names no icons", async () => {
    await current().writeAsync("public/assets/licenses/README.txt", Site.notice(digest, filename, "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded"));
    assert.deepEqual(await current().symbols().findPageProblemsAsync("/d", ["close"], []),
      [`/d draws close, which the subset ${filename} lacks; run npm run symbols.`]);
  });
});

// A refresh whose download from one service fails: what goes wrong, the addresses it changes, the answer they get and the
// error the refresh stops with.
class RefreshFailure {
  public readonly problem: string;
  public readonly message: string;
  private readonly prefix: string;
  private readonly changed: () => Response;

  public constructor(problem: string, prefix: string, changed: () => Response, message: string) {
    this.problem = problem;
    this.prefix = prefix;
    this.changed = changed;
    this.message = message;
  }

  public answer(address: string): Response | null {
    return address.startsWith(this.prefix) ? this.changed() : null;
  }
}

describe("MaterialSymbols.refreshAsync", () => {
  const refreshed = Buffer.from("wOF2 a refreshed subset");
  const refreshedDigest = createHash("sha256").update(refreshed).digest("hex");
  const refreshedName = `material-symbols-${refreshedDigest.slice(0, 8)}.woff2`;
  const others = [
    "Noldova Sans and Noldova Mono come with the @noldova/ui.components.angular package; the build copies their SIL Open Font Licenses into this folder.",
    "SHA-256: 58d7237ab77e9ed8d5f8b297577bf673b21c1fe6a1610d6f1bc8598e886d18c6  cursor-light.svg"
  ];
  let site: Site | null = null;

  // The answers of Google Fonts and GitHub to the refresh, each as the service gives it unless failure changes it.
  const answer = (address: string, failure: RefreshFailure | null = null): Response => {
    const changedAnswer = failure?.answer(address) ?? null;
    if (!Object.isNull(changedAnswer))
      return changedAnswer;
    if (address.startsWith("https://fonts.googleapis.com/"))
      return new Response("@font-face { src: url(https://fonts.gstatic.com/s/subset.woff2) format('woff2'); }");
    if (address.startsWith("https://fonts.gstatic.com/"))
      return new Response(refreshed);
    return new Response("Apache License\nVersion 2.0\n");
  };
  const addressOf = (input: string | URL | Request): string => input instanceof Request ? input.url : String(input);

  beforeEach(async () => {
    site = await Site.createAsync();
    mock.method(console, "log", () => undefined);
    mock.method(globalThis, "fetch", (input: string | URL | Request) => Promise.resolve(answer(addressOf(input))));
  });

  afterEach(async () => {
    mock.restoreAll();
    if (!Object.isNull(site))
      await rm(site.root, { recursive: true, force: true });
  });

  const current = (): Site => {
    assert.ok(!Object.isNull(site));
    return site;
  };

  const failures: readonly RefreshFailure[] = [
    new RefreshFailure("the font stylesheet answers 503", "https://fonts.googleapis.com/", () => new Response("", { status: 503 }), "Font stylesheet download failed: 503"),
    new RefreshFailure("the stylesheet names no Google Fonts font", "https://fonts.googleapis.com/", () => new Response("@font-face { src: url(https://example.com/a.woff2); }"),
      "Expected an official Google Fonts font URL."),
    new RefreshFailure("the font answers 404", "https://fonts.gstatic.com/", () => new Response("", { status: 404 }), "Font download failed: 404"),
    new RefreshFailure("the font is no WOFF2", "https://fonts.gstatic.com/", () => new Response("GIF89a"), "Expected a WOFF2 font."),
    new RefreshFailure("the license answers 500", "https://raw.githubusercontent.com/", () => new Response("", { status: 500 }), "Material Symbols license download failed.")
  ];
  for (const failure of failures)
    it(`stops, with nothing recorded, when ${failure.problem}`, async () => {
      mock.restoreAll();
      mock.method(globalThis, "fetch", (input: string | URL | Request) => Promise.resolve(answer(addressOf(input), failure)));
      const before = await readFile(path.join(current().root, notice), "utf8");

      await assert.rejects(current().symbols().refreshAsync(), { name: "MaterialSymbolsException", message: failure.message });
      assert.equal(await readFile(path.join(current().root, notice), "utf8"), before);
    });

  // The subset's record exactly as the refresh writes it, for a font and the address it came from.
  const record = (fontName: string, sha: string, address: string): string[] => [
    "Material Symbols is from Google material-design-icons, under the Apache 2.0 license in MATERIAL-SYMBOLS-LICENSE.txt.",
    `The site serves a subset of it, /assets/fonts/${fontName}, holding only the icons it draws; refresh it with npm run symbols after adding an icon.`,
    `SHA-256: ${sha}  ${fontName}`,
    `Source: ${address}`
  ];
  const notice = "public/assets/licenses/README.txt";
  const expected = [...record(refreshedName, refreshedDigest, source), ...others, ""].join("\n");

  const refreshNoticeAsync = async (before: string): Promise<string> => {
    await current().writeAsync(notice, before);
    await current().symbols().refreshAsync();
    return readFile(path.join(current().root, notice), "utf8");
  };

  it("refreshes the subset when the command line asks for no check, and points the stylesheet at it alone", async () => {
    await current().writeAsync(notice, [...record(filename, digest, source), ""].join("\n"));

    await current().symbols().runAsync([]);

    assert.equal(await readFile(path.join(current().root, notice), "utf8"), [...record(refreshedName, refreshedDigest, source), ""].join("\n"));
    assert.equal(await readFile(path.join(current().root, "src/styles.css"), "utf8"), `@font-face { src: url('/assets/fonts/${refreshedName}'); }\n`);
    await assert.rejects(stat(path.join(current().root, `public/assets/fonts/${filename}`)), { code: "ENOENT" });
  });

  it("keeps the other notices, in their order, under the new record, when the old record comes first", async () => {
    assert.equal(await refreshNoticeAsync([...record(filename, digest, source), ...others, ""].join("\n")), expected);
    assert.equal(await current().refusalAsync(), "");
  });

  it("keeps the other notices, in their order, under the new record, when the old record comes last", async () => {
    assert.equal(await refreshNoticeAsync([...others, ...record(filename, digest, source), ""].join("\n")), expected);
  });

  it("writes the new record alone in place of an old record alone", async () => {
    assert.equal(await refreshNoticeAsync([...record(filename, digest, source), ""].join("\n")), [...record(refreshedName, refreshedDigest, source), ""].join("\n"));
  });

  it("reads a notice with CRLF endings and writes it with LF, the old record gone", async () => {
    assert.equal(await refreshNoticeAsync([...record(filename, digest, source), ...others, ""].join("\r\n")), expected);
  });

  it("writes the record alone, and the license beside it, when there is no notice or licenses folder yet", async () => {
    await rm(path.join(current().root, "public/assets/licenses"), { recursive: true });
    await current().symbols().refreshAsync();
    assert.equal(await readFile(path.join(current().root, notice), "utf8"), [...record(refreshedName, refreshedDigest, source), ""].join("\n"));
    assert.equal(await current().refusalAsync(), "");
  });

  it("stops on a notice it can't read, and writes nothing in its place", async () => {
    await current().removeAsync(notice);
    await mkdir(path.join(current().root, notice));
    await assert.rejects(current().symbols().refreshAsync(), { code: "EISDIR", syscall: "read" });
    assert.ok((await stat(path.join(current().root, notice))).isDirectory(), "the notice is untouched");
  });
});
