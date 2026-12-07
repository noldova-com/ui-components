/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DOCUMENT, Injector, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { commands, page } from "vitest/browser";

import { SiteFooterComponent } from "../../../../src/app/components/site-footer/site-footer.component";
import { SiteWordmarkSize } from "../../../../src/app/enums/site-wordmark-size";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { SiteLink } from "../../../../src/app/models/site-link";
import { SiteLinkGroup } from "../../../../src/app/models/site-link-group";
import { SiteStageService } from "../../../../src/app/services/site-stage.service";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { PointerTargetFixture } from "../../../fixtures/pointer-target.fixture";

const wordmark = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 3'%3E%3Crect width='20' height='3'/%3E%3C/svg%3E";
const darkWordmark = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 3'%3E%3Crect width='20' height='3' fill='%23ffffff'/%3E%3C/svg%3E";
const mark = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1'/%3E%3C/svg%3E";
const darkMark = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 2 2'%3E%3Crect width='2' height='2'/%3E%3C/svg%3E";

@Component({
  imports: [SiteFooterComponent],
  template: `
    @if (notice(); as text) {
      <nol-site-footer [wordmark]="wordmark()" [wordmarkRatio]="wordmarkRatio()" [name]="name()" homeHref="/example" [line]="line()" [groups]="groups()" [notice]="text" [finePrint]="finePrint()" [wide]="wide()"><a class="extra" href="#privacy">Privacy</a></nol-site-footer>
    } @else {
      <nol-site-footer [wordmark]="wordmark()" [wordmarkDark]="wordmarkDark()" [wordmarkRatio]="wordmarkRatio()" [name]="name()" [homeLabel]="homeLabel()" [icon]="icon()" [iconDark]="iconDark()" [iconRatio]="iconRatio()" [wordmarkSize]="size()" [line]="line()" [groups]="groups()" [finePrint]="finePrint()" [wide]="wide()" />
    }
  `
})
class SiteFooterHostComponent {
  public readonly wordmark = signal(wordmark);
  public readonly wordmarkDark = signal<string | null>(null);
  public readonly wordmarkRatio = signal(20 / 3);
  public readonly name = signal<string | null>("Example");
  public readonly homeLabel = signal<string | null>(null);
  public readonly icon = signal<string | null>(null);
  public readonly iconDark = signal<string | null>(null);
  public readonly iconRatio = signal(1);
  public readonly size = signal(SiteWordmarkSize.Small);
  public readonly line = signal<string | null>("Build what you need.");
  public readonly groups = signal<readonly SiteLinkGroup[]>([
    new SiteLinkGroup("Product", [new SiteLink("Download", "#download"), new SiteLink("Releases", "#releases", true)]),
    new SiteLinkGroup("Resources", [new SiteLink("Docs", "#docs")]),
    new SiteLinkGroup("Company", [new SiteLink("About", "#about"), new SiteLink("Contact", "#contact")])
  ]);
  public readonly notice = signal<string | null>(null);
  public readonly finePrint = signal<string | null>(null);
  public readonly wide = signal(false);
}

describe("SiteFooterComponent", () => {
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  let fixture: ComponentFixture<SiteFooterHostComponent>;

  async function renderAsync(change: (host: SiteFooterHostComponent) => void = () => undefined, theme = AppearanceFixture.themes[0], mode = AppearanceFixture.modes[0]): Promise<void> {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(SiteFooterHostComponent);
    change(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const footer = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-site-footer");
  const part = (selector: string): HTMLElement => DomFixture.one(footer(), selector);
  const all = (selector: string): HTMLElement[] => DomFixture.all(footer(), selector);
  const box = (selector: string): DOMRect => part(selector).getBoundingClientRect();
  const edges = (): DOMRect => footer().getBoundingClientRect();
  const shownNotice = (): HTMLElement => DomFixture.present(all(".nol-site-footer-notice").find(t => t.getClientRects().length > 0));
  // The name of each link the footer shows, in the order a reader and Tab reach them.
  const linkNames = (): readonly string[] => all("a").filter(t => t.getClientRects().length > 0).map(t => t.getAttribute("aria-label") ?? t.textContent?.trim() ?? "");
  const color = (key: string): string => AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, key);

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
    await page.viewport(viewport.width, viewport.height);
    document.documentElement.removeAttribute("data-nol-theme-mode");
  });

  it("reserves the wordmark's width from the ratio the site passes before its file loads", async () => {
    await renderAsync(t => {
      t.wordmark.set("data:image/svg+xml,unreadable");
      t.wordmarkRatio.set(4);
    });
    const image = DomFixture.oneOf(footer(), "img.nol-site-wordmark-size", HTMLImageElement);
    const size = DomFixture.one(footer(), ".nol-site-wordmark").getBoundingClientRect();

    expect(image.naturalWidth).toBe(0);
    AppearanceFixture.expectPixels(size.height, AppearanceFixture.measureLook("site-wordmark"));
    AppearanceFixture.expectPixels(size.width, size.height * 4);
  });

  it("reserves the icon's width from the ratio the site passes before its file loads, the wordmark a space-3 step after it", async () => {
    await renderAsync(t => {
      t.icon.set("data:image/svg+xml,unreadable");
      t.iconRatio.set(2);
    });
    const image = DomFixture.oneOf(footer(), "img.nol-site-lockup-icon", HTMLImageElement);
    const glyph = image.getBoundingClientRect();
    const size = AppearanceFixture.measureLook("site-wordmark");

    expect(image.naturalWidth).toBe(0);
    AppearanceFixture.expectPixels(glyph.height, size);
    AppearanceFixture.expectPixels(glyph.width, size * 2);
    AppearanceFixture.expectPixels(DomFixture.one(footer(), ".nol-site-wordmark").getBoundingClientRect().left - glyph.right, AppearanceFixture.measureLook("space-3"));
  });

  for (const size of [SiteWordmarkSize.Small, SiteWordmarkSize.Large])
    it(`draws the product's icon before the wordmark as the header's lockup does, a square as high as the wordmark on its lines, a space-3 step before it, inside the link home, with a ${size} wordmark`, async () => {
      await renderAsync(t => {
        t.icon.set(mark);
        t.size.set(size);
        t.name.set(null);
        t.homeLabel.set("Example home");
      });
      const glyph = DomFixture.oneOf(footer(), "img.nol-site-lockup-icon", HTMLImageElement);
      const icon = glyph.getBoundingClientRect();
      const word = box(".nol-site-wordmark");
      const link = box(".nol-site-lockup-link");

      AppearanceFixture.expectPixels(icon.width, word.height);
      AppearanceFixture.expectPixels(icon.height, word.height);
      AppearanceFixture.expectPixels(icon.top, word.top);
      AppearanceFixture.expectPixels(word.left - icon.right, AppearanceFixture.measureLook("space-3"));
      expect([glyph.getAttribute("alt"), part(".nol-site-lockup-link").getAttribute("aria-label"), icon.left >= link.left - 1 / 32]).toEqual(["", "Example home", true]);
    });

  for (const mode of ["Light", "Dark"])
    it(`draws the ${mode === "Dark" ? "dark" : "light"} icon alone when the site passes both and the page is in ${mode} mode, and the one icon in either mode without a dark one`, async () => {
      await renderAsync(t => {
        t.icon.set(mark);
        t.iconDark.set(darkMark);
      });
      document.documentElement.setAttribute("data-nol-theme-mode", mode);
      const drawn = all(".nol-site-lockup-icon").filter(t => getComputedStyle(t).display !== "none").map(t => t.getAttribute("src"));
      fixture.destroy();
      await renderAsync(t => t.icon.set(mark));
      document.documentElement.setAttribute("data-nol-theme-mode", mode);
      const single = all(".nol-site-lockup-icon").filter(t => getComputedStyle(t).display !== "none").map(t => t.getAttribute("src"));

      expect([drawn, single]).toEqual([[mode === "Dark" ? darkMark : mark], [mark]]);
    });

  for (const mode of ["Light", "Dark"])
    it(`draws the ${mode === "Dark" ? "dark" : "light"} wordmark file alone, as it is, in the wordmark's box, when the site passes both and the page is in ${mode} mode`, async () => {
      await renderAsync(t => t.wordmarkDark.set(darkWordmark));
      document.documentElement.setAttribute("data-nol-theme-mode", mode);
      const word = part(".nol-site-wordmark");
      const box = word.getBoundingClientRect();
      const shown = DomFixture.allOf(word, "img", HTMLImageElement).filter(t => getComputedStyle(t).display !== "none");

      expect(shown.map(t => [t.getAttribute("src"), getComputedStyle(t).visibility])).toEqual([[mode === "Dark" ? darkWordmark : wordmark, "visible"]]);
      expect(getComputedStyle(word).maskImage).toBe("none");
      AppearanceFixture.expectPixels(box.height, AppearanceFixture.measureLook("site-wordmark"));
      AppearanceFixture.expectPixels(box.width, AppearanceFixture.measureLook("site-wordmark") * 20 / 3);
      for (const drawn of shown.map(t => t.getBoundingClientRect())) {
        AppearanceFixture.expectPixels(drawn.left, box.left);
        AppearanceFixture.expectPixels(drawn.width, box.width);
        AppearanceFixture.expectPixels(drawn.height, box.height);
      }
    });

  it("draws no icon without the product's icon", async () => {
    await renderAsync();

    expect(DomFixture.maybe(footer(), ".nol-site-lockup-icon")).toBeNull();
  });

  it("is the page's content information, on the window color with no border", async () => {
    await renderAsync();
    const style = getComputedStyle(footer());

    expect([footer().getAttribute("role"), style.backgroundColor, style.borderTopWidth]).toEqual(["contentinfo", color("window"), "0px"]);
  });

  it("links the lockup home, named for the product's home, with the line under it, muted at the message size with its line breaks", async () => {
    await renderAsync(t => t.line.set("Less copying between agents.\nMore work done."));
    const link = part(".nol-site-lockup-link");
    const line = getComputedStyle(part(".nol-site-footer-line"));
    const ratio = Number.parseFloat(DefaultTheme.theme.readLook("site-footer-line-height") ?? "");

    expect([link.getAttribute("href"), link.getAttribute("aria-label"), part(".nol-site-footer-line").textContent?.trim()]).toEqual(["/", "Example home", "Less copying between agents.\nMore work done."]);
    AppearanceFixture.expectPixels(box(".nol-site-footer-line").top - box("nol-site-lockup").bottom, AppearanceFixture.measureLook("site-footer-line-gap"));
    expect([line.color, line.whiteSpace]).toEqual([color("text-muted"), "pre-line"]);
    AppearanceFixture.expectPixels(Number.parseFloat(line.fontSize), AppearanceFixture.measureLook("text-message"));
    AppearanceFixture.expectPixels(Number.parseFloat(line.lineHeight), Number.parseFloat(line.fontSize) * ratio);
    AppearanceFixture.expectPixels(box(".nol-site-footer-line").height, Number.parseFloat(line.lineHeight) * 2);
  });

  it("draws no fine print by default, and a site's fine print as the last row, from the content's start, the footer's gap under the lockup and the groups, at its own small size and in the faint text color", async () => {
    await renderAsync();
    expect(DomFixture.maybe(footer(), ".nol-site-footer-fine-print")).toBeNull();

    await page.viewport(1280, 800);
    await renderAsync(t => t.finePrint.set("Product names, logos and trademarks belong to their owners."));
    const fine = box(".nol-site-footer-fine-print");
    const style = getComputedStyle(part(".nol-site-footer-fine-print"));
    const brand = box(".nol-site-footer-brand");
    const groups = box(".nol-site-footer-groups");

    expect([part(".nol-site-footer-fine-print").textContent?.trim(), part(".nol-site-footer-inner").lastElementChild?.className, style.color])
      .toEqual(["Product names, logos and trademarks belong to their owners.", "nol-site-footer-fine-print", color("text-faint")]);
    AppearanceFixture.expectPixels(fine.top - Math.max(brand.bottom, groups.bottom), AppearanceFixture.measureLook("site-footer-gap"));
    AppearanceFixture.expectPixels(fine.left, brand.left);
    expect(fine.right).toBeLessThanOrEqual(groups.right + 1 / 32);
    AppearanceFixture.expectPixels(Number.parseFloat(style.fontSize), AppearanceFixture.measureLook("site-footer-fine-print"));
    AppearanceFixture.expectPixels(Number.parseFloat(style.lineHeight), Number.parseFloat(style.fontSize) * 1.5);
  });

  for (const width of [90, 120])
    it(`keeps a long fine print to a reading measure, 58 digits, about 21.75rem or 75 characters, on a ${String(width)}rem window, from the lockup's edge`, async () => {
      const finePrint = "Product names, logos and trademarks belong to their owners, and naming them here is only to say which products work together; it implies no endorsement, partnership or affiliation of any kind.";
      await page.viewport(AppearanceFixture.toPixels(width), 800);
      await renderAsync(t => t.finePrint.set(finePrint));
      const element = part(".nol-site-footer-fine-print");
      const fine = element.getBoundingClientRect();
      const text = DomFixture.present(element.firstChild);
      const range = document.createRange();
      const tops: number[] = [];
      for (let i = 0; i < finePrint.length; i++) {
        range.setStart(text, (text.textContent ?? "").indexOf(finePrint) + i);
        range.setEnd(text, (text.textContent ?? "").indexOf(finePrint) + i + 1);
        tops.push(Math.round(range.getBoundingClientRect().top));
      }
      const longest = Math.max(...[...new Set(tops)].map(t => tops.filter(u => u === t).length));
      const digits = element.appendChild(document.createElement("span"));
      digits.style.setProperty("white-space", "pre");
      digits.textContent = "0".repeat(58);
      const measure = digits.getBoundingClientRect().width;
      digits.remove();

      AppearanceFixture.expectPixels(fine.width, measure);
      const rem = fine.width / AppearanceFixture.toPixels(1);
      AppearanceFixture.expectPixels(fine.left, box("nol-site-lockup").left);
      expect([rem >= 21.5, rem <= 22, longest <= 75, longest >= 60, new Set(tops).size > 2]).toEqual([true, true, true, true, true]);
    });

  for (const mode of AppearanceFixture.modes)
    it(`says the notice under the line beside the links on a 1280px window, and after the links, the footer's gap under them and above the fine print, on a 375px window, its links read in the order drawn, in ${mode} mode`, async () => {
      const finePrint = "Product names, logos and trademarks belong to their owners.";
      await page.viewport(1280, 800);
      await renderAsync(t => t.finePrint.set(finePrint), AppearanceFixture.themes[0], mode);
      const wide = shownNotice().getBoundingClientRect();
      const wideBrand = box(".nol-site-footer-brand");
      const wideLine = box(".nol-site-footer-line");
      const wideOrder = linkNames();

      await page.viewport(375, 800);
      await renderAsync(t => t.finePrint.set(finePrint), AppearanceFixture.themes[0], mode);
      const notice = shownNotice().getBoundingClientRect();
      const groups = box(".nol-site-footer-groups");
      const gap = AppearanceFixture.measureLook("site-footer-gap");

      expect([wide.bottom <= wideBrand.bottom + 1 / 32, notice.top >= groups.bottom, all(".nol-site-footer-notice").filter(t => t.getClientRects().length > 0).length])
        .toEqual([true, true, 1]);
      AppearanceFixture.expectPixels(wide.top - wideLine.bottom, AppearanceFixture.measureLook("site-footer-notice-gap"));
      AppearanceFixture.expectPixels(groups.top - box(".nol-site-footer-line").bottom, gap);
      AppearanceFixture.expectPixels(notice.top - groups.bottom, gap);
      AppearanceFixture.expectPixels(box(".nol-site-footer-fine-print").top - notice.bottom, gap);
      AppearanceFixture.expectPixels(notice.left, box("nol-site-lockup").left);
      AppearanceFixture.expectPixels(notice.height, Number.parseFloat(getComputedStyle(shownNotice()).lineHeight));
      expect([wideOrder, linkNames()]).toEqual([
        ["Example home", "Noldova", "Download", "Releases", "Docs", "About", "Contact"],
        ["Example home", "Download", "Releases", "Docs", "About", "Contact", "Noldova"]
      ]);
    });

  it("names every link it draws, an icon-only one by its label, on a wide and a phone's window", async () => {
    const groups = [new SiteLinkGroup("Connect", [new SiteLink("GitHub", "#github", false, mark), new SiteLink("X", "#x", false, mark, true), new SiteLink("Privacy", "#privacy")])];
    const names: (readonly string[])[] = [];
    for (const width of [1280, 375]) {
      await page.viewport(width, 800);
      await renderAsync(t => t.groups.set(groups));
      names.push(linkNames());
    }

    expect(names).toEqual([["Example home", "Noldova", "GitHub", "X", "Privacy"], ["Example home", "GitHub", "X", "Privacy", "Noldova"]]);
  });

  it("names the lockup's link with the label the site gives, and draws a product's own wordmark at the large size", async () => {
    await renderAsync(t => {
      t.name.set(null);
      t.homeLabel.set("Example home");
      t.size.set(SiteWordmarkSize.Large);
    });

    expect([part(".nol-site-lockup-link").getAttribute("aria-label"), DomFixture.maybe(footer(), ".nol-site-lockup-name")]).toEqual(["Example home", null]);
    // As high as the site header draws a product's wordmark, 9.125rem wide in its proportions.
    AppearanceFixture.expectPixels(box(".nol-site-wordmark").height, AppearanceFixture.toPixels(9.125 * 201.396 / 1335.64));
  });

  it("links the lockup where it is told, and draws no line without one", async () => {
    await renderAsync(t => {
      t.notice.set("Made by Noldova");
      t.line.set(null);
    });

    expect([part(".nol-site-lockup-link").getAttribute("href"), DomFixture.maybe(footer(), ".nol-site-footer-line")]).toEqual(["/example", null]);
  });

  it("draws each group as a navigation named by its title, its links in order with the current page marked", async () => {
    await renderAsync();

    expect(all(".nol-site-footer-group").map(t => [t.tagName, t.getAttribute("aria-label"), DomFixture.one(t, ".nol-site-footer-title").textContent?.trim()]))
      .toEqual([["NAV", "Product", "Product"], ["NAV", "Resources", "Resources"], ["NAV", "Company", "Company"]]);
    expect(all(".nol-site-footer-link").map(t => [t.textContent?.trim(), t.getAttribute("href"), t.getAttribute("aria-current")]))
      .toEqual([["Download", "#download", null], ["Releases", "#releases", "page"], ["Docs", "#docs", null], ["About", "#about", null], ["Contact", "#contact", null]]);
  });

  it("draws the titles muted in monospace capitals and the links in the text color, both at the message size on the site's line, each link at least a pointer target high", async () => {
    await renderAsync();
    const title = getComputedStyle(part(".nol-site-footer-title"));
    const link = getComputedStyle(part(".nol-site-footer-link"));
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--nol-font-mono").trim();

    expect([title.color, title.textTransform, title.fontFamily, link.color]).toEqual([color("text-muted"), "uppercase", mono, color("text")]);
    AppearanceFixture.expectPixels(Number.parseFloat(title.fontSize), AppearanceFixture.measureLook("text-message"));
    AppearanceFixture.expectPixels(part(".nol-site-footer-title").getBoundingClientRect().height, Number.parseFloat(title.fontSize) * Number.parseFloat(DefaultTheme.theme.readLook("site-line-height") ?? String.empty));
    AppearanceFixture.expectPixels(Number.parseFloat(link.fontSize), AppearanceFixture.measureLook("text-message"));
    AppearanceFixture.expectPixels(Number.parseFloat(link.lineHeight), Number.parseFloat(link.fontSize) * Number.parseFloat(DefaultTheme.theme.readLook("site-line-height") ?? String.empty));
    for (const each of all(".nol-site-footer-link"))
      expect(each.getBoundingClientRect().height).toBeGreaterThanOrEqual(AppearanceFixture.measureLook("pointer-target") - 1 / 32);
  });

  it("draws a link's icon before its label, a mask pure black in light mode, as the header's social marks, as high as its text, a space step from the label, its name still the label", async () => {
    await renderAsync(t => t.groups.set([new SiteLinkGroup("Connect", [new SiteLink("GitHub", "#github", false, mark), new SiteLink("Privacy", "#privacy")])]));
    const [github, privacy] = all(".nol-site-footer-link");
    const link = DomFixture.present(github);
    const icon = DomFixture.one(link, ".nol-site-footer-link-icon");
    const style = getComputedStyle(icon);
    const iconBox = icon.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(link.lastChild ?? link);

    expect([icon.getAttribute("aria-hidden"), style.maskImage.includes("data:image/svg+xml"), style.backgroundColor, link.textContent?.trim()])
      .toEqual(["true", true, "rgb(0, 0, 0)", "GitHub"]);
    AppearanceFixture.expectPixels(iconBox.width, Number.parseFloat(getComputedStyle(link).fontSize));
    AppearanceFixture.expectPixels(iconBox.height, Number.parseFloat(getComputedStyle(link).fontSize));
    AppearanceFixture.expectPixels(text.getBoundingClientRect().left - iconBox.right, AppearanceFixture.measureLook("space-2"));
    expect(DomFixture.maybe(DomFixture.present(privacy), ".nol-site-footer-link-icon")).toBeNull();
  });

  it("draws an icon-only link's icon alone, named and tooltipped by its label, a pointer target from the group's edge, and a label for an icon-only link with no icon", async () => {
    await renderAsync(t => t.groups.set([new SiteLinkGroup("Connect", [new SiteLink("GitHub", "#github", false, mark), new SiteLink("X", "#x", false, mark, true), new SiteLink("Privacy", "#privacy", false, null, true)])]));
    const links = all(".nol-site-footer-link");
    const [github, x, privacy] = [DomFixture.present(links[0]), DomFixture.present(links[1]), DomFixture.present(links[2])];
    const icon = DomFixture.one(x, ".nol-site-footer-link-icon").getBoundingClientRect();
    const link = x.getBoundingClientRect();
    const target = AppearanceFixture.measureLook("pointer-target");

    expect([x.textContent?.trim(), x.getAttribute("aria-label"), x.getAttribute("title"), x.children.length]).toEqual(["", "X", "X", 1]);
    expect([github.textContent?.trim(), github.getAttribute("aria-label"), privacy.textContent?.trim(), privacy.getAttribute("aria-label")]).toEqual(["GitHub", null, "Privacy", null]);
    AppearanceFixture.expectPixels(icon.width, Number.parseFloat(getComputedStyle(x).fontSize));
    AppearanceFixture.expectPixels(link.width, target);
    AppearanceFixture.expectPixels(link.height, target);
    AppearanceFixture.expectPixels(link.left, github.getBoundingClientRect().left);
    AppearanceFixture.expectPixels(icon.left, link.left);
    AppearanceFixture.expectPixels(icon.top + icon.height / 2, link.top + link.height / 2);
  });

  it("underlines a hovered icon-only link's mark with a border-thick line in the strong text color, as wide as the mark and just under it, fills no face, and outlines a face as high and wide as the header's marks' face, centred on the mark, when focused", async () => {
    await renderAsync(t => t.groups.set([new SiteLinkGroup("Connect", [new SiteLink("X", "#x", false, mark, true)])]));
    const x = DomFixture.at(all(".nol-site-footer-link"), 0);
    x.setAttribute("data-nol-state", "Hover");
    const line = getComputedStyle(x, "::after");
    const link = x.getBoundingClientRect();
    const icon = DomFixture.one(x, ".nol-site-footer-link-icon").getBoundingClientRect();
    const border = AppearanceFixture.measureLook("border-width");

    AppearanceFixture.expectPixels(link.left + Number.parseFloat(line.left), icon.left);
    AppearanceFixture.expectPixels(Number.parseFloat(line.width), icon.width);
    AppearanceFixture.expectPixels(Number.parseFloat(line.height), border);
    AppearanceFixture.expectPixels(link.top + Number.parseFloat(line.top), icon.bottom + border * 2);
    expect([line.backgroundColor, getComputedStyle(x, "::before").backgroundColor, getComputedStyle(x).backgroundColor])
      .toEqual([color("text-strong"), "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"]);

    x.setAttribute("data-nol-state", "Focus");
    const face = getComputedStyle(x, "::before");
    const height = AppearanceFixture.measureLook("site-download-height");
    AppearanceFixture.expectPixels(link.height - Number.parseFloat(face.top) - Number.parseFloat(face.bottom), height);
    AppearanceFixture.expectPixels(Number.parseFloat(face.width), height);
    AppearanceFixture.expectPixels(link.left + Number.parseFloat(face.left) + height / 2, icon.left + icon.width / 2);
    expect([face.outlineStyle, face.outlineColor, getComputedStyle(x).outlineStyle, getComputedStyle(x, "::after").content]).toEqual(["solid", color("accent"), "none", "none"]);
  });

  it("underlines a hovered link in the strong text color, and outlines a focused one in the accent color", async () => {
    await renderAsync();
    const [hovered, focused] = all(".nol-site-footer-link");
    hovered?.setAttribute("data-nol-state", "Hover");
    focused?.setAttribute("data-nol-state", "Focus");

    expect([getComputedStyle(DomFixture.present(hovered)).textDecorationLine, getComputedStyle(DomFixture.present(hovered)).color, getComputedStyle(DomFixture.present(focused)).outlineColor])
      .toEqual(["underline", color("text-strong"), color("accent")]);
  });

  it(`says © ${new Date().getFullYear()} and Noldova's logo at the bottom by default, the logo the kit's own file, linking to noldova.com as Noldova in the notice's color`, async () => {
    await renderAsync();
    const owner = part(".nol-site-footer-owner");
    const logo = DomFixture.oneOf(owner, "svg.nol-site-footer-logo", SVGSVGElement);
    const file = new DOMParser().parseFromString(await commands.readFile("../../assets/brand/noldova-wordmark.svg"), "image/svg+xml");
    const drawn = DomFixture.oneOf(logo, "path", SVGPathElement);
    const source = DomFixture.oneOf(file, "path", SVGPathElement);

    expect([part(".nol-site-footer-notice").textContent?.trim(), owner.textContent?.trim(), owner.getAttribute("aria-label"), owner.getAttribute("href"), getComputedStyle(owner).color,
      getComputedStyle(owner).textDecorationLine, logo.getAttribute("aria-hidden"), getComputedStyle(drawn).fill])
      .toEqual([`© ${new Date().getFullYear()}`, "", "Noldova", "https://noldova.com", color("text-muted"), "none", "true", color("text-muted")]);
    expect([logo.getAttribute("viewBox"), drawn.getAttribute("d"), drawn.getAttribute("fill-rule")])
      .toEqual([file.documentElement.getAttribute("viewBox"), source.getAttribute("d"), source.getAttribute("fill-rule")]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws Noldova's logo in the notice's color in the ${theme.id} theme in ${mode} mode, as high as the notice's capitals, on its baseline, in the logo's proportions`, async () => {
        await renderAsync(() => undefined, theme, mode);
        const notice = part(".nol-site-footer-notice");
        const logo = DomFixture.oneOf(footer(), "svg.nol-site-footer-logo", SVGSVGElement);
        const capitals = document.createElement("span");
        capitals.style.cssText = "display: inline-block; block-size: 1cap; inline-size: 0";
        notice.append(capitals);
        const line = notice.getBoundingClientRect();
        const cap = capitals.getBoundingClientRect();
        const drawn = logo.getBoundingClientRect();
        capitals.remove();
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

        expect(getComputedStyle(DomFixture.oneOf(logo, "path", SVGPathElement)).fill).toBe(AppearanceFixture.readColor(theme, mode, "text-muted"));
        expect(cap.height / rem).toBeGreaterThan(0.5);
        AppearanceFixture.expectPixels(drawn.height, cap.height);
        AppearanceFixture.expectPixels(drawn.bottom, cap.bottom);
        expect(drawn.width / drawn.height).toBeCloseTo(1311.818 / 197.396, 1);
        expect([drawn.top >= line.top, drawn.bottom <= line.bottom]).toEqual([true, true]);
      });

  for (const [hostname, href] of [["example.sandbox.noldova.com", "https://sandbox.noldova.com/"], ["example.staging.noldova.com", "https://staging.noldova.com/"]] as const)
    it(`links Noldova to ${href} on a page at ${hostname}, the page's own stage`, async () => {
      const stage = Injector.create({ providers: [{ provide: DOCUMENT, useValue: { defaultView: { location: { hostname } } } }, SiteStageService] }).get(SiteStageService);
      TestBed.configureTestingModule({ providers: [{ provide: SiteStageService, useValue: stage }] });
      await renderAsync();

      expect(part(".nol-site-footer-owner").getAttribute("href")).toBe(href);
    });

  it("draws the notice's logo in the strong text color when its link is hovered, and outlines the link in the accent color when focused", async () => {
    await renderAsync();
    const owner = part(".nol-site-footer-owner");
    const logo = DomFixture.oneOf(owner, "svg.nol-site-footer-logo path", SVGPathElement);
    owner.setAttribute("data-nol-state", "Hover");
    const hovered = getComputedStyle(logo).fill;
    owner.setAttribute("data-nol-state", "Focus");

    expect([hovered, getComputedStyle(owner).outlineColor]).toEqual([color("text-strong"), color("accent")]);
  });

  for (const width of [1280, 375])
    it(`makes every target at least the pointer target in both directions on a ${width}px window, a one-letter link and the notice's link too, the notice's line keeping its height`, async () => {
      await page.viewport(width, 800);
      await renderAsync(t => t.groups.update(u => [...u, new SiteLinkGroup("Follow", [new SiteLink("X", "#x")])]));

      PointerTargetFixture.expectTargets(footer(), ["Example home", "Download", "X", "Noldova"]);
      AppearanceFixture.expectPixels(shownNotice().getBoundingClientRect().height, Number.parseFloat(getComputedStyle(shownNotice()).lineHeight));
    });

  it("says the notice it is given under the line, with projected content under it, from the lockup's edge", async () => {
    await renderAsync(t => t.notice.set("Made by Noldova"));

    expect([part(".nol-site-footer-notice").textContent?.trim(), DomFixture.maybe(footer(), ".nol-site-footer-owner")]).toEqual(["Made by Noldova", null]);
    AppearanceFixture.expectPixels(box(".nol-site-footer-notice").top - box(".nol-site-footer-line").bottom, AppearanceFixture.measureLook("site-footer-notice-gap"));
    AppearanceFixture.expectPixels(box(".nol-site-footer-notice").left, box("nol-site-lockup").left);
    AppearanceFixture.expectPixels(box(".extra").left, box("nol-site-lockup").left);
    expect(box(".extra").top).toBeGreaterThanOrEqual(box(".nol-site-footer-notice").bottom - 1 / 32);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`takes its insets and content width from the ${theme.id} theme in ${mode} mode, the site's gutter at each side`, async () => {
        await page.viewport(1920, 1000);
        await renderAsync(() => undefined, theme, mode);
        const inner = part(".nol-site-footer-inner");
        const style = getComputedStyle(inner);
        const inset = AppearanceFixture.measureLook("site-padding-inline");
        const width = AppearanceFixture.measureLook("site-content-width") + inset * 2;
        const groups = all(".nol-site-footer-group").map(t => t.getBoundingClientRect());

        AppearanceFixture.expectLook(style.paddingTop, theme, "site-footer-padding-block", "padding-top");
        AppearanceFixture.expectLook(style.paddingBottom, theme, "site-footer-padding-end", "padding-bottom");
        AppearanceFixture.expectLook(style.paddingLeft, theme, "site-padding-inline", "padding-left");
        AppearanceFixture.expectPixels(inner.getBoundingClientRect().width, width);
        AppearanceFixture.expectPixels(inner.getBoundingClientRect().left - edges().left, (edges().width - width) / 2);
        AppearanceFixture.expectPixels(box(".nol-site-footer-brand").top - edges().top, AppearanceFixture.measureLook("site-footer-padding-block"));
        AppearanceFixture.expectPixels(edges().bottom - Math.max(box(".nol-site-footer-brand").bottom, ...groups.map(t => t.bottom)), AppearanceFixture.measureLook("site-footer-padding-end"));
      });

  for (const theme of AppearanceFixture.themes)
    it(`puts the lockup's column at the content's start and the groups at its end, on one row, a group gap apart, with the ${theme.id} theme`, async () => {
      await page.viewport(1920, 1000);
      await renderAsync(() => undefined, theme);
      const groups = all(".nol-site-footer-group").map(t => t.getBoundingClientRect());
      const inner = part(".nol-site-footer-inner");
      const start = inner.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(inner).paddingLeft);
      const end = inner.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(inner).paddingRight);

      AppearanceFixture.expectPixels(box(".nol-site-footer-brand").left, start);
      for (const group of groups)
        AppearanceFixture.expectPixels(group.top, box(".nol-site-footer-brand").top);
      AppearanceFixture.expectPixels(DomFixture.at(groups, 1).left - DomFixture.at(groups, 0).right, AppearanceFixture.measureLook("site-footer-group-gap"));
      AppearanceFixture.expectPixels(DomFixture.at(groups, 2).left - DomFixture.at(groups, 1).right, AppearanceFixture.measureLook("site-footer-group-gap"));
      AppearanceFixture.expectPixels(DomFixture.at(groups, 2).right, end);
    });

  for (const theme of AppearanceFixture.themes)
    it(`keeps the line to the ${theme.id} theme's line width, and puts each group's title and links a link gap apart, the title a space step further`, async () => {
      await page.viewport(1920, 1000);
      await renderAsync(t => t.line.set("Build what you need, each part in its own place, and review what they change before it lands."), theme);
      const links = all(".nol-site-footer-link").map(t => t.getBoundingClientRect());
      const first = DomFixture.at(links, 0);
      const gap = AppearanceFixture.measureLook("site-footer-link-gap");

      AppearanceFixture.expectPixels(box(".nol-site-footer-line").width, AppearanceFixture.measureLook("site-footer-line-width"));
      AppearanceFixture.expectPixels(first.top - box(".nol-site-footer-title").bottom, AppearanceFixture.measureLook("space-2") + gap);
      AppearanceFixture.expectPixels(DomFixture.at(links, 1).top - first.bottom, gap);
    });

  it("widens to the wide content width on a documentation site", async () => {
    await page.viewport(1920, 1000);
    await renderAsync(t => t.wide.set(true));

    AppearanceFixture.expectPixels(box(".nol-site-footer-inner").width, Math.min(edges().width, AppearanceFixture.measureLook("site-content-width-wide") + AppearanceFixture.measureLook("site-padding-inline") * 2));
  });

  for (const theme of AppearanceFixture.themes)
    it(`puts the groups under the lockup's column on a phone, from its edge, a phone group gap apart, and the notice under them, with the ${theme.id} theme's phone insets`, async () => {
      await page.viewport(375, 812);
      await renderAsync(t => t.groups.set([
        new SiteLinkGroup("Product", [new SiteLink("Download", "#download"), new SiteLink("Releases", "#releases")]),
        new SiteLinkGroup("Connect", [new SiteLink("GitHub", "#github", false, mark), new SiteLink("Privacy", "#privacy")])
      ]), theme);
      const inset = AppearanceFixture.measureLook("site-padding-inline-phone");
      const groups = all(".nol-site-footer-group").map(t => t.getBoundingClientRect());
      const links = all(".nol-site-footer-link").map(t => t.getBoundingClientRect());

      AppearanceFixture.expectPixels(box(".nol-site-footer-brand").top - edges().top, AppearanceFixture.measureLook("site-footer-padding-block-phone"));
      AppearanceFixture.expectPixels(box(".nol-site-footer-brand").left, edges().left + inset);
      AppearanceFixture.expectPixels(DomFixture.at(groups, 0).left, edges().left + inset);
      AppearanceFixture.expectPixels(DomFixture.at(groups, 0).top - box(".nol-site-footer-brand").bottom, AppearanceFixture.measureLook("site-footer-gap"));
      AppearanceFixture.expectPixels(DomFixture.at(groups, 1).top, DomFixture.at(groups, 0).top);
      AppearanceFixture.expectPixels(DomFixture.at(groups, 1).left - DomFixture.at(groups, 0).right, AppearanceFixture.measureLook("site-footer-group-gap-phone"));
      for (const link of links)
        expect(link.height).toBeGreaterThanOrEqual(AppearanceFixture.measureLook("pointer-target") - 1 / 32);
      AppearanceFixture.expectPixels(shownNotice().getBoundingClientRect().top - Math.max(...groups.map(t => t.bottom)), AppearanceFixture.measureLook("site-footer-gap"));
      AppearanceFixture.expectPixels(edges().bottom - shownNotice().getBoundingClientRect().bottom, AppearanceFixture.measureLook("site-footer-padding-end"));
    });

  for (const mode of AppearanceFixture.modes)
    it(`draws the wordmark and the lockup's name in LinkText under forced colors in ${mode} mode`, async () => {
      await renderAsync(() => undefined, AppearanceFixture.themes[0], mode);
      await ForcedColorsFixture.activateAsync();
      const link = ForcedColorsFixture.resolve("LinkText");

      expect([getComputedStyle(part(".nol-site-wordmark")).backgroundColor, getComputedStyle(part(".nol-site-lockup-name")).color]).toEqual([link, link]);
    });

  for (const mode of AppearanceFixture.modes)
    it(`draws a site's light and dark wordmark files as they are under forced colors, with no LinkText box behind them, in ${mode} mode`, async () => {
      await renderAsync(t => t.wordmarkDark.set(darkWordmark), AppearanceFixture.themes[0], mode);
      await ForcedColorsFixture.activateAsync();

      expect([getComputedStyle(part(".nol-site-wordmark")).backgroundColor, getComputedStyle(part(".nol-site-wordmark")).maskImage]).toEqual(["rgba(0, 0, 0, 0)", "none"]);
    });

  for (const mode of AppearanceFixture.modes)
    it(`draws the notice's logo in LinkText under forced colors in ${mode} mode`, async () => {
      await renderAsync(() => undefined, AppearanceFixture.themes[0], mode);
      await ForcedColorsFixture.activateAsync();

      expect(getComputedStyle(DomFixture.oneOf(footer(), "svg.nol-site-footer-logo path", SVGPathElement)).fill).toBe(ForcedColorsFixture.resolve("LinkText"));
    });

  for (const mode of AppearanceFixture.modes)
    it(`underlines a hovered icon-only link's mark in LinkText under forced colors in ${mode} mode`, async () => {
      await renderAsync(t => t.groups.set([new SiteLinkGroup("Connect", [new SiteLink("X", "#x", false, mark, true)])]), AppearanceFixture.themes[0], mode);
      await ForcedColorsFixture.activateAsync();
      const x = DomFixture.at(all(".nol-site-footer-link"), 0);
      x.setAttribute("data-nol-state", "Hover");

      expect(getComputedStyle(x, "::after").backgroundColor).toBe(ForcedColorsFixture.resolve("LinkText"));
    });
});
