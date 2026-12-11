/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { LinkReferenceCardComponent } from "../../../../src/app/components/link-reference/link-reference-card.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { LinkReference } from "../../../../src/app/models/link-reference";
import { LinkReferenceAuthor } from "../../../../src/app/models/link-reference-author";
import { LinkReferenceColor } from "../../../../src/app/models/link-reference-color";
import { LinkReferenceDiff } from "../../../../src/app/models/link-reference-diff";
import { LinkReferenceImage } from "../../../../src/app/models/link-reference-image";
import { LinkReferenceState } from "../../../../src/app/models/link-reference-state";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

const square = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16'/%3E%3C/svg%3E";
const open = new LinkReferenceState("Open", new LinkReferenceColor("#1A7F37", "color-mix(in srgb, #1A7F37 14%, transparent)"),
  new LinkReferenceColor("#3FB950", "color-mix(in srgb, #3FB950 18%, transparent)"));

class CardInMessageFixture {
  private static readonly rendered: CardInMessageFixture[] = [];
  private static readonly file: LinkReferenceState = new LinkReferenceState("File",
    new LinkReferenceColor("#57606A", "color-mix(in srgb, #57606A 14%, transparent)"),
    new LinkReferenceColor("#8B949E", "color-mix(in srgb, #8B949E 18%, transparent)"));

  public readonly fixture: ComponentFixture<CardInMessageHostComponent>;

  private constructor(fixture: ComponentFixture<CardInMessageHostComponent>) {
    this.fixture = fixture;
  }

  public static itemOf(location: string, author: string = "octo-e2e"): LinkReference {
    return new LinkReference("octocat/hello-world#42", "Pull request", new LinkReferenceImage(square), {
      state: open, title: "Fix the greeting", location, author: new LinkReferenceAuthor(author), time: new Date(Date.UTC(2026, 11, 9, 15, 30, 0)),
      diff: new LinkReferenceDiff(12, 3, 2), comments: 2, itemHref: "https://code.example/octocat/hello-world/pull/42",
      locationHref: "https://code.example/octocat/hello-world"
    });
  }

  public static fileOf(excerpt: string | null): LinkReference {
    return new LinkReference("README.md", "File", new LinkReferenceImage(square), {
      state: CardInMessageFixture.file, title: "README.md", location: "documents", time: new Date(Date.UTC(2026, 11, 9, 15, 30, 0)), excerpt,
      footnote: "In the chat's folder"
    });
  }

  public static folderLinkedOf(tooltip: string | null): LinkReference {
    return new LinkReference("README.md", "File", new LinkReferenceImage(square), {
      state: CardInMessageFixture.file, title: "README.md", location: "site/documents", locationHref: "/work/site/documents", locationTooltip: tooltip
    });
  }

  public static pixels(rem: number): number {
    return AppearanceFixture.toPixels(rem);
  }

  public static async renderAsync(width: number, item: LinkReference | null = null, mode: ThemeMode = ThemeMode.Light): Promise<CardInMessageFixture> {
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    const shown = new CardInMessageFixture(TestBed.createComponent(CardInMessageHostComponent));
    shown.fixture.componentInstance.width.set(width);
    if (!Object.isNull(item))
      shown.fixture.componentInstance.reference.set(item);
    CardInMessageFixture.rendered.push(shown);
    await shown.fixture.whenStable();
    return shown;
  }

  public static destroyAll(): void {
    for (const shown of CardInMessageFixture.rendered.splice(0))
      shown.fixture.destroy();
  }

  public card(): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), "nol-link-reference-card");
  }

  public find(selector: string): HTMLElement {
    return DomFixture.one(this.card(), selector);
  }

  public placeParts(): HTMLElement[] {
    return DomFixture.all(this.card(), ".nol-link-reference-card-place-part");
  }

  public placePart(index: number): HTMLElement {
    const part = this.placeParts().at(index);
    if (Object.isUndefined(part))
      throw new Error(`The place has no part ${index}.`);
    return part;
  }

  public lastPill(): HTMLElement {
    const pill = DomFixture.all(this.card(), ".nol-link-reference-card-pill").at(-1);
    if (Object.isUndefined(pill))
      throw new Error("The card has no pills.");
    return pill;
  }
}

@Component({
  imports: [LinkReferenceCardComponent],
  template: `<div class="column" [style.width.px]="width()"><p>The fix is ready:</p>
    <nol-link-reference-card [reference]="reference()" [state]="state" [isInMessage]="true" /></div>`,
  styles: [".column { margin: 2rem; }"]
})
class CardInMessageHostComponent {
  public readonly reference: WritableSignal<LinkReference> = signal(CardInMessageFixture.itemOf("octocat/hello-world #42"));
  public readonly width: WritableSignal<number> = signal(640);
  public readonly state: LinkReferenceState = open;
}

describe("LinkReferenceCardComponent", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: new TestTimeSource() }, TooltipFixture.atOnce] });
  });

  afterEach(async () => {
    CardInMessageFixture.destroyAll();
    (await AppearanceFixture.parkPointerAsync()).remove();
    AppearanceFixture.reset();
  });

  for (const mode of AppearanceFixture.modes)
    it(`draws a card in a message across the message's width, card border, medium corners, 0.75rem inside, no shadow, in ${mode} mode`, async () => {
      const card = await CardInMessageFixture.renderAsync(640, null, mode);
      const box = card.card().getBoundingClientRect();
      const style = getComputedStyle(card.card());
      const top = card.find(".nol-link-reference-card-top").getBoundingClientRect();
      const title = card.find(".nol-link-reference-card-title").getBoundingClientRect();

      AppearanceFixture.expectPixels(box.width, 640);
      expect([style.paddingTop, style.paddingLeft, style.borderTopLeftRadius, style.borderTopWidth, style.borderTopColor, style.backgroundColor,
        style.boxShadow])
        .toEqual([`${CardInMessageFixture.pixels(0.75)}px`, `${CardInMessageFixture.pixels(0.75)}px`, `${CardInMessageFixture.pixels(0.375)}px`, "1px",
          AppearanceFixture.readColor(DefaultTheme.theme, mode, "card-border"),
          AppearanceFixture.readColor(DefaultTheme.theme, mode, "raised"), "none"]);
      AppearanceFixture.expectPixels(title.top - top.bottom, CardInMessageFixture.pixels(0.5));
    });

  for (const mode of AppearanceFixture.modes)
    it(`draws an excerpt between the title and the foot in the code font on the code background, small corners, in ${mode} mode`, async () => {
      const card = await CardInMessageFixture.renderAsync(640, CardInMessageFixture.fileOf("# Notes\n\n  Read me first."), mode);
      const excerpt = card.find(".nol-link-reference-card-excerpt");
      const style = getComputedStyle(excerpt);
      const box = excerpt.getBoundingClientRect();
      const lineHeight = CardInMessageFixture.pixels(0.75) * 1.5;

      expect([excerpt.tagName, excerpt.textContent, style.fontFamily.startsWith("\"Noldova Mono\""), style.fontSize, style.whiteSpace, style.direction])
        .toEqual(["PRE", "# Notes\n\n  Read me first.", true, `${CardInMessageFixture.pixels(0.75)}px`, "pre", "ltr"]);
      expect([style.backgroundColor, style.color, style.borderTopColor, style.borderTopWidth, style.borderTopLeftRadius, style.paddingTop, style.paddingLeft])
        .toEqual([AppearanceFixture.readColor(DefaultTheme.theme, mode, "code"), AppearanceFixture.readColor(DefaultTheme.theme, mode, "text"),
          AppearanceFixture.readColor(DefaultTheme.theme, mode, "card-border"), "1px", `${CardInMessageFixture.pixels(0.25)}px`,
          `${CardInMessageFixture.pixels(0.5)}px`, `${CardInMessageFixture.pixels(0.75)}px`]);
      AppearanceFixture.expectPixels(box.height, lineHeight * 3 + CardInMessageFixture.pixels(0.5) * 2 + 2);
      AppearanceFixture.expectPixels(box.top - card.find(".nol-link-reference-card-title").getBoundingClientRect().bottom, CardInMessageFixture.pixels(0.5));
      AppearanceFixture.expectPixels(card.find(".nol-link-reference-card-foot").getBoundingClientRect().top - box.bottom, CardInMessageFixture.pixels(0.5));
    });

  it("cuts an excerpt past its fourth line, and cuts a line wider than the card with an ellipsis, never wrapping it", async () => {
    const lines = ["one", "two", `three ${"wide ".repeat(60)}end`, "four", "five", "six"];
    const card = await CardInMessageFixture.renderAsync(260, CardInMessageFixture.fileOf(lines.join("\n")));
    const box = card.find(".nol-link-reference-card-excerpt").getBoundingClientRect();
    const text = card.find(".nol-link-reference-card-excerpt-text");
    const style = getComputedStyle(text);

    AppearanceFixture.expectPixels(box.height, CardInMessageFixture.pixels(0.75) * 1.5 * 4 + CardInMessageFixture.pixels(0.5) * 2 + 2);
    expect([text.scrollHeight > text.clientHeight, text.scrollWidth > text.clientWidth, style.overflow, style.textOverflow])
      .toEqual([true, true, "hidden", "ellipsis"]);
    expect(box.right <= card.card().getBoundingClientRect().right).toBe(true);
  });

  it("draws no excerpt for a reference the app gives none", async () => {
    const card = await CardInMessageFixture.renderAsync(640, CardInMessageFixture.fileOf(null));

    expect(DomFixture.all(card.card(), ".nol-link-reference-card-excerpt")).toEqual([]);
  });

  it("keeps each part of a place whole, wrapping it only after a slash or at a space", async () => {
    const card = await CardInMessageFixture.renderAsync(260);
    const ownerBox = card.placePart(0).getBoundingClientRect();
    const nameBox = card.placePart(1).getBoundingClientRect();

    expect(card.placeParts().map(t => t.textContent)).toEqual(["octocat/", "hello-world"]);
    expect(nameBox.top > ownerBox.top).toBe(true);
    for (const part of [ownerBox, nameBox])
      AppearanceFixture.expectPixels(part.height, CardInMessageFixture.pixels(1.125));
    expect(card.placeParts().map(t => t.scrollWidth > t.clientWidth)).toEqual([false, false]);
    expect(card.find(".nol-link-reference-card-location").textContent).toBe("octocat/hello-world #42");
  });

  it("cuts a part of a place wider than its row with an ellipsis, on one line", async () => {
    const card = await CardInMessageFixture.renderAsync(260, CardInMessageFixture.itemOf(`octocat/${"a-very-long-repository-name-".repeat(3)}end #42`));
    const long = card.placePart(1);

    expect([long.scrollWidth > long.clientWidth, getComputedStyle(long).textOverflow]).toEqual([true, "ellipsis"]);
    AppearanceFixture.expectPixels(long.getBoundingClientRect().height, CardInMessageFixture.pixels(1.125));
  });

  it("keeps the author's whole name and moves the pills that don't fit beside it to the next row", async () => {
    const card = await CardInMessageFixture.renderAsync(260, CardInMessageFixture.itemOf("octocat/hello-world #42", "a-contributor-name"));
    const author = card.find(".nol-link-reference-card-author");
    const byline = card.find(".nol-link-reference-card-byline").getBoundingClientRect();
    const pill = card.lastPill().getBoundingClientRect();

    expect([author.textContent, author.scrollWidth > author.clientWidth, pill.top >= byline.bottom]).toEqual(["a-contributor-name", false, true]);
  });

  it("cuts an author's name wider than the whole card with an ellipsis", async () => {
    const item = CardInMessageFixture.itemOf("octocat/hello-world #42", "a-contributor-whose-name-runs-far-past-the-card");
    const card = await CardInMessageFixture.renderAsync(260, item);
    const author = card.find(".nol-link-reference-card-author");

    expect([author.scrollWidth > author.clientWidth, getComputedStyle(author).textOverflow]).toEqual([true, "ellipsis"]);
    expect(card.find(".nol-link-reference-card-byline").getBoundingClientRect().right <= card.card().getBoundingClientRect().right).toBe(true);
  });

  it("describes the place's link by its tooltip and shows the tooltip on the link's focus by Tab, and neither on a place link without one", async () => {
    const shown: (string | number | boolean)[] = [];
    for (const tooltip of ["Show in Explorer", null]) {
      const card = await CardInMessageFixture.renderAsync(260, CardInMessageFixture.folderLinkedOf(tooltip));
      const link = card.find(".nol-link-reference-card-location a");
      const ids = String(link.getAttribute("aria-describedby")).split(" ");
      const described = Array.from(document.querySelectorAll<HTMLElement>("[id]")).filter(t => ids.includes(t.id));
      document.body.focus();
      await userEvent.tab();
      if (Object.isNull(tooltip))
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      else
        await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")).not.toBeNull());
      shown.push(document.activeElement === link, link.tabIndex, described.map(t => t.textContent.trim()).join("|"),
        Array.from(document.querySelectorAll(".cdk-overlay-container nol-tooltip")).map(t => t.textContent.trim()).join("|"));
      CardInMessageFixture.destroyAll();
      await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")).toBeNull());
    }

    expect(shown).toEqual([true, 0, "Show in Explorer", "Show in Explorer", true, 0, "", ""]);
  });

  it("underlines every part of the place while the pointer is on its link or the link shows the hover state, and none at rest", async () => {
    const card = await CardInMessageFixture.renderAsync(260);
    const link = card.find(".nol-link-reference-card-location a");
    const resting = card.placeParts().map(t => getComputedStyle(t).textDecorationLine);
    await userEvent.hover(card.placePart(1));
    const hovered = card.placeParts().map(t => getComputedStyle(t).textDecorationLine);
    (await AppearanceFixture.parkPointerAsync()).remove();
    const left = card.placeParts().map(t => getComputedStyle(t).textDecorationLine);
    link.setAttribute("data-nol-state", "Hover");
    const shownHover = card.placeParts().map(t => getComputedStyle(t).textDecorationLine);

    expect([resting, hovered, left, shownHover]).toEqual([["none", "none"], ["underline", "underline"], ["none", "none"], ["underline", "underline"]]);
  });
});
