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

import "@noldova/context.core";

import { CompletionListComponent } from "../../../../src/app/components/completion-list/completion-list.component";
import { GalleryResources } from "../../../../src/app/components/gallery/gallery-resources";
import { DropdownRadius } from "../../../../src/app/enums/dropdown-radius";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { CompletionChoice } from "../../../../src/app/models/completion-choice";
import { CompletionMatch } from "../../../../src/app/models/completion-match";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { Announcer } from "../../../../src/app/services/announcer";
import { provideOverlayLayer } from "../../../../src/app/services/provide-overlay-layer";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { CompletionChoicesFixture } from "../../../fixtures/completion-choices.fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { FrameOverlayLayerFixture } from "../../../fixtures/frame-overlay-layer.fixture";
import { RadiusLook } from "../../../fixtures/radius-look.fixture";
import { RowFillFixture } from "../../../fixtures/row-fill.fixture";
import { ShownTooltipFixture } from "../../../fixtures/shown-tooltip.fixture";

@Component({
  selector: "test-completion-host",
  imports: [CompletionListComponent],
  template: `
    <input class="field" aria-label="Command" />
    <nol-completion-list [style.width]="width()" [choices]="choices()" [active]="active()" listId="commands" label="Commands" [isCode]="isCode()" [maxHeight]="maxHeight()"
      [isActiveFilled]="isActiveFilled()" [radius]="radius()" (chosen)="chosen.set($event)" (removed)="removed.set($event)" />
  `
})
class CompletionHostComponent {
  public readonly choices: WritableSignal<readonly CompletionChoice[]> = signal([
    new CompletionChoice("/review", "Review the changes"),
    new CompletionChoice("/plan", "Plan"),
    new CompletionChoice("/clear")
  ]);
  public readonly active: WritableSignal<number> = signal(0);
  public readonly isCode: WritableSignal<boolean> = signal(false);
  public readonly isActiveFilled: WritableSignal<boolean> = signal(false);
  public readonly radius: WritableSignal<DropdownRadius> = signal(DropdownRadius.Large);
  public readonly maxHeight: WritableSignal<number | null> = signal(null);
  public readonly width: WritableSignal<string> = signal("20rem");
  public readonly chosen: WritableSignal<CompletionChoice | null> = signal(null);
  public readonly removed: WritableSignal<CompletionChoice | null> = signal(null);

  public showCut(): void {
    this.choices.set(CompletionChoicesFixture.cut());
    this.width.set("12rem");
  }
}

describe("CompletionListComponent", () => {
  let fixture: ComponentFixture<CompletionHostComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(CompletionHostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  function list(): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), "nol-completion-list");
  }

  function options(): HTMLElement[] {
    return DomFixture.all(list(), "[role=\"option\"]");
  }

  function option(index: number): HTMLElement {
    return DomFixture.at(options(), index);
  }

  function many(count: number): readonly CompletionChoice[] {
    return Array.from({ length: count }, (_, index) => new CompletionChoice(`/command-${index}`));
  }

  async function settleAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function removeButton(index: number): HTMLElement {
    return DomFixture.one(option(index), ".nol-completion-remove");
  }

  async function showRecentAsync(): Promise<readonly CompletionChoice[]> {
    const choices = [new CompletionChoice("D:/Projects/noldova", null, "folder", null, false, new CompletionMatch(12, 7)),
      new CompletionChoice("D:/Projects/noldova/ui-components", null, "history", "Recent", true, new CompletionMatch(12, 21)),
      new CompletionChoice("D:/Projects/noldova/commander", null, "history", "Recent", true)];
    fixture.componentInstance.choices.set(choices);
    await settleAsync();
    return choices;
  }

  it("is the listbox its owner names, with an option per choice named by its label and note, the active one selected and the note without a role", () => {
    const notes = DomFixture.all(list(), ".nol-completion-note");

    expect([list().getAttribute("role"), list().id, list().getAttribute("aria-label")]).toEqual(["listbox", "commands", "Commands"]);
    expect(options().map(t => [t.id, t.getAttribute("aria-selected"), t.getAttribute("aria-label")])).toEqual([
      ["commands-option-0", "true", "/review, Review the changes"],
      ["commands-option-1", "false", "/plan, Plan"],
      ["commands-option-2", "false", "/clear"]
    ]);
    expect(options().map(t => CompletionListComponent.optionId("commands", options().indexOf(t)))).toEqual(options().map(t => t.id));
    expect([notes.map(t => t.textContent), notes.map(t => t.getAttribute("role"))]).toEqual([["Review the changes", "Plan"], [null, null]]);
    expect(DomFixture.all(list(), ".nol-completion-label").map(t => t.textContent)).toEqual(["/review", "/plan", "/clear"]);
  });

  it("names an option by the note only a screen reader says, which it doesn't show, in place of the one it shows", async () => {
    fixture.componentInstance.choices.set([new CompletionChoice("rust book", null, null, null, false, null, null, "Search"),
      new CompletionChoice("rust", "Engine", null, null, false, null, null, "Search with Engine")]);
    await settleAsync();

    expect(options().map(t => [t.getAttribute("aria-label"), t.textContent?.trim()])).toEqual([["rust book, Search", "rust book"], ["rust, Search with Engine", "rustEngine"]]);
  });

  it("shows each of a label's matches in the emphasis weight and the rest as it is, and says the label whole", async () => {
    fixture.componentInstance.choices.set([
      new CompletionChoice("Garden plans · garden.example", null, null, null, false, [new CompletionMatch(0, 6), new CompletionMatch(15, 6)]),
      new CompletionChoice("My garden", null, null, null, false, new CompletionMatch(3, 6))
    ]);
    await settleAsync();
    const labels = DomFixture.all(list(), ".nol-completion-label");
    const matches = DomFixture.all(list(), ".nol-completion-match");
    const emphasis = getComputedStyle(list()).getPropertyValue("--nol-weight-emphasis");

    expect(labels.map(t => t.textContent)).toEqual(["Garden plans · garden.example", "My garden"]);
    expect(matches.map(t => t.textContent)).toEqual(["Garden", "garden", "garden"]);
    expect(matches.map(t => getComputedStyle(t).fontWeight)).toEqual([emphasis, emphasis, emphasis]);
    expect(options().map(t => t.getAttribute("aria-label"))).toEqual(["Garden plans · garden.example", "My garden"]);
  });

  it("shows a choice's image in its icon's place and size once it loads, the icon until then and when it can't, and hides both from screen readers", async () => {
    const broken = "data:image/png;base64,AA==";
    const shown = (index: number, part: string): boolean => getComputedStyle(DomFixture.one(option(index), `.nol-completion-image-${part}`)).visibility === "visible";
    fixture.componentInstance.choices.set([new CompletionChoice("garden.example", null, "history", null, false, null, null, null, GalleryResources.tabImage),
      new CompletionChoice("shop.example", null, "history", null, false, null, null, null, broken), new CompletionChoice("plain.example", null, null, null, false, null, null, null, broken),
      new CompletionChoice("words", null, "history")]);
    fixture.detectChanges();
    const before = [shown(0, "glyph"), shown(0, "picture")];
    await DomChangeFixture.untilAsync(() => expect([shown(0, "glyph"), shown(0, "picture")]).toEqual([false, true]));
    await DomChangeFixture.untilAsync(() => expect(DomFixture.oneOf(option(1), ".nol-completion-image-picture", HTMLImageElement).complete).toBe(true));
    await settleAsync();
    const icons = [0, 1, 2, 3].map(t => DomFixture.one(option(t), ".nol-completion-icon"));
    const boxes = icons.map(t => t.getBoundingClientRect());

    expect(before).toEqual([true, false]);
    expect([shown(1, "glyph"), shown(1, "picture")]).toEqual([true, false]);
    expect(DomFixture.maybe(option(2), ".nol-completion-image-glyph")).toBeNull();
    expect(DomFixture.maybe(option(3), ".nol-completion-image")).toBeNull();
    expect(icons.map(t => t.getAttribute("aria-hidden"))).toEqual(["true", "true", "true", "true"]);
    expect(boxes.slice(0, 3).map(t => [t.width, t.height])).toEqual([0, 1, 2].map(() => [expect.closeTo(AppearanceFixture.measureLook("icon"), 1), expect.closeTo(AppearanceFixture.measureLook("icon"), 1)]));
    expect(boxes.map(t => t.left)).toEqual(boxes.map(() => expect.closeTo(DomFixture.at(boxes, 3).left, 1)));
  });

  it("shows an image that another row already showed at once when the rows move, and the icon in the row whose image can't load", async () => {
    const image = new CompletionChoice("garden.example", null, "history", null, false, null, null, null, GalleryResources.tabImage);
    const broken = new CompletionChoice("shop.example", null, "history", null, false, null, null, null, "data:image/png;base64,AA==");
    const pictures = (): readonly string[] => [0, 1].map(t => getComputedStyle(DomFixture.one(option(t), ".nol-completion-image-picture")).visibility);
    fixture.componentInstance.choices.set([image, broken]);
    fixture.detectChanges();
    await DomChangeFixture.untilAsync(() => expect(pictures()).toEqual(["visible", "hidden"]));

    fixture.componentInstance.choices.set([broken, image]);
    fixture.detectChanges();

    expect(pictures()).toEqual(["hidden", "visible"]);
  });

  it("marks no option and scrolls nowhere while its active index matches none", async () => {
    fixture.componentInstance.choices.set(many(20));
    fixture.componentInstance.active.set(-1);
    await settleAsync();

    expect([options().filter(t => t.getAttribute("aria-selected") === "true").length, list().scrollTop]).toEqual([0, 0]);
  });

  it("reports the clicked choice as the instance its owner gave, and a press on it keeps the focus in the owner's field", async () => {
    const field = DomFixture.one(DomFixture.host(fixture), ".field");
    const given = fixture.componentInstance.choices()[1];
    field.focus();

    await userEvent.click(option(1));

    expect(fixture.componentInstance.chosen()).toBe(given);
    expect(document.activeElement).toBe(field);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`puts each icon and note on its label's line and leaves the menu's trail gap before the notes once a choice has a description, the menu item's padding otherwise, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        await settleAsync();
        const baseline = (element: HTMLElement): number => {
          const probe = document.createElement("span");
          probe.style.display = "inline-block";
          element.prepend(probe);
          const bottom = probe.getBoundingClientRect().bottom;
          probe.remove();
          return bottom;
        };
        const gaps = (): number[] => options().filter(t => !Object.isNull(t.querySelector(".nol-completion-note")))
          .map(t => DomFixture.one(t, ".nol-completion-note").getBoundingClientRect().left - DomFixture.one(t, ".nol-completion-lead").getBoundingClientRect().right);
        const plain = gaps();
        fixture.componentInstance.choices.set([
          new CompletionChoice("git status", "Command", "terminal", null, false, null, "Show the working tree status"),
          new CompletionChoice("git stash", "Command", null, null, false, null, "Stash the changes in a dirty working directory away"),
          new CompletionChoice("git show", "Command", "terminal")
        ]);
        await settleAsync();
        const drift = options().map(t => baseline(DomFixture.one(t, ".nol-completion-note")) - baseline(DomFixture.one(t, ".nol-completion-label")));
        const middle = (box: DOMRect): number => box.top + box.height / 2;
        const lifts = [0, 2].map(t => middle(DomFixture.one(option(t), ".nol-completion-icon").getBoundingClientRect()) - middle(DomFixture.one(option(t), ".nol-completion-label").getBoundingClientRect()));

        expect(plain).toEqual(plain.map(() => expect.closeTo(AppearanceFixture.measureLook("menu-item-padding"), 1)));
        expect(drift).toEqual([expect.closeTo(0, 0), expect.closeTo(0, 0), expect.closeTo(0, 0)]);
        expect(lifts).toEqual([expect.closeTo(0, 0), expect.closeTo(0, 0)]);
        expect(gaps()).toEqual([0, 1, 2].map(() => expect.closeTo(AppearanceFixture.measureLook("menu-trail-gap"), 1)));
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`rounds its frame with the radius it is given and its rows' fills with the row radius, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);

        for (const look of RadiusLook.all) {
          fixture.componentInstance.radius.set(look.radius);
          await settleAsync();
          RadiusLook.expectRadius(list(), null, theme, look.frame);
          RadiusLook.expectRadius(option(0), "::before", theme, "row-radius");
        }
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws the menu's box and the menu item's rows, the active row in the hover fill and the notes muted in one column at the end, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        await settleAsync();
        const style = getComputedStyle(list());
        const box = list().getBoundingClientRect();
        const border = AppearanceFixture.measureLook("border-width");
        const inset = AppearanceFixture.measureLook("menu-item-inset");
        const padding = AppearanceFixture.measureLook("menu-item-padding");
        const labels = DomFixture.all(list(), ".nol-completion-label").map(t => t.getBoundingClientRect());
        const notes = DomFixture.all(list(), ".nol-completion-note");
        const fill = getComputedStyle(option(0), "::before");

        expect([style.position, style.zIndex]).toEqual(["static", "auto"]);
        AppearanceFixture.expectPixels(box.width, AppearanceFixture.toPixels(20));
        expect([style.backgroundColor, style.borderTopColor, style.color]).toEqual(["menu", "menu-border", "menu-text"].map(t => AppearanceFixture.readColor(theme, mode, t)));
        AppearanceFixture.expectLook(style.borderTopWidth, theme, "border-width", "border-top-width", "border-width");
        AppearanceFixture.expectLook(style.borderTopLeftRadius, theme, "radius-large", "border-top-left-radius", "border-radius");
        AppearanceFixture.expectPixels(option(0).getBoundingClientRect().top - box.top, border + AppearanceFixture.measureLook("menu-padding"));
        AppearanceFixture.expectPixels(box.bottom - option(2).getBoundingClientRect().bottom, border + AppearanceFixture.measureLook("menu-padding"));
        for (const index of [0, 1, 2])
          AppearanceFixture.expectPixels(option(index).getBoundingClientRect().height, RowFillFixture.heightOf("menu-item-height"));
        RowFillFixture.expectApart(option(0), option(1), "menu-item-height");
        AppearanceFixture.expectPixels(Number.parseFloat(fill.left), inset);
        AppearanceFixture.expectPixels(Number.parseFloat(fill.right), inset);
        AppearanceFixture.expectLook(fill.borderTopLeftRadius, theme, "row-radius", "border-top-left-radius", "border-radius");
        expect(labels.map(t => t.left - box.left)).toEqual(labels.map(() => expect.closeTo(border + inset + padding, 1)));
        expect(notes.map(t => box.right - t.getBoundingClientRect().right)).toEqual(notes.map(() => expect.closeTo(border + inset + padding, 1)));
        expect(new Set(notes.map(t => Math.round(t.getBoundingClientRect().left * 32))).size).toBe(1);
        expect(notes.map(t => getComputedStyle(t).color)).toEqual(notes.map(() => AppearanceFixture.readColor(theme, mode, "text-muted")));
        expect(options().map(t => RowFillFixture.colorOf(t))).toEqual([AppearanceFixture.readColor(theme, mode, "hover"), "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"]);
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`fills the active row with the list's active fill, its label, icon, note, description and Remove button in the list's active text, and a row under the pointer with the hover fill, when the owner asks, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        fixture.componentInstance.isActiveFilled.set(true);
        fixture.componentInstance.choices.set([new CompletionChoice("D:/Projects/noldova", "folder", "folder", null, false, null, "The projects folder"),
          new CompletionChoice("D:/Projects/noldova/ui-components", "recent", "history", null, true, null, "The kit")]);
        fixture.componentInstance.active.set(1);
        await settleAsync();
        await userEvent.hover(option(0));
        const text = AppearanceFixture.readColor(theme, mode, "list-active-text");
        const parts = [".nol-completion-label", ".nol-completion-icon", ".nol-completion-note", ".nol-completion-description", ".nol-completion-remove"]
          .map(t => getComputedStyle(DomFixture.one(option(1), t)).color);
        const muted = [".nol-completion-note", ".nol-completion-description"].map(t => getComputedStyle(DomFixture.one(option(0), t)).color);

        expect([RowFillFixture.colorOf(option(1)), RowFillFixture.colorOf(option(0))]).toEqual([AppearanceFixture.readColor(theme, mode, "list-active"), AppearanceFixture.readColor(theme, mode, "hover")]);
        expect(parts).toEqual(parts.map(() => text));
        expect(muted).toEqual(muted.map(() => AppearanceFixture.readColor(theme, mode, "text-muted")));
      });

  it("names a removable choice's Remove button Remove when its owner gives no name", async () => {
    await showRecentAsync();

    expect(DomFixture.all(list(), ".nol-completion-remove").map(t => t.getAttribute("aria-label"))).toEqual(["Remove", "Remove"]);
  });

  it("fills a row under the pointer as it fills the active row", async () => {
    await userEvent.hover(option(2));
    expect(option(2).matches(":hover")).toBe(true);

    expect(RowFillFixture.colorOf(option(2))).toBe(RowFillFixture.colorOf(option(0)));
  });

  it("is at most twelve rows high, or its owner's height when that is less, and scrolls its active row into view", async () => {
    fixture.componentInstance.choices.set(many(20));
    await settleAsync();
    const frame = 2 * (AppearanceFixture.measureLook("menu-padding") + AppearanceFixture.measureLook("border-width"));
    const twelve = list().getBoundingClientRect().height;
    fixture.componentInstance.maxHeight.set(100);
    fixture.componentInstance.active.set(15);
    await settleAsync();
    const room = list().getBoundingClientRect();
    const active = option(15).getBoundingClientRect();
    const scrolled = list().scrollTop;
    fixture.componentInstance.active.set(1);
    await settleAsync();
    const backScroll = list().scrollTop;
    const backTop = option(1).getBoundingClientRect().top - list().getBoundingClientRect().top;
    fixture.componentInstance.maxHeight.set(1000);
    await settleAsync();

    AppearanceFixture.expectPixels(twelve, 12 * RowFillFixture.heightOf("menu-item-height") + frame);
    AppearanceFixture.expectPixels(room.height, 100);
    expect([scrolled > 0, active.top >= room.top, active.bottom <= room.bottom + 1 / 32]).toEqual([true, true, true]);
    AppearanceFixture.expectPixels(backTop, AppearanceFixture.measureLook("border-width"));
    expect(backScroll).toBeGreaterThan(0);
    AppearanceFixture.expectPixels(list().getBoundingClientRect().height, twelve);
  });

  it("shows the labels in the code font while they are code, and in the panel font otherwise", async () => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.fontFamily = "var(--nol-font-mono)";
    const mono = getComputedStyle(probe).fontFamily;
    probe.remove();
    const font = (): string[] => DomFixture.all(list(), ".nol-completion-label, .nol-completion-note").map(t => getComputedStyle(t).fontFamily);
    const plain = font();
    fixture.componentInstance.isCode.set(true);
    await settleAsync();

    expect(plain.every(t => t !== mono)).toBe(true);
    expect(font()).toEqual([mono, plain[1], mono, plain[3], mono]);
  });

  it("ends a label too long for its row with an ellipsis and keeps its note whole inside the row", async () => {
    fixture.componentInstance.choices.set([new CompletionChoice("/a_command_whose_name_is_far_too_long_to_fit_the_width_of_its_list", "Review the changes")]);
    fixture.componentInstance.width.set("12rem");
    await settleAsync();
    const label = DomFixture.one(list(), ".nol-completion-label");
    const note = DomFixture.one(list(), ".nol-completion-note");

    AppearanceFixture.expectTruncates(label);
    expect(note.scrollWidth).toBeLessThanOrEqual(note.clientWidth);
    expect(note.getBoundingClientRect().right).toBeLessThanOrEqual(option(0).getBoundingClientRect().right);
    expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(note.getBoundingClientRect().left);
  });

  it("outlines the active row in a solid 2px Highlight and a row under the pointer in a dashed 1px one under forced colors", async () => {
    await ForcedColorsFixture.activateAsync();
    try {
      await userEvent.hover(option(2));
      expect(option(2).matches(":hover")).toBe(true);
      const outline = (index: number): string[] => {
        const fill = getComputedStyle(option(index), "::before");
        return [fill.outlineStyle, fill.outlineWidth, fill.outlineColor, fill.outlineOffset];
      };
      const border = AppearanceFixture.measureLook("border-width");
      const highlight = ForcedColorsFixture.resolve("Highlight");

      expect([outline(0), outline(1)[0], outline(2)]).toEqual([
        ["solid", `${border * 2}px`, highlight, `${-border}px`],
        "none",
        ["dashed", `${border}px`, highlight, `${-border}px`]
      ]);
    }
    finally {
      await ForcedColorsFixture.resetAsync();
    }
  });

  it("draws a choice's icon before its label, the menu item's padding apart, and keeps the label of a row with none at the row's start", async () => {
    fixture.componentInstance.choices.set([new CompletionChoice("D:/Projects", null, "folder"), new CompletionChoice("/clear")]);
    await settleAsync();
    const box = list().getBoundingClientRect();
    const padding = AppearanceFixture.measureLook("menu-item-padding");
    const start = AppearanceFixture.measureLook("border-width") + AppearanceFixture.measureLook("menu-item-inset") + padding;
    const icon = DomFixture.one(option(0), ".nol-completion-icon");
    const glyph = icon.getBoundingClientRect();
    const labels = DomFixture.all(list(), ".nol-completion-label").map(t => t.getBoundingClientRect().left - box.left);
    const row = option(0).getBoundingClientRect();

    expect([icon.textContent, icon.getAttribute("aria-hidden"), DomFixture.all(option(1), ".nol-completion-icon").length, option(0).getAttribute("aria-label")])
      .toEqual(["folder", "true", 0, "D:/Projects"]);
    AppearanceFixture.expectPixels(glyph.left - box.left, start);
    AppearanceFixture.expectPixels(glyph.width, AppearanceFixture.measureLook("icon"));
    AppearanceFixture.expectPixels(glyph.top + glyph.height / 2, row.top + row.height / 2);
    expect(labels).toEqual([expect.closeTo(start + glyph.width + padding, 1), expect.closeTo(start, 1)]);
  });

  it("names a run of choices in one group by a muted label after a separator, keeps choices in no group outside any, and numbers the options straight through", async () => {
    await showRecentAsync();
    const group = DomFixture.one(list(), "[role=\"group\"]");
    const label = DomFixture.one(list(), ".nol-completion-group-label");
    const separator = DomFixture.one(list(), ".nol-completion-separator");
    const probe = list().appendChild(document.createElement("div"));
    probe.style.backgroundColor = "var(--nol-menu-separator)";
    const separatorColor = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const look = getComputedStyle(label);
    const line = separator.getBoundingClientRect();
    const box = list().getBoundingClientRect();
    const border = AppearanceFixture.measureLook("border-width");

    expect([document.getElementById(group.getAttribute("aria-labelledby") ?? String.empty)?.textContent, DomFixture.all(group, "[role=\"option\"]").map(t => t.id)])
      .toEqual(["Recent", ["commands-option-1", "commands-option-2"]]);
    expect([option(0).closest("[role=\"group\"]"), options().map(t => t.id), separator.getAttribute("aria-hidden"), getComputedStyle(separator).backgroundColor])
      .toEqual([null, ["commands-option-0", "commands-option-1", "commands-option-2"], "true", separatorColor]);
    AppearanceFixture.expectPixels(line.height, border);
    AppearanceFixture.expectPixels(line.top - option(0).getBoundingClientRect().bottom, AppearanceFixture.measureLook("menu-separator-spacing"));
    AppearanceFixture.expectPixels(line.width, box.width - 2 * border);
    expect([look.paddingTop, look.paddingRight, look.paddingBottom, look.paddingLeft].map(t => Number.parseFloat(t)))
      .toEqual([0.5, 0.75, 0.25, 0.75].map(t => expect.closeTo(AppearanceFixture.toPixels(t), 1)));
    expect(look.color).toBe(AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "text-muted"));
    AppearanceFixture.expectPixels(Number.parseFloat(look.fontSize), Math.max(12, AppearanceFixture.toPixels(0.75)));
    AppearanceFixture.expectPixels(Number.parseFloat(look.lineHeight), Number.parseFloat(look.fontSize) + AppearanceFixture.toPixels(0.25));
    AppearanceFixture.expectPixels(option(1).getBoundingClientRect().top, label.getBoundingClientRect().bottom);
  });

  it("draws no separator above a group that starts the list", async () => {
    fixture.componentInstance.choices.set([new CompletionChoice("/review", null, null, "Commands"), new CompletionChoice("/plan", null, null, "Commands")]);
    await settleAsync();

    expect([DomFixture.all(list(), ".nol-completion-separator").length, DomFixture.all(list(), ".nol-completion-group-label").map(t => t.textContent)])
      .toEqual([0, ["Commands"]]);
  });

  it("shows a removable row's Remove button on the active row and the row under the pointer only, at the row's end, hidden from the keyboard and screen readers", async () => {
    await showRecentAsync();
    fixture.componentInstance.active.set(1);
    await settleAsync();
    await userEvent.hover(option(0));
    const away = getComputedStyle(removeButton(2)).visibility;
    await userEvent.hover(option(2));
    const row = option(1).getBoundingClientRect();
    const button = removeButton(1).getBoundingClientRect();
    const box = list().getBoundingClientRect();

    expect([getComputedStyle(removeButton(1)).visibility, away, getComputedStyle(removeButton(2)).visibility]).toEqual(["visible", "hidden", "visible"]);
    expect([removeButton(1).tabIndex, removeButton(1).getAttribute("aria-hidden"), DomFixture.all(option(0), ".nol-completion-remove").length]).toEqual([-1, "true", 0]);
    AppearanceFixture.expectPixels(button.width, AppearanceFixture.measureLook("icon-button-target"));
    AppearanceFixture.expectPixels(box.right - button.right,
      AppearanceFixture.measureLook("border-width") + AppearanceFixture.measureLook("menu-item-inset") + AppearanceFixture.measureLook("tab-inset"));
    AppearanceFixture.expectPixels(button.top + button.height / 2, row.top + row.height / 2);
    expect(DomFixture.one(option(1), ".nol-completion-label").getBoundingClientRect().right).toBeLessThanOrEqual(button.left);
  });

  it("describes a removable option as one Delete removes, and no other option", async () => {
    await showRecentAsync();
    const hint = document.getElementById(option(1).getAttribute("aria-describedby") ?? String.empty);

    expect([hint?.textContent, hint?.hidden, option(2).getAttribute("aria-describedby") === option(1).getAttribute("aria-describedby"), option(0).hasAttribute("aria-describedby")])
      .toEqual(["Delete removes it.", true, true, false]);
  });

  it("reports a clicked Remove button's choice as removed, not chosen, as the instance its owner gave, and keeps the focus in the owner's field", async () => {
    const given = await showRecentAsync();
    const field = DomFixture.one(DomFixture.host(fixture), ".field");
    field.focus();
    await userEvent.hover(option(2));

    await userEvent.click(removeButton(2));

    expect(fixture.componentInstance.removed()).toBe(given[2]);
    expect([fixture.componentInstance.chosen(), document.activeElement]).toEqual([null, field]);
  });

  it("shows a choice's match in the emphasis weight inside its unchanged label", async () => {
    await showRecentAsync();
    const label = DomFixture.one(option(1), ".nol-completion-label");
    const match = DomFixture.one(label, ".nol-completion-match");

    expect([label.textContent, match.textContent, getComputedStyle(match).fontWeight, getComputedStyle(label).fontWeight, DomFixture.all(option(2), ".nol-completion-match").length])
      .toEqual(["D:/Projects/noldova/ui-components", "noldova/ui-components", "500", "400", 0]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`shows a choice's description under its label, from the label's start, in a small muted line 0.25rem inside the row's fill above and below, the row growing by that line and the icon staying centred on the label's line, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        fixture.componentInstance.choices.set([new CompletionChoice("lsass", "Command", "terminal", null, false, null, "Local Security Authority process"),
          new CompletionChoice("/clear", "Command")]);
        await settleAsync();
        const label = DomFixture.one(option(0), ".nol-completion-label").getBoundingClientRect();
        const line = DomFixture.one(option(0), ".nol-completion-description");
        const description = line.getBoundingClientRect();
        const icon = DomFixture.one(option(0), ".nol-completion-icon").getBoundingClientRect();
        const fill = RowFillFixture.edgesOf(option(0));
        const padding = AppearanceFixture.measureLook("space-1");
        const small = AppearanceFixture.measureLook("text-small");

        expect(line.textContent).toBe("Local Security Authority process");
        AppearanceFixture.expectPixels(description.left, label.left);
        AppearanceFixture.expectPixels(description.top, label.bottom);
        AppearanceFixture.expectPixels(label.top - fill[0], padding);
        AppearanceFixture.expectPixels(fill[1] - description.bottom, padding);
        AppearanceFixture.expectPixels(description.height, small + AppearanceFixture.toPixels(0.25));
        AppearanceFixture.expectPixels(icon.top + icon.height / 2, label.top + label.height / 2);
        expect([getComputedStyle(line).fontSize, getComputedStyle(line).color]).toEqual([`${small}px`, AppearanceFixture.readColor(theme, mode, "text-muted")]);
        AppearanceFixture.expectPixels(option(1).getBoundingClientRect().height, RowFillFixture.heightOf("menu-item-height"));
      });

  it("cuts a description too long for its row to one line with an ellipsis, before the note's column, with no native title", async () => {
    const text = "Tracks the changes to a folder's files and shares them with other copies of the folder";
    fixture.componentInstance.choices.set([new CompletionChoice("git", "Command", null, null, false, null, text), new CompletionChoice("/clear")]);
    fixture.componentInstance.width.set("12rem");
    await settleAsync();
    const line = DomFixture.one(option(0), ".nol-completion-description");
    const label = DomFixture.one(option(0), ".nol-completion-label").getBoundingClientRect();
    const note = DomFixture.one(option(0), ".nol-completion-note").getBoundingClientRect();

    AppearanceFixture.expectTruncates(line);
    AppearanceFixture.expectPixels(line.getBoundingClientRect().height, AppearanceFixture.measureLook("text-small") + AppearanceFixture.toPixels(0.25));
    expect([line.hasAttribute("title"), line.getBoundingClientRect().right <= note.left, label.bottom <= line.getBoundingClientRect().top + 1 / 32]).toEqual([false, true, true]);
  });

  it("keeps its height of twelve rows without descriptions, so fewer described rows show, and scrolls its active described row whole into view as it moves both ways", async () => {
    fixture.componentInstance.choices.set(CompletionChoicesFixture.described(20));
    await settleAsync();
    const frame = 2 * (AppearanceFixture.measureLook("menu-padding") + AppearanceFixture.measureLook("border-width"));
    const height = option(0).getBoundingClientRect().height;
    const twelve = list().getBoundingClientRect().height;
    const inView = (index: number): boolean => {
      const box = list().getBoundingClientRect();
      const row = option(index).getBoundingClientRect();
      return row.top >= box.top - 1 / 32 && row.bottom <= box.bottom + 1 / 32;
    };
    fixture.componentInstance.active.set(19);
    await settleAsync();
    const last = inView(19);
    fixture.componentInstance.active.set(2);
    await settleAsync();

    expect(height).toBeGreaterThan(RowFillFixture.heightOf("menu-item-height"));
    AppearanceFixture.expectPixels(twelve, 12 * RowFillFixture.heightOf("menu-item-height") + frame);
    expect([last, inView(2), list().scrollTop > 0]).toEqual([true, true, true]);
  });

  it("describes an option by its description, and a removable one by its description and then the Delete hint, and an option with neither by nothing", async () => {
    fixture.componentInstance.choices.set([new CompletionChoice("lsass", null, null, null, false, null, "Local Security Authority process"),
      new CompletionChoice("notes", null, "history", "Recent", true, null, "The notes opened last"), new CompletionChoice("/clear")]);
    await settleAsync();
    const descriptions = (index: number): (string | null | undefined)[] =>
      (option(index).getAttribute("aria-describedby") ?? String.empty).split(" ").map(t => document.getElementById(t)?.textContent);

    expect([descriptions(0), descriptions(1), option(2).hasAttribute("aria-describedby"), option(0).getAttribute("aria-label")])
      .toEqual([["Local Security Authority process"], ["The notes opened last", "Delete removes it."], false, "lsass"]);
  });

  it("scrolls a list mixing rows with and without descriptions so each row the keys reach below its view rests whole on its bottom edge, and each above on its top edge", async () => {
    fixture.componentInstance.choices.set(CompletionChoicesFixture.mixed(30));
    await settleAsync();
    const border = AppearanceFixture.measureLook("border-width");
    const gaps = async (indexes: readonly number[], gap: (box: DOMRect, row: DOMRect) => number): Promise<number[]> => {
      const found: number[] = [];
      for (const index of indexes) {
        const before = list().scrollTop;
        fixture.componentInstance.active.set(index);
        await settleAsync();
        if (list().scrollTop !== before)
          found.push(gap(list().getBoundingClientRect(), option(index).getBoundingClientRect()));
      }
      return found;
    };
    const down = await gaps(Array.from({ length: 29 }, (_, index) => index + 1), (box, row) => box.bottom - border - row.bottom);
    const up = await gaps(Array.from({ length: 29 }, (_, index) => 28 - index), (box, row) => row.top - box.top - border);

    expect([down.length > 10, up.length > 10]).toEqual([true, true]);
    for (const gap of [...down, ...up])
      AppearanceFixture.expectPixels(gap, 0);
  });

  it("shows a cut label's or description's full text in a tooltip under the pointer, and none for a label or description that fits", async () => {
    fixture.componentInstance.showCut();
    await settleAsync();
    const first = ShownTooltipFixture.text();
    await userEvent.hover(DomFixture.one(option(1), ".nol-completion-label"));
    await settleAsync();
    const fittingLabel = ShownTooltipFixture.text();
    await userEvent.hover(DomFixture.one(option(1), ".nol-completion-description"));
    await settleAsync();
    const fittingDescription = ShownTooltipFixture.text();
    await userEvent.hover(DomFixture.one(option(0), ".nol-completion-description"));
    const description = await DomChangeFixture.untilAsync(() => DomFixture.present(ShownTooltipFixture.text()));
    await userEvent.hover(DomFixture.one(DomFixture.host(fixture), ".field"));
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBeUndefined());
    await userEvent.hover(DomFixture.one(option(0), ".nol-completion-label"));

    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBe(CompletionChoicesFixture.longLabel));
    expect([first, fittingLabel, fittingDescription, description]).toEqual([undefined, undefined, undefined, CompletionChoicesFixture.longDescription]);
    await userEvent.hover(DomFixture.one(DomFixture.host(fixture), ".field"));
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBeUndefined());
  });

  for (const match of [null, new CompletionMatch(0, 3)])
    for (const name of ["label", "description"])
      it(`shows a cut ${name}'s full text beside the list, level with it, clear of the other rows, ${Object.isNull(match) ? "with nothing" : "with what was typed"} marked in the label`, async () => {
        // Room above the first row, so the window's edge doesn't push the tooltip down.
        DomFixture.host(fixture).style.paddingTop = "10rem";
        fixture.componentInstance.showCut();
        fixture.componentInstance.choices.set([
          new CompletionChoice(CompletionChoicesFixture.longLabel, "Command", null, null, false, match, CompletionChoicesFixture.longDescription),
          new CompletionChoice("/clear", "Command")
        ]);
        await settleAsync();
        const part = DomFixture.one(option(0), `.nol-completion-${name}`);
        await userEvent.hover(part);
        await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBe(part.textContent?.trim()));
        const shown = ShownTooltipFixture.box();
        const text = part.getBoundingClientRect();
        const marks = DomFixture.all(option(0), ".nol-completion-match").length;
        await userEvent.hover(DomFixture.one(DomFixture.host(fixture), ".field"));
        await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBeUndefined());

        expect(marks).toBe(Object.isNull(match) ? 0 : 1);
        AppearanceFixture.expectPixels(shown.left - list().getBoundingClientRect().right, ShownTooltipFixture.gap());
        AppearanceFixture.expectPixels(shown.top + shown.height / 2, text.top + text.height / 2);
      });

  it("shows a cut label's full text below the label when neither side of the list has room for it", async () => {
    const label = `${CompletionChoicesFixture.longLabel} `.repeat(16).trim();
    fixture.componentInstance.width.set("calc(100vw - 2rem)");
    fixture.componentInstance.choices.set([new CompletionChoice(label), new CompletionChoice("/plan")]);
    await settleAsync();
    const part = DomFixture.one(option(0), ".nol-completion-label");
    await userEvent.hover(part);
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBe(label));
    const below = ShownTooltipFixture.box().top - part.getBoundingClientRect().bottom;
    await userEvent.hover(DomFixture.one(DomFixture.host(fixture), ".field"));
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBeUndefined());

    AppearanceFixture.expectPixels(below, ShownTooltipFixture.gap());
  });

  it("shows the active row's label and description, joined, beside the list and level with the row each time its owner moves it to a cut row, and none on a row that fits or before a move", async () => {
    fixture.componentInstance.showCut();
    await settleAsync();
    const first = ShownTooltipFixture.text();
    fixture.componentInstance.active.set(2);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBe(`/plan, ${CompletionChoicesFixture.longDescription}`));
    const box = list().getBoundingClientRect();
    const row = option(2).getBoundingClientRect();
    const shown = ShownTooltipFixture.box();
    const isBeside = shown.left >= box.right - 0.5 || shown.right <= box.left + 0.5;
    fixture.componentInstance.active.set(1);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBeUndefined());
    fixture.componentInstance.active.set(0);
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBe(`${CompletionChoicesFixture.longLabel}, ${CompletionChoicesFixture.longDescription}`));
    expect([first, isBeside]).toEqual([undefined, true]);
    AppearanceFixture.expectPixels(shown.top + shown.height / 2, row.top + row.height / 2);
  });

  it("hides the active row's tooltip on the first Escape, marking it handled, and once its owner changes the choices", async () => {
    fixture.componentInstance.showCut();
    await settleAsync();
    const field = DomFixture.one(DomFixture.host(fixture), ".field");
    const escapes: boolean[] = [];
    field.addEventListener("keydown", event => escapes.push(event.defaultPrevented));
    field.focus();
    fixture.componentInstance.active.set(2);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBe(`/plan, ${CompletionChoicesFixture.longDescription}`));
    await userEvent.keyboard("{Escape}");
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBeUndefined());
    await userEvent.keyboard("{Escape}");
    fixture.componentInstance.active.set(0);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBe(`${CompletionChoicesFixture.longLabel}, ${CompletionChoicesFixture.longDescription}`));
    fixture.componentInstance.choices.set([...fixture.componentInstance.choices()]);
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBeUndefined());
    expect(escapes).toEqual([true, false]);
  });

  it("makes no announcer without an app's layer, and tells no row while it is in the page", async () => {
    const told = vi.fn();
    const made = vi.fn(() => ({ announce: told }));
    const layer = new FrameOverlayLayerFixture();
    const seen: number[] = [];
    for (const provided of [[], [provideOverlayLayer(() => layer)]]) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce, { provide: Announcer, useFactory: made }, ...provided] });
      fixture = TestBed.createComponent(CompletionHostComponent);
      await fixture.whenStable();
      seen.push(made.mock.calls.length, told.mock.calls.length);
    }

    expect(seen).toEqual([0, 0, 1, 0]);
  });
});
