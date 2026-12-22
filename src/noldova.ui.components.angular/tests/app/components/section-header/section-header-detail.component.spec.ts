/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { page, userEvent } from "vitest/browser";

import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { SectionHeaderActionDirective } from "../../../../src/app/components/section-header/section-header-action.directive";
import { SectionHeaderComponent } from "../../../../src/app/components/section-header/section-header.component";
import { SectionHeaderDetailDirective } from "../../../../src/app/components/section-header/section-header-detail.directive";
import { TreeComponent } from "../../../../src/app/components/tree/tree.component";
import { SectionHeaderCaretPosition } from "../../../../src/app/enums/section-header-caret-position";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import type { IconName } from "../../../../src/app/models/icon-name";
import type { Theme } from "../../../../src/app/models/theme";
import { TreeNode } from "../../../../src/app/models/tree.node";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [IconButtonComponent, SectionHeaderActionDirective, SectionHeaderComponent, SectionHeaderDetailDirective, TreeComponent],
  template: `
    <div class="list" [attr.dir]="direction()" [style.width.rem]="width()">
      <nol-section-header class="counted" [label]="label()" [uppercase]="true" [collapsible]="true" [level]="4" controls="counted-rows" [(expanded)]="isOpen">
        <span nolSectionHeaderDetail>{{ count() }}</span>
      </nol-section-header>
      <div id="counted-rows"><nol-tree label="Tags" [nodes]="rows" /></div>
      <nol-section-header class="acting" label="Branches" [uppercase]="true" [collapsible]="true" [actionsShown]="actionsShown()">
        <span nolSectionHeaderDetail>{{ names() }}</span>
        <button type="button" nol-icon-button nolSectionHeaderAction icon="add" label="New branch"></button>
      </nol-section-header>
      <nol-section-header class="bare" [label]="label()" [uppercase]="true" [collapsible]="true" />
    </div>
  `
})
class DetailSectionHeaderHostComponent {
  public readonly label = signal("Tags");
  public readonly count = signal(12);
  public readonly names = signal("origin, upstream");
  public readonly direction = signal("ltr");
  public readonly width = signal(16);
  public readonly isOpen = signal(true);
  public readonly actionsShown = signal(false);
  public readonly rows: readonly TreeNode[] = [new TreeNode("v1", "v1.0.0", "sell")];
}

describe("SectionHeaderComponent with a detail", () => {
  let fixture: ComponentFixture<DetailSectionHeaderHostComponent>;
  let host: DetailSectionHeaderHostComponent;

  async function renderAsync(theme?: Theme, mode?: ThemeMode): Promise<void> {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(DetailSectionHeaderHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  }

  async function changeAsync(change: () => void): Promise<void> {
    change();
    await fixture.whenStable();
  }

  const header = (name: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), `.${name}`);
  const part = (name: string, selector: string): DOMRect => DomFixture.oneOf(header(name), selector, Element).getBoundingClientRect();
  const detail = (name: string): HTMLElement => DomFixture.one(header(name), ".nol-section-header-detail");
  const lineHeight = (name: string): number => Number.parseFloat(getComputedStyle(DomFixture.one(header(name), ".nol-section-header-label")).lineHeight);
  const actions = (): HTMLElement => DomFixture.one(header("acting"), ".nol-section-header-actions");

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  it("moves the heading role and level to an element holding the label and the button, with the detail outside it, read after the heading", async () => {
    await renderAsync();
    const heading = DomFixture.one(header("counted"), ".nol-section-header-heading");

    expect([header("counted").getAttribute("role"), header("counted").getAttribute("aria-level"), heading.getAttribute("role"), heading.getAttribute("aria-level"),
      heading.contains(detail("counted")), heading.textContent?.includes("12"), detail("counted").textContent?.trim(), header("bare").getAttribute("role")])
      .toEqual([null, null, "heading", "4", false, false, "12", "heading"]);
  });

  it("keeps its group open when the person presses its detail, and folds it from its button", async () => {
    await renderAsync();

    detail("counted").click();
    await fixture.whenStable();
    const afterDetail = host.isOpen();
    DomFixture.oneOf(header("counted"), ".nol-section-header-toggle", HTMLButtonElement).click();
    await fixture.whenStable();

    expect([afterDetail, host.isOpen()]).toEqual([true, false]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`ends its detail 0.5rem from its end, or 0.25rem before its action, in the small muted text on the label's first line, never in capitals, from the ${theme.id} theme in ${mode} mode`,
        async () => {
          await renderAsync(theme, mode);
          const box = header("counted").getBoundingClientRect();
          const plain = header("bare").getBoundingClientRect();
          const text = part("counted", ".nol-section-header-label");
          const count = detail("counted").getBoundingClientRect();
          const names = detail("acting").getBoundingClientRect();
          const button = part("acting", "[nolSectionHeaderAction]");
          const style = getComputedStyle(detail("counted"));

          AppearanceFixture.expectLook(`${box.height}px`, theme, "section-header-height", "height");
          AppearanceFixture.expectPixels(box.height, plain.height);
          AppearanceFixture.expectPixels(text.left - box.left, part("bare", ".nol-section-header-label").left - plain.left);
          AppearanceFixture.expectPixels(box.right - count.right, AppearanceFixture.measureLook("space-2"));
          AppearanceFixture.expectPixels(button.left - names.right, AppearanceFixture.measureLook("space-1"));
          AppearanceFixture.expectPixels(count.top + count.height / 2, text.top + lineHeight("counted") / 2);
          AppearanceFixture.expectPixels(names.top + names.height / 2, part("acting", ".nol-section-header-label").top + lineHeight("acting") / 2);
          AppearanceFixture.expectRem(style.fontSize, 0.75);
          expect([style.color, style.fontWeight, style.textTransform, style.letterSpacing, getComputedStyle(DomFixture.one(header("counted"), "[nolSectionHeaderDetail]")).whiteSpace])
            .toEqual([AppearanceFixture.readColor(theme, mode, "text-muted"), "400", "none", "normal", "nowrap"]);
        });

  it("ends its detail 0.5rem from its start in a right-to-left layout, before the label", async () => {
    await renderAsync();
    await changeAsync(() => host.direction.set("rtl"));
    const box = header("counted").getBoundingClientRect();
    const count = detail("counted").getBoundingClientRect();

    AppearanceFixture.expectPixels(count.left - box.left, AppearanceFixture.measureLook("space-2"));
    expect(part("counted", ".nol-section-header-label").left).toBeGreaterThan(count.right);
  });

  it("wraps a long label before its whole detail in a narrow header, keeping the detail on the label's first line", async () => {
    await renderAsync();
    await changeAsync(() => {
      host.width.set(8);
      host.label.set("Tags from every remote");
    });
    const text = part("counted", ".nol-section-header-label");
    const count = detail("counted").getBoundingClientRect();

    expect(Math.round(text.height / lineHeight("counted"))).toBeGreaterThan(1);
    expect(text.right).toBeLessThanOrEqual(count.left);
    AppearanceFixture.expectPixels(count.top + count.height / 2, text.top + lineHeight("counted") / 2);
  });

  it("keeps a short label whole in a 15rem header and ends a long detail with an ellipsis, 0.25rem before the action", async () => {
    await renderAsync();
    await changeAsync(() => {
      host.width.set(15);
      host.names.set("origin, upstream, backup, mirror, archive, fork");
    });
    const label = DomFixture.one(header("acting"), ".nol-section-header-label");
    const names = DomFixture.one(detail("acting"), ".nol-section-header-detail-text");
    const box = names.getBoundingClientRect();
    const action = part("acting", "[nolSectionHeaderAction]");

    expect([Math.round(label.getBoundingClientRect().height / lineHeight("acting")), label.scrollWidth <= label.clientWidth]).toEqual([1, true]);
    expect([names.scrollWidth > names.clientWidth, getComputedStyle(names).textOverflow]).toEqual([true, "ellipsis"]);
    expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(box.left);
    AppearanceFixture.expectPixels(action.left - box.right, AppearanceFixture.measureLook("space-1"));
    AppearanceFixture.expectPixels(header("acting").getBoundingClientRect().right - action.right, AppearanceFixture.measureLook("space-1"));
  });

  it("holds no detail and no heading element of its own, at the same height, when its owner gives it none", async () => {
    await renderAsync();

    expect([header("bare").querySelector(".nol-section-header-detail"), header("bare").querySelector(".nol-section-header-heading")]).toEqual([null, null]);
    AppearanceFixture.expectPixels(header("counted").getBoundingClientRect().height, header("bare").getBoundingClientRect().height);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`shows its actions at rest, in the place they take while hovered, when its owner asks, from the ${theme.id} theme in ${mode} mode`, async () => {
        await renderAsync(theme, mode);
        const hidden = getComputedStyle(actions()).opacity;
        await changeAsync(() => host.actionsShown.set(true));
        const rest = getComputedStyle(actions()).opacity;
        const place = part("acting", "[nolSectionHeaderAction]");
        await userEvent.hover(DomFixture.oneOf(header("acting"), ".nol-section-header-label", Element));
        const hovered = part("acting", "[nolSectionHeaderAction]");
        await userEvent.unhover(header("acting"));
        const box = header("acting").getBoundingClientRect();

        expect([hidden, rest, getComputedStyle(actions()).opacity]).toEqual(["0", "1", "1"]);
        expect([hovered.left, hovered.top].map(Math.round)).toEqual([place.left, place.top].map(Math.round));
        AppearanceFixture.expectPixels(box.right - place.right, AppearanceFixture.measureLook("space-1"));
      });
});

@Component({
  imports: [IconButtonComponent, SectionHeaderActionDirective, SectionHeaderComponent, SectionHeaderDetailDirective],
  template: `
    <div [attr.dir]="direction()" [style.width]="width()">
      <nol-section-header [label]="label()" [uppercase]="true" [collapsible]="collapsible()" [caretPosition]="position" [icon]="icon()" [actionsShown]="true">
        <span nolSectionHeaderDetail>{{ detail() }}</span>
        <button type="button" nol-icon-button nolSectionHeaderAction icon="undo" label="Discard all"></button>
        <button type="button" nol-icon-button nolSectionHeaderAction icon="add" label="Stage all"></button>
        @if (hasMore()) {
          <button type="button" nol-icon-button nolSectionHeaderAction icon="more_horiz" label="More"></button>
        }
      </nol-section-header>
    </div>
  `
})
class NarrowSectionHeaderHostComponent {
  public readonly position: SectionHeaderCaretPosition = SectionHeaderCaretPosition.Start;
  public readonly collapsible = signal(true);
  public readonly direction = signal("ltr");
  public readonly icon = signal<IconName | null>(null);
  public readonly width = signal("var(--nol-dock-min-size)");
  public readonly label = signal("Changes");
  public readonly detail = signal("128");
  public readonly hasMore = signal(true);
}

describe("SectionHeaderComponent with a detail and three actions in the narrowest dock", () => {
  let fixture: ComponentFixture<NarrowSectionHeaderHostComponent>;
  let host: NarrowSectionHeaderHostComponent;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(NarrowSectionHeaderHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  const one = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);

  function expectActionsInside(): void {
    const box = one("nol-section-header").getBoundingClientRect();
    const buttons = [...DomFixture.host(fixture).querySelectorAll("[nolSectionHeaderAction]")].map(t => t.getBoundingClientRect());

    expect(buttons.length).toBe(3);
    for (const button of buttons) {
      AppearanceFixture.expectPixels(button.width, AppearanceFixture.measureLook("icon-button-target"));
      expect(button.left).toBeGreaterThanOrEqual(box.left);
      expect(button.right).toBeLessThanOrEqual(box.right);
    }
  }

  for (const direction of ["ltr", "rtl"])
    it(`keeps the three buttons whole and inside it and cuts its label with an ellipsis, its name whole, in a ${direction} layout`, async () => {
      host.direction.set(direction);
      await fixture.whenStable();
      const label = one(".nol-section-header-label");

      expectActionsInside();
      expect([label.scrollWidth > label.clientWidth, label.clientWidth > 0, getComputedStyle(label).textOverflow, getComputedStyle(label).overflowX]).toEqual([true, true, "ellipsis", "hidden"]);
      expect(one(".nol-section-header-detail").clientWidth).toBe(0);
      await expect.element(page.getByRole("button", { name: "Changes", exact: true })).toBeVisible();
    });

  for (const icon of [null, "inventory_2"] satisfies readonly (IconName | null)[])
    it(`cuts the label of a header that doesn't collapse the same way, ${icon === null ? "without" : "with"} an icon`, async () => {
      host.collapsible.set(false);
      host.icon.set(icon);
      host.width.set("7rem");
      await fixture.whenStable();
      const text = one(icon === null ? ".nol-section-header-heading" : ".nol-section-header-label");

      expectActionsInside();
      expect([text.scrollWidth > text.clientWidth, getComputedStyle(text).textOverflow, getComputedStyle(text).overflowX]).toEqual([true, "ellipsis", "hidden"]);
    });

  const shownDetail = (): string => {
    const box = one(".nol-section-header-detail").getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(one("[nolSectionHeaderDetail]"));
    const text = range.getBoundingClientRect();
    if (text.top >= box.bottom || box.width === 0)
      return "hidden";
    return text.left >= box.left - 0.5 && text.right <= box.right + 0.5 ? "whole" : "cut";
  };

  for (const direction of ["ltr", "rtl"])
    for (const count of ["7", "120", "1,204", "+120 \u22123"])
      it(`shows the count ${count} whole or not at all at every width, always in the page for a screen reader, in a ${direction} layout`, async () => {
        host.direction.set(direction);
        host.detail.set(count);
        const seen: string[] = [];
        for (let width = 18; width >= 8; width -= 0.125) {
          host.width.set(`${width}rem`);
          await fixture.whenStable();
          expectActionsInside();
          seen.push(shownDetail());
        }
        const style = getComputedStyle(one("[nolSectionHeaderDetail]"));

        expect([seen[0], seen.at(-1), seen.includes("cut"), seen.lastIndexOf("whole") < seen.indexOf("hidden")]).toEqual(["whole", "hidden", false, true]);
        expect([one(".nol-section-header-detail").textContent.trim(), style.display, style.visibility]).toEqual([count, "inline", "visible"]);
      });

  for (const direction of ["ltr", "rtl"])
    it(`shows a text whole, then cut after at least four letters with its whole ellipsis, then not at all, as its header narrows, in a ${direction} layout`, async () => {
      host.direction.set(direction);
      const seenOf = async (words: string): Promise<readonly string[]> => {
        host.detail.set(words);
        const seen: string[] = [];
        for (let width = 20; width >= 8; width -= 0.125) {
          host.width.set(`${width}rem`);
          await fixture.whenStable();
          expectActionsInside();
          seen.push(shownDetail());
          if (seen.at(-1) === "cut")
            expect(one(".nol-section-header-detail-text").getBoundingClientRect().width).toBeGreaterThanOrEqual(leastWidth);
        }
        return seen.filter((t, index) => t !== seen[index - 1]);
      };
      host.width.set("20rem");
      host.detail.set("orig\u2026");
      await fixture.whenStable();
      const leastWidth = one(".nol-section-header-detail-text").getBoundingClientRect().width;

      expect([await seenOf("origin, upstream"), await seenOf("main")]).toEqual([["whole", "cut", "hidden"], ["whole", "hidden"]]);
      expect(one(".nol-section-header-detail").textContent.trim()).toBe("main");
    });

  it("shows a short count and hides a long one at the dock's narrowest width beside two actions", async () => {
    host.label.set("Staged");
    host.hasMore.set(false);
    host.detail.set("7");
    await fixture.whenStable();
    const short = shownDetail();
    host.detail.set("120");
    await fixture.whenStable();

    expect([short, shownDetail()]).toEqual(["whole", "hidden"]);
  });

  const tipParts = (): readonly string[] => [...document.querySelectorAll(".nol-tooltip-title, .nol-tooltip-description")].map(t => t.textContent.trim());
  const descriptionOf = (element: HTMLElement): string => (element.getAttribute("aria-describedby") ?? "").split(" ")
    .map(t => document.getElementById(t)?.textContent ?? "").join(" ").trim();

  for (const [isCollapsible, first, second] of [[true, "1,204,120", "98,765,432"], [false, "1,204,120", "98,765,432"], [true, "origin, upstream", "upstream, backup"],
    [false, "origin, upstream", "upstream, backup"]] as const)
    it(`gives a hidden detail in its tooltip and its description, the new one once it changes, and neither while it shows, ${first}, ${isCollapsible ? "" : "not "}collapsible`, async () => {
      host.collapsible.set(isCollapsible);
      host.label.set("Staged");
      host.width.set(isCollapsible ? "10rem" : "9rem");
      host.hasMore.set(false);
      host.detail.set(first);
      await fixture.whenStable();
      const anchor = (): HTMLElement => one(isCollapsible ? ".nol-section-header-toggle" : ".nol-section-header-heading");
      await DomChangeFixture.untilAsync(() => expect(descriptionOf(anchor())).toBe(first));
      await userEvent.hover(anchor());
      await DomChangeFixture.untilAsync(() => expect(tipParts()).toEqual(["Staged", first]));
      host.detail.set(second);
      await DomChangeFixture.untilAsync(() => expect([tipParts(), descriptionOf(anchor())]).toEqual([["Staged", second], second]));
      host.width.set("20rem");
      await DomChangeFixture.untilAsync(() => expect([tipParts(), descriptionOf(anchor()), shownDetail()]).toEqual([[], "", "whole"]));
      await userEvent.unhover(anchor());
    });

  // A zoomed page rounds an element's top and bottom apart, which no scale set from a test does, so the error is added here.
  it("knows a hidden count whose top reads a rounding error above its line's end, and one that fits again", async () => {
    host.label.set("Staged");
    host.hasMore.set(false);
    host.detail.set("1,204,120");
    host.width.set("18rem");
    await fixture.whenStable();
    const text = one(".nol-section-header-detail-text");
    const read = text.getBoundingClientRect.bind(text);
    text.getBoundingClientRect = () => {
      const box = read();
      return new DOMRect(box.x, box.y - 0.00001, box.width, box.height);
    };
    for (const [width, described] of [["9rem", "1,204,120"], ["18rem", ""]] as const) {
      host.width.set(width);
      await fixture.whenStable();
      await DomChangeFixture.untilAsync(() => expect(descriptionOf(one(".nol-section-header-toggle"))).toBe(described));
    }
  });

  it("gives a hidden count in its tooltip when the keyboard reaches its button", async () => {
    host.label.set("Staged");
    host.hasMore.set(false);
    host.detail.set("1,204,120");
    await fixture.whenStable();
    await DomChangeFixture.untilAsync(() => expect(descriptionOf(one(".nol-section-header-toggle"))).toBe("1,204,120"));

    await userEvent.keyboard("{Tab}");

    expect(document.activeElement).toBe(one(".nol-section-header-toggle"));
    await DomChangeFixture.untilAsync(() => expect(tipParts()).toEqual(["Staged", "1,204,120"]));
  });

  it("cuts a detail with words once a count becomes one", async () => {
    host.label.set("Staged");
    host.hasMore.set(false);
    host.width.set("12.25rem");
    host.detail.set("120");
    await fixture.whenStable();
    const count = shownDetail();
    host.detail.set("120 changed files");
    await fixture.whenStable();
    const text = one(".nol-section-header-detail-text");

    expect([count, shownDetail(), text.scrollWidth > text.clientWidth, getComputedStyle(text).textOverflow]).toEqual(["whole", "cut", true, "ellipsis"]);
  });

  it("cuts its detail first, with its label whole, while the label fits", async () => {
    host.detail.set("origin");
    const label = one(".nol-section-header-label");
    const cut: boolean[][] = [];
    for (let width = 14; width >= 8; width -= 0.25) {
      host.width.set(`${width}rem`);
      await fixture.whenStable();
      expectActionsInside();
      cut.push([shownDetail() !== "whole", label.scrollWidth > label.clientWidth]);
    }

    expect(cut[0]).toEqual([false, false]);
    expect(cut.some(([isDetailCut, isLabelCut]) => isDetailCut === true && isLabelCut === false)).toBe(true);
    expect(cut.filter(([isDetailCut, isLabelCut]) => isDetailCut === false && isLabelCut === true)).toEqual([]);
  });
});

@Component({
  imports: [SectionHeaderComponent],
  template: `
    <div class="list" [attr.dir]="direction()">
      <nol-section-header class="start" label="Stashes" [icon]="icon()" [uppercase]="true" [collapsible]="true" [caretPosition]="position()" [(expanded)]="isOpen" />
      <nol-section-header class="end" label="Stashes" [icon]="icon()" [uppercase]="true" [collapsible]="true" />
    </div>
  `,
  styles: [".list { width: 16rem; }"]
})
class CaretSectionHeaderHostComponent {
  public readonly icon = signal<IconName | null>(null);
  public readonly direction = signal("ltr");
  public readonly isOpen = signal(true);
  public readonly position = signal(SectionHeaderCaretPosition.Start);
}

describe("SectionHeaderComponent with its caret at the start", () => {
  let fixture: ComponentFixture<CaretSectionHeaderHostComponent>;
  let host: CaretSectionHeaderHostComponent;

  async function renderAsync(theme?: Theme, mode?: ThemeMode): Promise<void> {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(CaretSectionHeaderHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  }

  async function changeAsync(change: () => void): Promise<void> {
    change();
    await fixture.whenStable();
  }

  const header = (name: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), `.${name}`);
  const part = (name: string, selector: string): DOMRect => DomFixture.oneOf(header(name), selector, Element).getBoundingClientRect();
  const caret = (): HTMLElement => DomFixture.one(header("start"), ".nol-section-header-caret");
  const lineHeight = (): number => Number.parseFloat(getComputedStyle(DomFixture.one(header("start"), ".nol-section-header-label")).lineHeight);

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`puts its caret 0.5rem from its start and its label 0.25rem after it, on the label's first line, at a header's height, from the ${theme.id} theme in ${mode} mode`, async () => {
        await renderAsync(theme, mode);
        const box = header("start").getBoundingClientRect();
        const glyph = caret().getBoundingClientRect();
        const text = part("start", ".nol-section-header-label");
        const toggle = DomFixture.one(header("start"), ".nol-section-header-toggle");

        expect([toggle.firstElementChild === caret(), caret().getAttribute("aria-hidden"), caret().textContent]).toEqual([true, "true", "keyboard_arrow_down"]);
        AppearanceFixture.expectPixels(box.height, header("end").getBoundingClientRect().height);
        AppearanceFixture.expectPixels(glyph.left - box.left, AppearanceFixture.measureLook("space-2"));
        AppearanceFixture.expectPixels(text.left - glyph.right, AppearanceFixture.measureLook("space-1"));
        AppearanceFixture.expectLook(`${glyph.width}px`, theme, "section-header-caret", "width");
        AppearanceFixture.expectPixels(glyph.top + glyph.height / 2, text.top + lineHeight() / 2);
      });

  it("puts an icon 0.25rem after its caret, and the label where it follows the icon in a header with its caret at the end", async () => {
    await renderAsync();
    await changeAsync(() => host.icon.set("inventory_2"));
    const glyph = caret().getBoundingClientRect();
    const icon = part("start", ".nol-section-header-icon");

    AppearanceFixture.expectPixels(icon.left - glyph.right, AppearanceFixture.measureLook("space-1"));
    AppearanceFixture.expectPixels(part("start", ".nol-section-header-label").left - icon.right, part("end", ".nol-section-header-label").left - part("end", ".nol-section-header-icon").right);
  });

  it("turns its caret a quarter to the end while closed, and puts it 0.5rem from the right edge in a right-to-left layout", async () => {
    await renderAsync();
    await changeAsync(() => host.isOpen.set(false));
    const closed = getComputedStyle(caret()).rotate;
    await changeAsync(() => host.direction.set("rtl"));
    const closedBackwards = getComputedStyle(caret()).rotate;
    await changeAsync(() => host.isOpen.set(true));
    const box = header("start").getBoundingClientRect();
    const glyph = caret().getBoundingClientRect();

    expect([closed, closedBackwards, getComputedStyle(caret()).rotate]).toEqual(["-90deg", "90deg", "none"]);
    AppearanceFixture.expectPixels(box.right - glyph.right, AppearanceFixture.measureLook("space-2"));
    expect(part("start", ".nol-section-header-label").right).toBeLessThan(glyph.left);
  });

  it("puts its caret after its label again when its owner moves it to the end", async () => {
    await renderAsync();
    await changeAsync(() => host.position.set(SectionHeaderCaretPosition.End));

    AppearanceFixture.expectPixels(caret().getBoundingClientRect().left - part("start", ".nol-section-header-label").right, AppearanceFixture.measureLook("space-1"));
  });
});
