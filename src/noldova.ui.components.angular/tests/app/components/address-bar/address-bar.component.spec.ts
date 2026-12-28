/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Injector, type WritableSignal, afterNextRender, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";

import { AddressBarComponent } from "../../../../src/app/components/address-bar/address-bar.component";
import { AddressBarBorder } from "../../../../src/app/enums/address-bar-border";
import { DropdownRadius } from "../../../../src/app/enums/dropdown-radius";
import { AddressSegment } from "../../../../src/app/models/address-segment";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { RadiusLook } from "../../../fixtures/radius-look.fixture";
import { RowFillFixture } from "../../../fixtures/row-fill.fixture";
import { ShownTooltipFixture } from "../../../fixtures/shown-tooltip.fixture";

@Component({
  selector: "test-address-bar-host",
  imports: [AddressBarComponent],
  template: `
    <button type="button" class="before">Before</button>
    <nol-address-bar class="bar" [style.width]="width()" [attr.dir]="dir()" label="Location" [segments]="segments()" [path]="path()" [history]="history()" [suggestions]="suggestions()"
      [childrenOf]="childrenOf" [canBrowse]="canBrowse()" [canEdit]="canEdit()" [error]="error()" (navigated)="navigated.push($event)" (historyRemoved)="removed.push($event)"
      (browsed)="browsed.push(true)" (queryChange)="queries.push($event)" [keepsFocus]="keepsFocus()" [border]="border()" (editingEnded)="end($event)" />
  `,
  styles: ".bar { margin: 2rem; }"
})
class AddressBarHostComponent {
  public readonly width: WritableSignal<string> = signal("40rem");
  public readonly dir: WritableSignal<string | null> = signal(null);
  public readonly segments: WritableSignal<readonly AddressSegment[]> = signal([
    new AddressSegment("D:", "D:\\", "hard_drive"), new AddressSegment("Projects", "D:\\Projects"), new AddressSegment("noldova", "D:\\Projects\\noldova"),
    new AddressSegment("ui-components", "D:\\Projects\\noldova\\ui-components"), new AddressSegment("src", "D:\\Projects\\noldova\\ui-components\\src")
  ]);
  public readonly path: WritableSignal<string> = signal("D:\\Projects\\noldova\\ui-components\\src");
  public readonly history: WritableSignal<readonly string[]> = signal(["D:\\Projects\\noldova\\ui-components\\src", "D:\\Projects\\noldova\\commander", "C:\\Shared\\Reports"]);
  public readonly suggestions: WritableSignal<readonly string[]> = signal([]);
  public readonly canBrowse: WritableSignal<boolean> = signal(false);
  public readonly canEdit: WritableSignal<boolean> = signal(true);
  public readonly error: WritableSignal<string | null> = signal(null);
  public readonly keepsFocus: WritableSignal<boolean> = signal(true);
  public readonly border: WritableSignal<AddressBarBorder> = signal(AddressBarBorder.Default);
  public readonly navigated: string[] = [];
  public readonly ended: string[] = [];
  public focusesBefore: boolean = false;
  public readonly removed: string[] = [];
  public readonly browsed: boolean[] = [];
  public readonly queries: string[] = [];
  public readonly asked: string[] = [];
  public answer: (rows: readonly AddressSegment[]) => void = () => undefined;
  public fail: (reason: Error) => void = () => undefined;

  public end(isCancelled: boolean): void {
    this.ended.push(`${isCancelled ? "cancelled" : "entered"} after ${this.navigated.length.toString()}`);
    if (this.focusesBefore)
      DomFixture.one(document, ".before").focus();
  }

  public readonly childrenOf = (path: string): Promise<readonly AddressSegment[]> => {
    this.asked.push(path);
    return new Promise((resolve, reject) => {
      this.answer = resolve;
      this.fail = reject;
    });
  };
}

@Component({
  selector: "test-address-bar-radius-host",
  imports: [AddressBarComponent],
  template: `
    <nol-address-bar class="radius-bar" label="Location" [segments]="segments()" [path]="path()" [history]="history()" [childrenOf]="childrenOf" [dropdownRadius]="dropdownRadius()" />
  `,
  styles: ".radius-bar { width: 40rem; margin: 2rem; }"
})
class AddressBarRadiusHostComponent extends AddressBarHostComponent {
  public readonly dropdownRadius: WritableSignal<DropdownRadius> = signal(DropdownRadius.Large);
}

describe("AddressBarComponent", () => {
  let fixture: ComponentFixture<AddressBarHostComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(AddressBarHostComponent);
    await settleAsync();
  });

  afterEach(async () => {
    await userEvent.keyboard("{Escape}");
    fixture.destroy();
    AppearanceFixture.reset();
  });

  async function settleAsync(): Promise<void> {
    await whenSettledAsync(fixture);
  }

  async function whenSettledAsync<T>(settled: ComponentFixture<T>): Promise<void> {
    settled.detectChanges();
    await settled.whenStable();
    settled.detectChanges();
  }

  async function radiusHostAsync(): Promise<ComponentFixture<AddressBarRadiusHostComponent>> {
    const radiusFixture = TestBed.createComponent(AddressBarRadiusHostComponent);
    await whenSettledAsync(radiusFixture);
    return radiusFixture;
  }

  function bar(): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), "nol-address-bar");
  }

  function field(): HTMLElement {
    return DomFixture.one(bar(), ".nol-address-bar-field");
  }

  function crumbs(): HTMLElement[] {
    return DomFixture.all(bar(), ".nol-address-bar-crumbs > button");
  }

  function segments(): HTMLElement[] {
    return DomFixture.all(bar(), ".nol-address-bar-crumbs > .nol-address-bar-segment");
  }

  function chevrons(): HTMLElement[] {
    return DomFixture.all(bar(), ".nol-address-bar-crumbs > .nol-address-bar-chevron");
  }

  function input(): HTMLInputElement {
    return DomFixture.oneOf(bar(), ".nol-address-bar-input", HTMLInputElement);
  }

  function options(): HTMLElement[] {
    return DomFixture.all(document, ".nol-address-bar-list [role=\"option\"]");
  }

  function menuRows(): HTMLElement[] {
    return DomFixture.all(document, "nol-menu [nol-menu-item]");
  }

  function color(token: string): string {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.backgroundColor = `var(${token})`;
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  }

  function textColor(token: string): string {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.color = `var(${token})`;
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }

  async function editAsync(): Promise<void> {
    fixture.debugElement.query(By.directive(AddressBarComponent)).injector.get(AddressBarComponent).edit();
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(input()));
  }

  async function renderedAsync(): Promise<void> {
    const rendered = new Promise<void>(resolve => afterNextRender(() => resolve(), { injector: TestBed.inject(Injector) }));
    await settleAsync();
    await rendered;
  }

  async function typeAsync(text: string): Promise<void> {
    await userEvent.type(input(), text);
    await settleAsync();
  }

  it("is a toolbar named by its label of a button per segment, the last marked as the current location, with a chevron button between each two", () => {
    const toolbar = DomFixture.one(bar(), ".nol-address-bar-crumbs");

    expect([toolbar.getAttribute("role"), toolbar.getAttribute("aria-label")]).toEqual(["toolbar", "Location"]);
    expect(segments().map(t => [t.textContent?.trim(), t.getAttribute("aria-current")])).toEqual([
      ["hard_driveD:", null], ["Projects", null], ["noldova", null], ["ui-components", null], ["src", "location"]
    ]);
    expect(chevrons().map(t => t.getAttribute("aria-label"))).toEqual(["Folders in D:", "Folders in Projects", "Folders in noldova", "Folders in ui-components"]);
    expect(crumbs().map(t => t.className.includes("chevron") ? ">" : t.textContent?.trim())).toEqual(["hard_driveD:", ">", "Projects", ">", "noldova", ">", "ui-components", ">", "src"]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws the field as a text field, its segments as toolbar buttons and its chevrons muted, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        await settleAsync();
        await userEvent.hover(DomFixture.at(segments(), 2));
        const box = field().getBoundingClientRect();
        const look = getComputedStyle(field());
        const border = AppearanceFixture.measureLook("border-width");
        const first = DomFixture.at(segments(), 0).getBoundingClientRect();
        const icon = DomFixture.one(DomFixture.at(segments(), 0), ".nol-address-bar-segment-icon").getBoundingClientRect();
        const label = DomFixture.one(DomFixture.at(segments(), 1), ".nol-address-bar-segment-label").getBoundingClientRect();
        const second = DomFixture.at(segments(), 1).getBoundingClientRect();
        const chevron = DomFixture.at(chevrons(), 0).getBoundingClientRect();

        AppearanceFixture.expectPixels(box.height, AppearanceFixture.measureLook("field-height"));
        expect([look.backgroundColor, look.borderTopColor]).toEqual([color("--nol-input"), color("--nol-input-border")]);
        AppearanceFixture.expectLook(look.borderTopLeftRadius, theme, "radius-small", "border-top-left-radius", "border-radius");
        AppearanceFixture.expectPixels(first.left - box.left, border + AppearanceFixture.measureLook("tab-inset"));
        AppearanceFixture.expectPixels(first.height, AppearanceFixture.measureLook("icon-button") - 2 * border);
        AppearanceFixture.expectPixels(first.top + first.height / 2, box.top + box.height / 2);
        AppearanceFixture.expectPixels(icon.left - first.left, AppearanceFixture.measureLook("field-padding"));
        AppearanceFixture.expectPixels(icon.width, AppearanceFixture.measureLook("icon"));
        AppearanceFixture.expectPixels(label.left - second.left, AppearanceFixture.measureLook("field-padding"));
        AppearanceFixture.expectPixels(second.right - label.right, AppearanceFixture.measureLook("field-padding"));
        AppearanceFixture.expectPixels(chevron.width, AppearanceFixture.measureLook("icon"));
        AppearanceFixture.expectPixels(chevron.left, first.right);
        expect(getComputedStyle(DomFixture.at(chevrons(), 0)).color).toBe(textColor("--nol-icon-color"));
        expect([getComputedStyle(DomFixture.at(segments(), 2)).backgroundColor, getComputedStyle(DomFixture.at(segments(), 1)).backgroundColor])
          .toEqual([color("--nol-toolbar-hover"), "rgba(0, 0, 0, 0)"]);
      });

  it("reports a clicked segment's path as navigated", async () => {
    await userEvent.click(DomFixture.at(segments(), 2));

    expect(fixture.componentInstance.navigated).toEqual(["D:\\Projects\\noldova"]);
  });

  it("shows a segment's full path as its tooltip", async () => {
    await userEvent.hover(DomFixture.at(segments(), 2));

    await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")?.textContent?.trim()).toBe("D:\\Projects\\noldova"));
  });

  it("folds the leading segments into More when they don't fit, keeps the rest whole, and lists the folded ones in More nearest first, each with its icon", async () => {
    fixture.componentInstance.width.set("20rem");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(bar(), ".nol-address-bar-more").length).toBe(1));
    const shown = segments().map(t => t.textContent?.trim());
    const all = fixture.componentInstance.segments().map(t => t.label);
    const folded = all.slice(0, all.length - shown.length);
    const history = DomFixture.one(bar(), ".nol-address-bar-history").getBoundingClientRect();
    const last = DomFixture.at(segments(), segments().length - 1);
    const firstChevron = DomFixture.at(chevrons(), 0);

    expect(shown).toEqual(all.slice(folded.length));
    expect([crumbs()[0]?.classList.contains("nol-address-bar-more"), crumbs()[0]?.getAttribute("aria-label"), firstChevron.getAttribute("aria-label")])
      .toEqual([true, "More folders on the path", `Folders in ${folded.at(-1)}`]);
    expect(DomFixture.all(bar(), ".nol-address-bar-crumbs .nol-address-bar-segment-label").every(t => t.scrollWidth <= t.clientWidth)).toBe(true);
    expect(last.getBoundingClientRect().right + AppearanceFixture.measureLook("address-bar-gap")).toBeLessThanOrEqual(history.left + 1);
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-more"));
    await DomChangeFixture.untilAsync(() => expect(menuRows().length).toBe(folded.length));
    expect(menuRows().map(t => t.textContent?.replace(/\s+/gu, " ").trim())).toEqual(folded.toReversed().map(t => t === "D:" ? "hard_driveD:" : `folder${t}`));
    await userEvent.click(DomFixture.at(menuRows(), 0));
    expect(fixture.componentInstance.navigated).toEqual([fixture.componentInstance.segments()[folded.length - 1]?.path]);
  });

  it("shows every segment again once the bar is wide enough", async () => {
    fixture.componentInstance.width.set("20rem");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(bar(), ".nol-address-bar-more").length).toBe(1));
    fixture.componentInstance.width.set("40rem");
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(segments().length).toBe(5));
    expect(DomFixture.all(bar(), ".nol-address-bar-more").length).toBe(0);
  });

  it("folds all but the current folder in a narrow bar and cuts the current folder's long name with an ellipsis inside the field", async () => {
    fixture.componentInstance.segments.set([new AddressSegment("D:", "D:\\"), new AddressSegment("a-folder-with-a-very-long-name-that-goes-on-and-on-past-the-bar", "D:\\a")]);
    fixture.componentInstance.width.set("12rem");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(segments().length).toBe(1));
    const label = DomFixture.one(DomFixture.at(segments(), 0), ".nol-address-bar-segment-label");

    AppearanceFixture.expectTruncates(label);
    expect(DomFixture.at(segments(), 0).getBoundingClientRect().right).toBeLessThanOrEqual(DomFixture.one(bar(), ".nol-address-bar-history").getBoundingClientRect().left + 1);
  });

  it("keeps the whole row of segments it measures inside its own edges, so a narrow bar widens nothing around it", async () => {
    fixture.componentInstance.segments.set([new AddressSegment("D:", "D:\\"), new AddressSegment("Projects", "D:\\Projects"), new AddressSegment("noldova", "D:\\Projects\\noldova"),
      new AddressSegment("ui-components", "D:\\Projects\\noldova\\ui-components")]);
    fixture.componentInstance.width.set("12rem");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(segments().length).toBe(1));

    expect(bar().scrollWidth).toBeLessThanOrEqual(bar().clientWidth);
  });

  it("lists a chevron's folder children in a menu, an empty row named Loading until they come, the one on the path checked, and turns the chevron down while open", async () => {
    await userEvent.click(DomFixture.at(chevrons(), 2));
    await DomChangeFixture.untilAsync(() => expect(menuRows().map(t => [t.textContent?.trim(), t.getAttribute("aria-label")])).toEqual([["", "Loading"]]));
    const loading = DomFixture.at(menuRows(), 0);
    const { height } = loading.getBoundingClientRect();
    const glyph = getComputedStyle(DomFixture.one(DomFixture.at(chevrons(), 2), ".nol-address-bar-chevron-glyph")).rotate;
    fixture.componentInstance.answer([new AddressSegment("commander", "D:\\Projects\\noldova\\commander"),
      new AddressSegment("ui-components", "D:\\Projects\\noldova\\ui-components")]);
    await DomChangeFixture.untilAsync(() => expect(menuRows().length).toBe(2));

    expect([fixture.componentInstance.asked, loading.matches(":disabled, [aria-disabled=\"true\"]"), DomFixture.all(loading, "nol-late-spinner").length, DomFixture.all(loading, "nol-spinner").length, glyph])
      .toEqual([["D:\\Projects\\noldova"], true, 1, 0, "90deg"]);
    expect(DomFixture.at(menuRows(), 0).getBoundingClientRect().height).toBe(height);
    expect(menuRows().map(t => [t.textContent?.replace(/check/gu, String.empty).trim(), t.getAttribute("aria-checked")])).toEqual([["commander", "false"], ["ui-components", "true"]]);
    await userEvent.click(DomFixture.at(menuRows(), 0));
    expect(fixture.componentInstance.navigated).toEqual(["D:\\Projects\\noldova\\commander"]);
  });

  for (const opener of ["a click", "Enter"])
    it(`moves the focus into a chevron's menu the first time ${opener} opens it, on Loading, then on the row on the path, and closes it on Escape with the focus back on the chevron`, async () => {
      const chevron = DomFixture.at(chevrons(), 2);
      if (opener === "Enter") {
        chevron.focus();
        await userEvent.keyboard("{Enter}");
      }
      else
        await userEvent.click(chevron);
      await settleAsync();
      const first = document.activeElement?.getAttribute("aria-label");
      fixture.componentInstance.answer([new AddressSegment("commander", "D:\\Projects\\noldova\\commander"),
        new AddressSegment("ui-components", "D:\\Projects\\noldova\\ui-components")]);
      await DomChangeFixture.untilAsync(() => expect(menuRows().length).toBe(2));
      await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(DomFixture.at(menuRows(), 1)));
      await userEvent.keyboard("{ArrowUp}");
      const above = document.activeElement;

      expect([first, above]).toEqual(["Loading", DomFixture.at(menuRows(), 0)]);
      await userEvent.keyboard("{Escape}");
      await settleAsync();
      expect([menuRows().length, document.activeElement]).toEqual([0, chevron]);
    });

  it("draws no fill and no outline on the empty row that holds the focus while folders load, also in forced colors, and the fill again on the row that follows", async () => {
    const mark = (row: HTMLElement): readonly string[] => [getComputedStyle(row, "::before").backgroundColor, getComputedStyle(row, "::before").outlineStyle];
    const chevron = DomFixture.at(chevrons(), 2);
    chevron.focus();
    await userEvent.keyboard("{Enter}");
    await settleAsync();
    const loading = DomFixture.at(menuRows(), 0);
    const isFocused = loading.matches(":focus-visible");
    const plain = mark(loading);
    onTestFinished(async () => {
      await ForcedColorsFixture.resetAsync();
    });
    await ForcedColorsFixture.activateAsync();
    const forced = getComputedStyle(loading, "::before").outlineStyle;
    await ForcedColorsFixture.resetAsync();
    fixture.componentInstance.answer([new AddressSegment("commander", "D:\\Projects\\noldova\\commander")]);
    await DomChangeFixture.untilAsync(() => expect(document.activeElement?.textContent).toContain("commander"));

    expect([isFocused, plain, forced, mark(DomFixture.at(menuRows(), 0))[0] === "rgba(0, 0, 0, 0)"])
      .toEqual([true, ["rgba(0, 0, 0, 0)", "none"], "none", false]);
  });

  it("closes a chevron's menu on Escape while it shows Loading, with the focus back on the chevron, and keeps it closed once its rows come", async () => {
    await userEvent.click(DomFixture.at(chevrons(), 2));
    await settleAsync();
    const loading = menuRows().length;
    await userEvent.keyboard("{Escape}");
    fixture.componentInstance.answer([new AddressSegment("commander", "D:\\Projects\\noldova\\commander")]);
    await renderedAsync();

    expect([loading, menuRows().length, document.activeElement]).toEqual([1, 0, DomFixture.at(chevrons(), 2)]);
  });

  it("leaves the focus where the person moved it while a chevron's menu shows Loading", async () => {
    await userEvent.click(DomFixture.at(chevrons(), 2));
    await settleAsync();
    const before = DomFixture.one(document, ".before");
    before.focus();
    fixture.componentInstance.answer([new AddressSegment("commander", "D:\\Projects\\noldova\\commander")]);
    await renderedAsync();

    expect([menuRows().map(t => t.textContent?.replace(/check/gu, String.empty).trim()), document.activeElement]).toEqual([["commander"], before]);
  });

  it("leaves the focus where the person moved it after a chevron's children came but before their rows show", async () => {
    await userEvent.click(DomFixture.at(chevrons(), 2));
    await settleAsync();
    const before = DomFixture.one(document, ".before");
    fixture.componentInstance.answer([new AddressSegment("commander", "D:\\Projects\\noldova\\commander")]);
    await Promise.resolve();
    const loading = menuRows().map(t => t.getAttribute("aria-label"));
    before.focus();
    await renderedAsync();

    expect([loading, menuRows().map(t => t.textContent?.replace(/check/gu, String.empty).trim()), document.activeElement]).toEqual([["Loading"], ["commander"], before]);
  });

  it("says a chevron's folder holds nothing when it has no children", async () => {
    await userEvent.click(DomFixture.at(chevrons(), 0));
    fixture.componentInstance.answer([]);

    await DomChangeFixture.untilAsync(() => expect(menuRows().map(t => [t.textContent?.trim(), t.matches(":disabled, [aria-disabled=\"true\"]")])).toEqual([["No folders", true]]));
  });

  it("says a chevron's folder holds nothing when its children fail to load", async () => {
    await userEvent.click(DomFixture.at(chevrons(), 1));
    fixture.componentInstance.fail(new Error("Access is denied."));

    await DomChangeFixture.untilAsync(() => expect(menuRows().map(t => t.textContent?.trim())).toEqual(["No folders"]));
  });

  it("shows only the children of the chevron opened last when an earlier one's answer comes late", async () => {
    await userEvent.click(DomFixture.at(chevrons(), 0));
    const late = fixture.componentInstance.answer;
    await userEvent.keyboard("{Escape}");
    await userEvent.click(DomFixture.at(chevrons(), 1));
    const current = fixture.componentInstance.answer;
    late([new AddressSegment("Windows", "D:\\Windows")]);
    current([new AddressSegment("noldova", "D:\\Projects\\noldova")]);

    await DomChangeFixture.untilAsync(() => expect(menuRows().map(t => t.textContent?.replace(/check/gu, String.empty).trim())).toEqual(["noldova"]));
  });

  it("checks the child on the path in a chevron's menu, and none once the path no longer reaches past its folder", async () => {
    await userEvent.click(DomFixture.at(chevrons(), 3));
    fixture.componentInstance.answer([new AddressSegment("app", "D:\\Projects\\noldova\\ui-components\\app"), new AddressSegment("src", "D:\\Projects\\noldova\\ui-components\\src")]);
    const checked = (): (string | undefined)[] => menuRows().filter(t => t.getAttribute("aria-checked") === "true").map(t => t.textContent?.replace(/check/gu, String.empty).trim());
    await DomChangeFixture.untilAsync(() => expect(menuRows().length).toBe(2));
    const before = checked();
    fixture.componentInstance.segments.set(fixture.componentInstance.segments().slice(0, 4));
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect([before, checked()]).toEqual([["src"], []]));
  });

  it("keeps one tab stop on the current segment and moves it with Left, Right, Home and End across segments and chevrons", async () => {
    DomFixture.one(DomFixture.host(fixture), ".before").focus();
    await userEvent.tab();
    const first = document.activeElement;
    await userEvent.keyboard("{ArrowLeft}");
    const left = document.activeElement;
    await userEvent.keyboard("{Home}");
    const home = document.activeElement;
    await userEvent.keyboard("{ArrowRight}");

    expect([first, left, home, document.activeElement]).toEqual([DomFixture.at(segments(), 4), DomFixture.at(chevrons(), 3), DomFixture.at(segments(), 0), DomFixture.at(chevrons(), 0)]);
    expect(crumbs().filter(t => t.tabIndex === 0)).toEqual([DomFixture.at(chevrons(), 0)]);
    await userEvent.keyboard("{End}");
    expect(document.activeElement).toBe(DomFixture.at(segments(), 4));
  });

  it("moves the tab stop the other way with Left and Right in a right-to-left bar", async () => {
    fixture.componentInstance.dir.set("rtl");
    await settleAsync();
    DomFixture.one(DomFixture.host(fixture), ".before").focus();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    const right = document.activeElement;
    await userEvent.keyboard("{ArrowLeft}");

    expect([right, document.activeElement]).toEqual([DomFixture.at(chevrons(), 3), DomFixture.at(segments(), 4)]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`sits flat with no border, its border transparent of the plain width and no fill, keeps its segments where a plain bar has them, fills a segment under the pointer and rings one the keyboard focused, and takes the field's box back while editing, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        await settleAsync();
        const plainHeight = field().getBoundingClientRect().height;
        const plainLeft = DomFixture.at(segments(), 1).getBoundingClientRect().left;
        fixture.componentInstance.border.set(AddressBarBorder.None);
        await settleAsync();
        const look = getComputedStyle(field());
        const rest = [look.borderTopColor, look.borderTopStyle, look.borderTopWidth, look.backgroundColor];
        const flatHeight = field().getBoundingClientRect().height;
        const flatLeft = DomFixture.at(segments(), 1).getBoundingClientRect().left;
        await userEvent.hover(DomFixture.at(segments(), 2));
        const hovered = getComputedStyle(DomFixture.at(segments(), 2)).backgroundColor;
        DomFixture.one(DomFixture.host(fixture), ".before").focus();
        await userEvent.tab();
        const ring = getComputedStyle(DomFixture.at(segments(), 4));
        const focused = [ring.outlineStyle, ring.outlineColor];
        await editAsync();
        const editing = getComputedStyle(field());
        const border = AppearanceFixture.measureLook("border-width");

        expect([rest, hovered, focused, [editing.borderTopColor, editing.backgroundColor]]).toEqual([["rgba(0, 0, 0, 0)", "solid", `${border}px`, "rgba(0, 0, 0, 0)"],
          color("--nol-toolbar-hover"), ["solid", textColor("--nol-accent")], [color("--nol-accent"), color("--nol-input")]]);
        AppearanceFixture.expectPixels(flatHeight, plainHeight);
        AppearanceFixture.expectPixels(flatLeft, plainLeft);
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`rounds the list it opens and its "No recent folders" box large with no dropdown radius bound, and with the one it is given, the list's rows a step below, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        await settleAsync();
        await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
        await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
        RadiusLook.expectRadius(DomFixture.one(document, ".nol-address-bar-list"), null, theme, "radius-large");
        RadiusLook.expectRadius(DomFixture.at(options(), 0), "::before", theme, "row-radius");
        await userEvent.keyboard("{Escape}");
        const radiusFixture = await radiusHostAsync();
        await userEvent.click(DomFixture.one(DomFixture.host(radiusFixture), ".nol-address-bar-history"));
        await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));

        for (const look of RadiusLook.all) {
          radiusFixture.componentInstance.dropdownRadius.set(look.radius);
          await whenSettledAsync(radiusFixture);
          RadiusLook.expectRadius(DomFixture.one(document, ".nol-address-bar-list"), null, theme, look.frame);
          RadiusLook.expectRadius(DomFixture.at(options(), 0), "::before", theme, "row-radius");
        }
        await userEvent.keyboard("{Escape}");
        radiusFixture.componentInstance.history.set([]);
        await whenSettledAsync(radiusFixture);
        await userEvent.click(DomFixture.one(DomFixture.host(radiusFixture), ".nol-address-bar-history"));
        await DomChangeFixture.untilAsync(() => expect(document.querySelector(".nol-address-bar-empty")).not.toBeNull());
        for (const look of RadiusLook.all) {
          radiusFixture.componentInstance.dropdownRadius.set(look.radius);
          await whenSettledAsync(radiusFixture);
          RadiusLook.expectRadius(DomFixture.one(document, ".nol-address-bar-empty"), null, theme, look.frame);
        }
        radiusFixture.destroy();
      });

  it("keeps the menu's large radius on a chevron's folder menu while its dropdown radius is small", async () => {
    const radiusFixture = await radiusHostAsync();
    radiusFixture.componentInstance.dropdownRadius.set(DropdownRadius.Small);
    await whenSettledAsync(radiusFixture);
    await userEvent.click(DomFixture.at(DomFixture.all(DomFixture.host(radiusFixture), ".nol-address-bar-crumbs > .nol-address-bar-chevron"), 2));
    radiusFixture.componentInstance.answer([new AddressSegment("commander", "D:\\Projects\\noldova\\commander")]);
    await DomChangeFixture.untilAsync(() => expect(menuRows().length).toBe(1));

    RadiusLook.expectRadius(DomFixture.one(document, "nol-menu"), null, DefaultTheme.theme, "radius-large");
    RadiusLook.expectRadius(DomFixture.at(menuRows(), 0), "::before", DefaultTheme.theme, "row-radius");
    await userEvent.keyboard("{Escape}");
    radiusFixture.destroy();
  });

  it("keeps the default border and fill at rest with no border under forced colors", async () => {
    await ForcedColorsFixture.activateAsync();
    try {
      const rest = (): string[] => {
        const look = getComputedStyle(field());
        return [look.borderTopColor, look.borderTopStyle, look.borderTopWidth, look.backgroundColor];
      };
      const plain = rest();
      fixture.componentInstance.border.set(AddressBarBorder.None);
      await settleAsync();

      expect(rest()).toEqual(plain);
    }
    finally {
      await ForcedColorsFixture.resetAsync();
    }
  });

  it("outlines a segment the keyboard focused in the accent color inside its edge", async () => {
    DomFixture.one(DomFixture.host(fixture), ".before").focus();
    await userEvent.tab();
    const look = getComputedStyle(DomFixture.at(segments(), 4));

    const border = AppearanceFixture.measureLook("border-width");

    expect([look.outlineStyle, look.outlineWidth, look.outlineColor, look.outlineOffset]).toEqual(["solid", `${border}px`, textColor("--nol-accent"), `${-border}px`]);
  });

  it("edits the whole path, selected, in a focused combobox with the accent border, from edit()", async () => {
    await editAsync();

    expect([input().value, input().selectionStart, input().selectionEnd, input().getAttribute("role"), input().getAttribute("aria-label"), input().getAttribute("aria-expanded")])
      .toEqual(["D:\\Projects\\noldova\\ui-components\\src", 0, "D:\\Projects\\noldova\\ui-components\\src".length, "combobox", "Location", "false"]);
    expect(getComputedStyle(field()).borderTopColor).toBe(color("--nol-accent"));
  });

  it("edits on a click in the room after the last segment, and Escape puts the segments back with the focus on the current one", async () => {
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-gap"));
    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(input()));
    await userEvent.keyboard("{Escape}");
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(DomFixture.at(segments(), 4)));
    expect(fixture.componentInstance.navigated).toEqual([]);
  });

  it("keeps editing when the focus moves from the field to the history button", async () => {
    await editAsync();
    DomFixture.one(bar(), ".nol-address-bar-history").focus();
    await settleAsync();

    expect([DomFixture.all(bar(), ".nol-address-bar-input").length, segments().length]).toEqual([1, 0]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const keys of ["Tab", "Shift+Tab"])
      it(`keeps editing while ${keys} moves the focus between the typed path and the buttons inside the field, and ends the edit, cancelled, with no editing border or fill left on a borderless bar once it leaves the bar, in ${mode} mode`, async () => {
        AppearanceFixture.apply(DefaultTheme.theme, mode);
        const host = fixture.componentInstance;
        host.canBrowse.set(true);
        host.border.set(AddressBarBorder.None);
        await settleAsync();
        const look = (): string[] => {
          const style = getComputedStyle(field());
          return [style.borderTopColor, style.backgroundColor];
        };
        const rest = look();
        await editAsync();
        const editing = look();
        const stops: string[] = [];
        const kept: boolean[] = [];
        for (let step = 0; step < 6 && bar().contains(document.activeElement); step++) {
          await userEvent.tab({ shift: keys === "Shift+Tab" });
          await settleAsync();
          if (bar().contains(document.activeElement)) {
            stops.push(document.activeElement?.classList.contains("nol-address-bar-browse") === true ? "browse" : "history");
            kept.push(DomFixture.all(bar(), ".nol-address-bar-input").length === 1);
          }
        }

        expect(editing).not.toEqual(rest);
        expect([stops, kept]).toEqual(keys === "Tab" ? [["history", "browse"], [true, true]] : [[], []]);
        expect([bar().contains(document.activeElement), field().classList.contains("nol-address-bar-editing"), look(), host.ended]).toEqual([false, false, rest, ["cancelled after 0"]]);
      });

  it("ends the edit, cancelled, when a click takes the focus out of the field from a button inside it", async () => {
    const host = fixture.componentInstance;
    host.canBrowse.set(true);
    await settleAsync();
    await editAsync();
    await userEvent.tab();
    await userEvent.tab();
    await settleAsync();
    const onBrowse = [document.activeElement === button("browse"), DomFixture.all(bar(), ".nol-address-bar-input").length];
    await userEvent.click(DomFixture.one(DomFixture.host(fixture), ".before"));
    await settleAsync();

    expect([onBrowse, DomFixture.all(bar(), ".nol-address-bar-input").length, segments().length, host.ended, host.browsed]).toEqual([[true, 1], 0, 5, ["cancelled after 0"], []]);
  });

  it("puts the segments back when the field loses the focus", async () => {
    await editAsync();
    DomFixture.one(DomFixture.host(fixture), ".before").focus();
    await settleAsync();

    expect([DomFixture.all(bar(), ".nol-address-bar-input").length, segments().length]).toEqual([0, 5]);
  });

  it("ends the edit on the first Escape while no list shows for the typed path, naming no list, and closes the list first while one shows", async () => {
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("Z:\\");
    const unlisted = [input().getAttribute("aria-expanded"), input().getAttribute("aria-controls")];
    await userEvent.keyboard("{Escape}");
    await settleAsync();
    const isEnded = DomFixture.all(bar(), ".nol-address-bar-input").length === 0;
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Pro");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await userEvent.keyboard("{Escape}");
    await settleAsync();

    expect([unlisted, isEnded, input().value, input().getAttribute("aria-expanded")]).toEqual([["false", null], true, "D:\\Pro", "false"]);
  });

  it("names no list while it says there are no recent locations, and closes that on the first Escape", async () => {
    fixture.componentInstance.history.set([]);
    await settleAsync();
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(document, ".nol-address-bar-empty").length).toBe(1));
    const named = [input().getAttribute("aria-expanded"), input().getAttribute("aria-controls")];
    await userEvent.keyboard("{Escape}");
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(document, ".nol-address-bar-empty").length).toBe(0));
    expect([named, DomFixture.all(bar(), ".nol-address-bar-input").length]).toEqual([["false", null], 1]);
  });

  it("keeps the choice the person made active when a suggestion comes above it, and makes none active once it is no longer listed", async () => {
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Projects\\noldova\\");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await userEvent.keyboard("{ArrowDown}");
    fixture.componentInstance.suggestions.set(["D:\\Projects\\noldova\\browser"]);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
    const kept = options().findIndex(t => t.id === input().getAttribute("aria-activedescendant"));
    const rest = DomFixture.one(bar(), ".nol-address-bar-rest").lastChild?.textContent;
    fixture.componentInstance.history.set(["D:\\Projects\\noldova\\commander"]);
    await settleAsync();
    const gone = input().getAttribute("aria-activedescendant");
    await userEvent.keyboard("{Enter}");

    expect([kept, rest, gone, fixture.componentInstance.navigated]).toEqual([1, "ui-components\\src", null, ["D:\\Projects\\noldova\\"]]);
  });

  it("makes the next recent location active once Delete removed the active one, and the last one once it removed the last", async () => {
    const host = fixture.componentInstance;
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
    const active: number[] = [];
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    for (let left = 2; left > 0; left--) {
      await userEvent.keyboard("{Delete}");
      host.history.update(t => t.filter(path => !host.removed.includes(path)));
      await settleAsync();
      await DomChangeFixture.untilAsync(() => expect(options().length).toBe(left));
      active.push(options().findIndex(t => t.id === input().getAttribute("aria-activedescendant")));
    }

    expect([host.removed, active]).toEqual([["D:\\Projects\\noldova\\commander", "C:\\Shared\\Reports"], [1, 0]]);
  });

  it.each([
    { name: "one comes", before: [], after: ["D:\\Projects\\new"], count: 3 },
    { name: "one goes", before: ["D:\\Projects\\new"], after: [], count: 2 }
  ])("follows the recent location after the one Delete removed when, among the suggestions above, $name in the same update", async ({ before, after, count }) => {
    const host = fixture.componentInstance;
    host.history.set(["D:\\Projects\\a", "D:\\Projects\\b", "D:\\Projects\\c"]);
    host.suggestions.set(before);
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Projects\\");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(before.length + 3));
    await userEvent.keyboard("{ArrowDown}".repeat(before.length + 1));
    await userEvent.keyboard("{Delete}");
    host.history.set(["D:\\Projects\\b", "D:\\Projects\\c"]);
    host.suggestions.set(after);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(count));
    await userEvent.keyboard("{Enter}");

    expect([host.removed, host.navigated]).toEqual([["D:\\Projects\\a"], ["D:\\Projects\\b"]]);
  });

  it.each(["in the same edit", "in a later edit"])("makes no choice active when a location the person removed once is listed again and then goes by itself, %s", async when => {
    const host = fixture.componentInstance;
    host.history.set(["D:\\Projects\\a", "D:\\Projects\\b"]);
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Projects\\");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await userEvent.keyboard("{ArrowDown}{Delete}");
    host.history.set([]);
    await settleAsync();
    if (when === "in a later edit") {
      await userEvent.keyboard("{Escape}");
      await settleAsync();
      await editAsync();
      await userEvent.clear(input());
      await typeAsync("D:\\Projects\\");
    }
    host.suggestions.set(["D:\\Projects\\a", "D:\\Projects\\c"]);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await userEvent.keyboard("{ArrowDown}");
    const chosen = options().findIndex(t => t.id === input().getAttribute("aria-activedescendant"));
    host.suggestions.set(["D:\\Projects\\b", "D:\\Projects\\c"]);
    await settleAsync();
    const gone = input().getAttribute("aria-activedescendant");
    await userEvent.keyboard("{Enter}");

    expect([chosen, gone, host.navigated]).toEqual([0, null, ["D:\\Projects\\"]]);
  });

  it("keeps the typed path and selects it when edit() comes again, closing its list", async () => {
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Pro");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await editAsync();

    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(0));
    expect([input().value, input().selectionStart, input().selectionEnd]).toEqual(["D:\\Pro", 0, "D:\\Pro".length]);
  });

  it("edits the current path once when edit() comes twice before the field shows", async () => {
    const component = fixture.debugElement.query(By.directive(AddressBarComponent)).injector.get(AddressBarComponent);
    component.edit();
    component.edit();
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(input()));
    expect(input().value).toBe(fixture.componentInstance.path());
  });

  it("reports once that each edit ended, entered on Enter just before going, and cancelled on an Escape that puts the segments back or when the focus leaves", async () => {
    const host = fixture.componentInstance;

    await editAsync();
    await userEvent.keyboard("{Enter}");
    await settleAsync();
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Pro");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await userEvent.keyboard("{Escape}");
    const listClosed = [...host.ended];
    await userEvent.keyboard("{Escape}");
    await settleAsync();
    await editAsync();
    DomFixture.one(DomFixture.host(fixture), ".before").focus();
    await settleAsync();

    expect([listClosed, host.ended, host.navigated]).toEqual([["entered after 0"], ["entered after 0", "cancelled after 1", "cancelled after 1"], ["D:\\Projects\\noldova\\ui-components\\src"]]);
  });

  it("leaves the focus where the app moved it when Enter or Escape ends the edit, once it keeps no focus, and takes it back to the current segment while it keeps it", async () => {
    const host = fixture.componentInstance;
    host.focusesBefore = true;
    const before = DomFixture.one(DomFixture.host(fixture), ".before");
    const endAsync = async (keeps: boolean, key: string): Promise<string> => {
      host.keepsFocus.set(keeps);
      await settleAsync();
      await editAsync();
      await userEvent.keyboard(key);
      await renderedAsync();
      if (document.activeElement === before)
        return "before";
      return document.activeElement === DomFixture.at(segments(), 4) ? "current segment" : "elsewhere";
    };

    const focused = [await endAsync(true, "{Enter}"), await endAsync(false, "{Enter}"), await endAsync(false, "{Escape}")];

    expect([focused, host.ended]).toEqual([["current segment", "before", "before"], ["entered after 0", "entered after 1", "cancelled after 2"]]);
  });

  it("reports each change of the typed text, and lists the typed folder's matching children, then the matching recent locations under Recent, each match emphasized", async () => {
    await editAsync();
    await userEvent.clear(input());
    fixture.componentInstance.suggestions.set(["D:\\Projects\\noldova", "D:\\Projects\\notes"]);
    await typeAsync("D:\\Projects\\n");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(4));

    expect(fixture.componentInstance.queries.at(-1)).toBe("D:\\Projects\\n");
    expect(options().map(t => [DomFixture.one(t, ".nol-completion-icon").textContent, DomFixture.one(t, ".nol-completion-match").textContent, t.closest("[role=\"group\"]")?.getAttribute("aria-labelledby") ? "Recent" : null]))
      .toEqual([["folder", "noldova", null], ["folder", "notes", null], ["history", "noldova\\ui-components\\src", "Recent"], ["history", "noldova\\commander", "Recent"]]);
    expect([input().getAttribute("aria-expanded"), input().getAttribute("aria-controls")]).toEqual(["true", DomFixture.one(document, ".nol-address-bar-list").id]);
  });

  it("makes the next choice active on Down, shows the rest of its label muted after the typed text, completes it on Tab and goes to it on Enter", async () => {
    await editAsync();
    await userEvent.clear(input());
    fixture.componentInstance.history.set([]);
    fixture.componentInstance.suggestions.set(["D:\\Projects\\noldova\\ui-components", "D:\\Projects\\noldova\\ui-kit"]);
    await typeAsync("D:\\Projects\\noldova\\ui");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await userEvent.keyboard("{ArrowDown}");
    await settleAsync();
    const rest = DomFixture.one(bar(), ".nol-address-bar-rest");
    const typed = DomFixture.one(rest, ".nol-address-bar-typed");
    const restText = rest.lastChild?.textContent;
    const restStart = document.createRange();
    restStart.selectNodeContents(DomFixture.present(rest.lastChild));

    expect([input().getAttribute("aria-activedescendant"), DomFixture.at(options(), 0).id, restText, getComputedStyle(rest).color, getComputedStyle(typed).visibility])
      .toEqual([DomFixture.at(options(), 0).id, DomFixture.at(options(), 0).id, "-components", textColor("--nol-text-muted"), "hidden"]);
    AppearanceFixture.expectPixels(restStart.getBoundingClientRect().left - input().getBoundingClientRect().left,
      AppearanceFixture.measureLook("field-padding") - AppearanceFixture.measureLook("tab-inset") + typed.getBoundingClientRect().width);
    await userEvent.keyboard("{Tab}");
    await settleAsync();
    expect([input().value, document.activeElement, fixture.componentInstance.queries.at(-1)]).toEqual(["D:\\Projects\\noldova\\ui-components", input(), "D:\\Projects\\noldova\\ui-components"]);
    await userEvent.keyboard("{Enter}");
    await settleAsync();
    expect([fixture.componentInstance.navigated, DomFixture.all(bar(), ".nol-address-bar-input").length]).toEqual([["D:\\Projects\\noldova\\ui-components"], 0]);
  });

  it("leaves every key to an input method that is composing a word, with the list open and closed", async () => {
    const host = fixture.componentInstance;
    const text = "D:\\Projects\\no";
    const compose = (init: KeyboardEventInit): boolean[] => ["ArrowDown", "ArrowUp", "Tab", "Delete", "Escape", "Enter"]
      .map(key => input().dispatchEvent(new KeyboardEvent("keydown", { ...init, key, bubbles: true, cancelable: true })));
    const read = (): unknown[] => [input().value, input().getAttribute("aria-expanded"), options().findIndex(t => t.id === input().getAttribute("aria-activedescendant"))];
    await editAsync();
    await userEvent.clear(input());
    await typeAsync(text);
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await userEvent.keyboard("{ArrowDown}");
    await settleAsync();
    const open = read();
    const left = [...compose({ isComposing: true }), ...compose({ keyCode: 229 })];
    await settleAsync();
    const composed = read();
    await userEvent.keyboard("{Escape}");
    await settleAsync();
    const closed = read();
    left.push(...compose({ isComposing: true }), ...compose({ keyCode: 229 }));
    await settleAsync();

    expect(open).toEqual([text, "true", 0]);
    expect(composed).toEqual(open);
    expect(closed).toEqual([text, "false", -1]);
    expect(read()).toEqual(closed);
    expect([left.every(t => t), host.navigated, host.removed, host.ended]).toEqual([true, [], [], []]);
  });

  it("hides a cut active choice's tooltip on the first Escape and keeps the list open, and closes the list on the next", async () => {
    const path = "D:\\Projects\\noldova\\ui-components\\src\\noldova.ui.components.angular\\src\\app\\components\\completion-list";
    fixture.componentInstance.width.set("20rem");
    await editAsync();
    await userEvent.clear(input());
    fixture.componentInstance.history.set([]);
    fixture.componentInstance.suggestions.set([path]);
    await typeAsync("D:\\Projects\\noldova\\ui");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(1));
    await userEvent.keyboard("{ArrowDown}");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBe(path));
    await userEvent.keyboard("{Escape}");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(ShownTooltipFixture.text()).toBeUndefined());
    const kept = [options().length, input().getAttribute("aria-expanded")];
    await userEvent.keyboard("{Escape}");
    await settleAsync();

    expect([kept, options().length, input().getAttribute("aria-expanded"), fixture.componentInstance.ended]).toEqual([[1, "true"], 0, "false", []]);
  });

  it("opens the list on Down while editing with it closed, and makes no choice active on Down while it lists none", async () => {
    fixture.componentInstance.suggestions.set(["D:\\Projects\\noldova\\ui-components\\src\\app"]);
    await editAsync();
    const closed = input().getAttribute("aria-expanded");
    await userEvent.keyboard("{ArrowDown}");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    const opened = [input().getAttribute("aria-expanded"), input().getAttribute("aria-activedescendant")];
    fixture.componentInstance.suggestions.set([]);
    await userEvent.clear(input());
    await typeAsync("Z:\\");
    await userEvent.keyboard("{ArrowDown}");
    await settleAsync();

    expect([closed, opened, options().length, input().getAttribute("aria-activedescendant"), input().value]).toEqual(["false", ["true", null], 0, null, "Z:\\"]);
  });

  it("makes the last choice active on Up, then the one before it, and goes to the active choice on Enter", async () => {
    await editAsync();
    await userEvent.clear(input());
    fixture.componentInstance.history.set([]);
    fixture.componentInstance.suggestions.set(["D:\\Projects\\noldova\\ui-components", "D:\\Projects\\noldova\\ui-kit"]);
    await typeAsync("D:\\Projects\\noldova\\ui");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(2));
    await userEvent.keyboard("{ArrowUp}");
    await settleAsync();
    const last = input().getAttribute("aria-activedescendant");
    await userEvent.keyboard("{ArrowUp}");
    await settleAsync();
    const first = input().getAttribute("aria-activedescendant");
    const ids = options().map(t => t.id);
    await userEvent.keyboard("{Enter}");

    expect([last, first, fixture.componentInstance.navigated]).toEqual([ids[1], ids[0], ["D:\\Projects\\noldova\\ui-components"]]);
  });

  it("emphasizes no part of a suggestion outside the typed folder", async () => {
    await editAsync();
    await userEvent.clear(input());
    fixture.componentInstance.history.set([]);
    fixture.componentInstance.suggestions.set(["C:\\Shared\\Reports"]);
    await typeAsync("D:\\Projects\\n");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(1));

    expect(DomFixture.all(DomFixture.at(options(), 0), ".nol-completion-match").length).toBe(0);
  });

  it("goes nowhere on Enter while the field holds only spaces", async () => {
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("   ");
    await userEvent.keyboard("{Enter}");
    await settleAsync();

    expect([fixture.componentInstance.navigated, DomFixture.all(bar(), ".nol-address-bar-input").length]).toEqual([[], 1]);
  });

  it("goes to the typed text on Enter while no choice is active", async () => {
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("C:\\Temp");
    await userEvent.keyboard("{Enter}");

    expect(fixture.componentInstance.navigated).toEqual(["C:\\Temp"]);
  });

  it("removes the active recent location on Delete, and leaves a child of the typed folder alone", async () => {
    await editAsync();
    await userEvent.clear(input());
    fixture.componentInstance.suggestions.set(["D:\\Projects\\noldova"]);
    await typeAsync("D:\\Projects\\no");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
    await userEvent.keyboard("{ArrowDown}{Delete}{ArrowDown}{Delete}");

    expect([fixture.componentInstance.removed, input().value]).toEqual([["D:\\Projects\\noldova\\ui-components\\src"], "D:\\Projects\\no"]);
  });

  it("lists every recent location, newest first and each removable, from the history button, with the button pointing up while it's open", async () => {
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
    const button = DomFixture.one(bar(), ".nol-address-bar-history");

    expect(options().map(t => [DomFixture.one(t, ".nol-completion-label").textContent, DomFixture.one(t, ".nol-completion-icon").textContent, DomFixture.all(t, ".nol-completion-remove").length]))
      .toEqual(fixture.componentInstance.history().map(t => [t, "history", 1]));
    expect([button.getAttribute("aria-expanded"), button.getAttribute("aria-label"), button.textContent?.trim(), document.activeElement, input().selectionEnd])
      .toEqual(["true", "Recent folders", "keyboard_arrow_up", input(), input().value.length]);
    expect(options().map(t => DomFixture.one(t, ".nol-completion-remove").getAttribute("aria-label"))).toEqual(fixture.componentInstance.history().map(t => `Remove ${t} from history`));
    await userEvent.keyboard("{ArrowDown}");
    await settleAsync();
    expect([RowFillFixture.colorOf(DomFixture.at(options(), 0)), getComputedStyle(DomFixture.one(DomFixture.at(options(), 0), ".nol-completion-label")).color])
      .toEqual([color("--nol-list-active"), textColor("--nol-list-active-text")]);
    await userEvent.click(DomFixture.at(options(), 1));
    expect(fixture.componentInstance.navigated).toEqual(["D:\\Projects\\noldova\\commander"]);
  });

  it("closes the list from the history button while it's open, keeping the focus in the field", async () => {
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect([options().length, input().getAttribute("aria-expanded"), document.activeElement]).toEqual([0, "false", input()]));
  });

  it("lists every recent location from the history button while editing, keeping the typed text", async () => {
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Pro");
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect([options().length, input().value, document.activeElement]).toEqual([3, "D:\\Pro", input()]));
  });

  it("closes the list on a click outside the bar, but not on one in its field, and keeps editing", async () => {
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
    input().dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
    await settleAsync();
    const inside = options().length;
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect([inside, options().length, DomFixture.all(bar(), ".nol-address-bar-input").length]).toEqual([3, 0, 1]));
  });

  it("closes the list when a scroll around the bar moves the field", async () => {
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
    bar().style.marginTop = "6rem";
    DomFixture.host(fixture).dispatchEvent(new Event("scroll"));
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(0));
  });

  it("reports a recent location whose Remove button was clicked", async () => {
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await DomChangeFixture.untilAsync(() => expect(options().length).toBe(3));
    await userEvent.hover(DomFixture.at(options(), 2));
    await userEvent.click(DomFixture.one(DomFixture.at(options(), 2), ".nol-completion-remove"));

    expect([fixture.componentInstance.removed, fixture.componentInstance.navigated]).toEqual([["C:\\Shared\\Reports"], []]);
  });

  it("says there are no recent locations when the history is empty, in a row of the list's look under the field", async () => {
    fixture.componentInstance.history.set([]);
    await settleAsync();
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-history"));
    await DomChangeFixture.untilAsync(() => expect(document.querySelector(".nol-address-bar-empty")).not.toBeNull());
    const empty = DomFixture.one(document, ".nol-address-bar-empty");
    const row = DomFixture.one(empty, ".nol-address-bar-empty-row").getBoundingClientRect();
    const box = empty.getBoundingClientRect();

    expect([empty.textContent, empty.getAttribute("role"), getComputedStyle(empty).backgroundColor]).toEqual(["No recent folders", "status", color("--nol-menu")]);
    AppearanceFixture.expectPixels(box.width, field().getBoundingClientRect().width);
    AppearanceFixture.expectPixels(box.left, field().getBoundingClientRect().left);
    AppearanceFixture.expectPixels(box.top - field().getBoundingClientRect().bottom, AppearanceFixture.measureLook("tab-inset"));
    AppearanceFixture.expectPixels(row.height, AppearanceFixture.measureLook("menu-item-height") + AppearanceFixture.measureLook("row-gap"));
    const words = document.createRange();
    words.selectNodeContents(DomFixture.one(empty, ".nol-address-bar-empty-row"));
    AppearanceFixture.expectPixels(words.getBoundingClientRect().left - box.left, AppearanceFixture.measureLook("border-width") + AppearanceFixture.measureLook("menu-item-inset")
      + 2 * AppearanceFixture.measureLook("menu-item-padding") + AppearanceFixture.measureLook("icon"));
    expect(getComputedStyle(empty).color).toBe(textColor("--nol-text-muted"));
  });

  it("keeps the attempted path in the field with the error border and the app's message below when the app reports an error", async () => {
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Projects\\noldova\\ui-componets");
    await userEvent.keyboard("{Enter}");
    fixture.componentInstance.error.set("Can't find D:\\Projects\\noldova\\ui-componets. Check the path and try again.");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(input()));
    const message = DomFixture.one(bar(), "nol-field-message");

    expect([input().value, input().getAttribute("aria-invalid"), input().getAttribute("aria-describedby"), message.textContent?.trim()])
      .toEqual(["D:\\Projects\\noldova\\ui-componets", "true", message.id, "Can't find D:\\Projects\\noldova\\ui-componets. Check the path and try again."]);
    expect(getComputedStyle(field()).borderTopColor).toBe(color("--nol-error"));
    expect(message.getBoundingClientRect().top).toBeGreaterThanOrEqual(field().getBoundingClientRect().bottom);
  });

  it("edits the current path when the app reports an error before any typed attempt", async () => {
    fixture.componentInstance.error.set("The drive isn't ready.");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(input()));

    expect([input().value, input().getAttribute("aria-invalid")]).toEqual(["D:\\Projects\\noldova\\ui-components\\src", "true"]);
  });

  function button(name: string): HTMLElement {
    return DomFixture.one(bar(), `.nol-address-bar-${name}`);
  }

  it("shows Browse only when the app can browse, after the history button in the keyboard order, and reports its click", async () => {
    const none = DomFixture.all(bar(), ".nol-address-bar-browse").length;
    fixture.componentInstance.canBrowse.set(true);
    await settleAsync();
    button("history").focus();
    await userEvent.tab();
    const next = document.activeElement;
    await userEvent.click(button("browse"));

    expect([none, next, button("browse").getAttribute("aria-label"), fixture.componentInstance.browsed]).toEqual([0, button("browse"), "Browse for a folder", [true]]);
  });

  it("ends an edit as cancelled and closes its list when Browse is clicked, as a move to the lead slot does, and reports the click", async () => {
    const host = fixture.componentInstance;
    host.canBrowse.set(true);
    await settleAsync();
    await editAsync();
    await userEvent.clear(input());
    await typeAsync("D:\\Projects\\n");
    await DomChangeFixture.untilAsync(() => expect(options().length).toBeGreaterThan(0));

    await userEvent.click(button("browse"));
    await settleAsync();

    expect([DomFixture.all(bar(), ".nol-address-bar-input").length, segments().length, options().length, host.ended, host.browsed])
      .toEqual([0, 5, 0, ["cancelled after 0"], [true]]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      for (const look of [AddressBarBorder.Default, AddressBarBorder.None])
        it(`puts Browse inside the field at its end, right after the history button and as large, with its hover fill, and ends the segments and the typed text before both, with the ${look} border in the ${theme.id} theme in ${mode} mode`, async () => {
          AppearanceFixture.apply(theme, mode);
          fixture.componentInstance.border.set(look);
          fixture.componentInstance.canBrowse.set(true);
          await settleAsync();
          const box = field().getBoundingClientRect();
          const history = button("history").getBoundingClientRect();
          const browse = button("browse").getBoundingClientRect();
          await userEvent.hover(button("history"));
          const historyHover = getComputedStyle(button("history")).backgroundColor;
          await userEvent.hover(button("browse"));
          const browseHover = getComputedStyle(button("browse")).backgroundColor;
          const lastSegment = DomFixture.at(segments(), segments().length - 1).getBoundingClientRect().right;
          await editAsync();
          const typed = input().getBoundingClientRect().right;

          AppearanceFixture.expectPixels(box.right, bar().getBoundingClientRect().right);
          AppearanceFixture.expectPixels(box.right - browse.right, AppearanceFixture.measureLook("border-width") + AppearanceFixture.measureLook("tab-inset"));
          AppearanceFixture.expectPixels(browse.left, history.right);
          AppearanceFixture.expectPixels(browse.top, history.top);
          AppearanceFixture.expectPixels(browse.width, history.width);
          AppearanceFixture.expectPixels(browse.height, history.height);
          expect([browseHover, browseHover === getComputedStyle(field()).backgroundColor]).toEqual([historyHover, false]);
          expect([lastSegment, typed].every(t => t <= history.left + 1)).toBe(true);
        });

  it("folds the segments to leave the room after the last one before both the history and Browse buttons", async () => {
    fixture.componentInstance.canBrowse.set(true);
    fixture.componentInstance.width.set("40rem");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(segments().length).toBe(5));
    const gap = AppearanceFixture.measureLook("address-bar-gap");
    const left = bar().getBoundingClientRect().left;
    const needed = DomFixture.at(segments(), 4).getBoundingClientRect().right - left + gap + bar().getBoundingClientRect().right - button("history").getBoundingClientRect().left;
    fixture.componentInstance.width.set(`${(needed - button("browse").getBoundingClientRect().width / 2).toString()}px`);
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(bar(), ".nol-address-bar-more").length).toBe(1));
    expect(DomFixture.at(segments(), segments().length - 1).getBoundingClientRect().right + gap).toBeLessThanOrEqual(button("history").getBoundingClientRect().left + 1);
  });

  it("shows no history button or Browse and keeps the default cursor while it can't edit, and opens no field from edit(), a click or an error", async () => {
    const host = fixture.componentInstance;
    host.canBrowse.set(true);
    host.canEdit.set(false);
    await settleAsync();
    const gap = DomFixture.one(bar(), ".nol-address-bar-gap");
    const cursor = getComputedStyle(gap).cursor;
    fixture.debugElement.query(By.directive(AddressBarComponent)).injector.get(AddressBarComponent).edit();
    await settleAsync();
    await userEvent.click(gap);
    host.error.set("The drive isn't ready.");
    await renderedAsync();

    const buttons = DomFixture.all(bar(), ".nol-address-bar-history, .nol-address-bar-browse").length;
    expect([buttons, cursor, DomFixture.all(bar(), ".nol-address-bar-input").length, segments().length, chevrons().length, host.ended])
      .toEqual([0, "default", 0, 5, 4, []]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws the folders muted and the current segment in the strong text color while it can't edit, where an editable bar draws every segment in the `
        + `input's text color, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        const host = fixture.componentInstance;
        await settleAsync();
        const editable = segments().map(t => getComputedStyle(t).color);
        host.canEdit.set(false);
        await settleAsync();
        const colors = segments().map(t => getComputedStyle(t).color);
        const muted = textColor("--nol-text-muted");
        const strong = textColor("--nol-text-strong");

        expect([editable, colors, muted !== strong]).toEqual([Array(5).fill(textColor("--nol-input-text")), [muted, muted, muted, muted, strong], true]);
      });

  it("reports a clicked segment, a chevron's menu row and a More menu row as navigated while it can't edit", async () => {
    const host = fixture.componentInstance;
    host.canEdit.set(false);
    await settleAsync();
    await userEvent.click(DomFixture.at(segments(), 2));
    await userEvent.click(DomFixture.at(chevrons(), 2));
    host.answer([new AddressSegment("commander", "D:\\Projects\\noldova\\commander")]);
    await DomChangeFixture.untilAsync(() => expect(menuRows().map(t => t.textContent?.replace(/check/gu, String.empty).trim())).toEqual(["commander"]));
    await userEvent.click(DomFixture.at(menuRows(), 0));
    await settleAsync();
    host.width.set("16rem");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(bar(), ".nol-address-bar-more").length).toBe(1));
    await userEvent.click(DomFixture.one(bar(), ".nol-address-bar-more"));
    await DomChangeFixture.untilAsync(() => expect(menuRows().length).toBeGreaterThan(0));
    await userEvent.click(DomFixture.at(menuRows(), menuRows().length - 1));

    expect(host.navigated).toEqual(["D:\\Projects\\noldova", "D:\\Projects\\noldova\\commander", "D:\\"]);
  });

  it("folds the segments against the field's end while it can't edit, where an editable bar keeps room for the history button", async () => {
    const host = fixture.componentInstance;
    host.canEdit.set(false);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(segments().length).toBe(5));
    const inset = AppearanceFixture.measureLook("border-width") + AppearanceFixture.measureLook("tab-inset");
    const needed = DomFixture.at(segments(), 4).getBoundingClientRect().right - bar().getBoundingClientRect().left + inset;
    host.width.set(`${(needed + 2).toString()}px`);
    await renderedAsync();
    await DomChangeFixture.untilAsync(() => expect(segments().length).toBe(5));
    const readOnlyMore = DomFixture.all(bar(), ".nol-address-bar-more").length;
    host.canEdit.set(true);
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(bar(), ".nol-address-bar-more").length).toBe(1));
    host.canEdit.set(false);
    host.width.set(`${(needed - 8).toString()}px`);
    await settleAsync();

    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(bar(), ".nol-address-bar-more").length).toBe(1));
    expect(readOnlyMore).toBe(0);
    const end = field().getBoundingClientRect().right - inset;
    expect(DomFixture.at(segments(), segments().length - 1).getBoundingClientRect().right).toBeLessThanOrEqual(end + 1);
  });

  it("ends an edit, cancelled, with the focus on the current segment when it stops being editable while editing", async () => {
    const host = fixture.componentInstance;
    await editAsync();
    host.canEdit.set(false);
    await renderedAsync();
    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(DomFixture.at(segments(), 4)));
    await userEvent.keyboard("{ArrowLeft}");

    expect([DomFixture.all(bar(), ".nol-address-bar-input").length, segments().length, document.activeElement === DomFixture.at(chevrons(), 3), host.ended])
      .toEqual([0, 5, true, ["cancelled after 0"]]);
  });

  it("leaves the focus where the app moved it, or on the page with keepsFocus false, when it stops being editable while editing", async () => {
    const host = fixture.componentInstance;
    const before = DomFixture.one(DomFixture.host(fixture), ".before");
    const endAsync = async (keeps: boolean, moves: boolean): Promise<string> => {
      host.canEdit.set(true);
      host.keepsFocus.set(keeps);
      host.focusesBefore = moves;
      await settleAsync();
      await editAsync();
      host.canEdit.set(false);
      await renderedAsync();
      await renderedAsync();
      if (document.activeElement === before)
        return "before";
      return document.activeElement === document.body ? "body" : "elsewhere";
    };

    const focused = [await endAsync(true, true), await endAsync(false, false)];

    expect([focused, host.ended]).toEqual([["before", "body"], ["cancelled after 0", "cancelled after 0"]]);
  });
});
