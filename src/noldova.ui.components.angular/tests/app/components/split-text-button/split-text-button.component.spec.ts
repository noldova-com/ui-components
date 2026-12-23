/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";

import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { SplitTextButtonComponent } from "../../../../src/app/components/split-text-button/split-text-button.component";
import { TooltipDirective } from "../../../../src/app/components/tooltip/tooltip.directive";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [IconButtonComponent, MenuComponent, MenuItemComponent, SplitTextButtonComponent],
  template: `
    <div style="position: fixed; top: 100px; left: 200px; display: flex; align-items: center; gap: 24px;" [attr.dir]="direction()">
      <nol-split-text-button [label]="label()" [tooltip]="tooltip()" menuLabel="Choose how to send" [menu]="ways" [disabled]="disabled()" [busy]="busy()" (triggered)="sent = sent + 1" />
      <button type="button" class="send" nol-icon-button icon="arrow_upward" label="Send" [filled]="true" [attr.aria-disabled]="disabled() ? 'true' : null"></button>
    </div>
    <ng-template #ways>
      <nol-menu class="ways"><button nol-menu-item label="Queue" (triggered)="chosen = chosen + 1"></button></nol-menu>
    </ng-template>
  `
})
class SplitTextButtonHostComponent {
  public readonly label = signal("Steer");
  public readonly tooltip = signal<string | null>(null);
  public readonly disabled = signal(false);
  public readonly busy = signal(false);
  public readonly direction = signal<string | null>(null);
  public sent: number = 0;
  public chosen: number = 0;
}

describe("SplitTextButtonComponent", () => {
  const none = "rgba(0, 0, 0, 0)";
  let fixture: ComponentFixture<SplitTextButtonHostComponent>;

  const shape = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-split-text-button");
  const main = (): HTMLElement => DomFixture.one(shape(), ".nol-split-text-button-main");
  const arrow = (): HTMLElement => DomFixture.one(shape(), ".nol-split-text-button-arrow");
  const send = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), ".send");
  const menu = (): HTMLElement | null => document.querySelector<HTMLElement>(".cdk-overlay-container nol-menu.ways");
  const pixels = (value: string): number => Number.parseFloat(value);
  const fillOf = (element: Element): string => getComputedStyle(element).backgroundColor;

  async function renderAsync(mode: ThemeMode = ThemeMode.Light, panelSize?: number): Promise<void> {
    AppearanceFixture.apply(DefaultTheme.theme, mode, panelSize);
    fixture = TestBed.createComponent(SplitTextButtonHostComponent);
    await settleAsync();
  }

  async function settleAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  afterEach(async () => {
    fixture.destroy();
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  for (const label of ["Steer", "Queue", "Stop and send"])
    it(`shows "${label}" whole, 0.75rem after the shape's start and 0.5rem before the divider, as the main action's name`, async () => {
      await renderAsync();
      fixture.componentInstance.label.set(label);
      await settleAsync();
      const text = DomFixture.one(main(), ".nol-split-text-button-label").getBoundingClientRect();
      const divider = getComputedStyle(arrow(), "::after");

      expect([main().tagName, main().textContent?.trim(), main().hasAttribute("aria-label")]).toEqual(["BUTTON", label, false]);
      expect([arrow().tagName, arrow().getAttribute("aria-label"), arrow().getAttribute("aria-haspopup"), arrow().getAttribute("aria-expanded")])
        .toEqual(["BUTTON", "Choose how to send", "menu", "false"]);
      AppearanceFixture.expectPixels(text.left - shape().getBoundingClientRect().left, AppearanceFixture.toPixels(0.75));
      AppearanceFixture.expectPixels(arrow().getBoundingClientRect().left - text.right, AppearanceFixture.toPixels(0.5));
      expect([divider.left, divider.opacity, divider.backgroundColor]).toEqual(["0px", "0.32", getComputedStyle(send()).color]);
      AppearanceFixture.expectPixels(pixels(divider.height), AppearanceFixture.toPixels(1));
      AppearanceFixture.expectPixels(pixels(divider.width), AppearanceFixture.measureLook("border-width"));
    });

  for (const panelSize of [13, 18])
    it(`is as high as a filled button with its round ends, the halves joined with no gap and the arrow in its 1.875rem half, at a panel size of ${panelSize}px`, async () => {
      await renderAsync(ThemeMode.Light, panelSize);
      const whole = shape().getBoundingClientRect();
      const first = main().getBoundingClientRect();
      const second = arrow().getBoundingClientRect();
      const glyph = DomFixture.one(arrow(), ".nol-split-text-button-glyph").getBoundingClientRect();
      const corners = (element: Element): readonly number[] => {
        const style = getComputedStyle(element);
        return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].map(pixels);
      };
      const end = whole.height / 2;

      AppearanceFixture.expectPixels(whole.height, pixels(getComputedStyle(send(), "::before").height));
      AppearanceFixture.expectPixels(whole.height, AppearanceFixture.measureLook("button-height"));
      expect([first.left, first.height, second.left, second.right, second.height]).toEqual([whole.left, whole.height, first.right, whole.right, whole.height]);
      AppearanceFixture.expectPixels(second.width, AppearanceFixture.toPixels(1.875, panelSize));
      AppearanceFixture.expectPixels(glyph.left + glyph.width / 2, second.left + (second.width - AppearanceFixture.toPixels(0.25, panelSize)) / 2);
      const ends = [end, end, end, end, end, 0, 0, end, 0, end, end, 0];
      for (const [index, corner] of [shape(), main(), arrow()].flatMap(corners).entries())
        AppearanceFixture.expectPixels(corner, DomFixture.at(ends, index));
    });

  for (const mode of AppearanceFixture.modes)
    it(`has one fill in a filled button's colors, and hovering fills only the half under the pointer, in ${mode} mode`, async () => {
      await renderAsync(mode);
      const hover = AppearanceFixture.readColor(DefaultTheme.theme, mode, "button-hover");

      expect([fillOf(shape()), getComputedStyle(main()).color, getComputedStyle(arrow()).color])
        .toEqual([getComputedStyle(send(), "::before").backgroundColor, getComputedStyle(send()).color, getComputedStyle(send()).color]);

      await userEvent.hover(main());
      const overMain = [main(), arrow()].map(fillOf);
      await userEvent.hover(arrow());
      const overArrow = [main(), arrow()].map(fillOf);

      expect([overMain, overArrow]).toEqual([[hover, none], [none, hover]]);
    });

  for (const mode of AppearanceFixture.modes)
    it(`makes both halves unavailable in a disabled filled button's colors, so neither a click nor a key does anything, in ${mode} mode`, async () => {
      await renderAsync(mode);
      fixture.componentInstance.disabled.set(true);
      await settleAsync();

      for (const half of [main(), arrow()]) {
        await userEvent.click(half, { force: true });
        half.focus();
        await userEvent.keyboard("{Enter} {ArrowDown}");
        expect([document.activeElement, half.getAttribute("aria-disabled"), fillOf(half)]).toEqual([half, "true", none]);
      }

      expect([fixture.componentInstance.sent, menu()]).toEqual([0, null]);
      expect([fillOf(shape()), getComputedStyle(main()).color, getComputedStyle(arrow()).color])
        .toEqual([getComputedStyle(send(), "::before").backgroundColor, getComputedStyle(send()).color, getComputedStyle(send()).color]);
    });

  it("closes its open menu when it becomes unavailable", async () => {
    await renderAsync();
    arrow().click();
    await settleAsync();
    const open = menu();

    fixture.componentInstance.disabled.set(true);
    await settleAsync();

    expect([Object.isNull(open), menu()]).toEqual([false, null]);
  });

  it("gives each pixel beside the divider to its own half, the action firing once or the menu opening", async () => {
    await renderAsync();
    const edge = arrow().getBoundingClientRect();
    const at = (x: number): HTMLElement | null => document.elementFromPoint(x, edge.top + edge.height / 2)?.closest("button") ?? null;

    expect([at(edge.left - 1), at(edge.left + 1)]).toEqual([main(), arrow()]);

    at(edge.left - 1)?.click();
    await settleAsync();
    const afterMain = [fixture.componentInstance.sent, menu()];
    at(edge.left + 1)?.click();
    await settleAsync();

    expect([afterMain, fixture.componentInstance.sent, Object.isNull(menu())]).toEqual([[1, null], 1, false]);
  });

  it("is two tab stops, Enter and Space acting on the focused half alone, and Escape giving the focus back to the arrow", async () => {
    await renderAsync();
    main().focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    const afterMain = [fixture.componentInstance.sent, menu()];

    await userEvent.tab();
    const second = document.activeElement;
    const opened: boolean[] = [];
    for (const key of ["{Enter}", " "]) {
      await userEvent.keyboard(key);
      await settleAsync();
      opened.push(!Object.isNull(menu()) && arrow().getAttribute("aria-expanded") === "true");
      await userEvent.keyboard("{Escape}");
      await settleAsync();
      expect([menu(), document.activeElement, arrow().getAttribute("aria-expanded")]).toEqual([null, arrow(), "false"]);
    }

    expect([afterMain, second, opened]).toEqual([[2, null], arrow(), [true, true]]);
    expect([fixture.componentInstance.sent, fixture.componentInstance.chosen]).toEqual([2, 0]);
  });

  it("rings only the focused half, two border widths thick and two away, above the other half, and moves nothing", async () => {
    await renderAsync();
    const before = [main(), arrow()].map(t => t.getBoundingClientRect().toJSON());
    const width = AppearanceFixture.measureLook("border-width");

    await userEvent.tab();
    for (const half of [main(), arrow()]) {
      const other = half === main() ? arrow() : main();
      const style = getComputedStyle(half);

      expect([document.activeElement, style.outlineStyle, style.outlineColor, style.zIndex, getComputedStyle(other).outlineStyle])
        .toEqual([half, "solid", AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "accent"), "1", "none"]);
      AppearanceFixture.expectPixels(pixels(style.outlineWidth), width * 2);
      AppearanceFixture.expectPixels(pixels(style.outlineOffset), width * 2);
      await userEvent.tab();
    }

    expect([main(), arrow()].map(t => t.getBoundingClientRect().toJSON())).toEqual(before);
  });

  it("mirrors right to left", async () => {
    await renderAsync();
    fixture.componentInstance.direction.set("rtl");
    await settleAsync();
    const whole = shape().getBoundingClientRect();
    const second = arrow().getBoundingClientRect();
    const glyph = DomFixture.one(arrow(), ".nol-split-text-button-glyph").getBoundingClientRect();

    expect([second.left, main().getBoundingClientRect().right, getComputedStyle(arrow(), "::after").right]).toEqual([whole.left, whole.right, "0px"]);
    expect([getComputedStyle(arrow()).borderTopRightRadius, getComputedStyle(main()).borderTopLeftRadius]).toEqual(["0px", "0px"]);
    AppearanceFixture.expectPixels(second.right - (glyph.left + glyph.width / 2), (second.width - AppearanceFixture.toPixels(0.25)) / 2);
  });

  it("keeps its size and its name while busy, with the spinner centered in place of its label, and ignores both halves", async () => {
    await renderAsync();
    const before = shape().getBoundingClientRect().toJSON();
    fixture.componentInstance.busy.set(true);
    await settleAsync();
    const spinner = DomFixture.one(main(), "nol-spinner").getBoundingClientRect();
    const half = main().getBoundingClientRect();

    main().click();
    arrow().click();
    await settleAsync();

    expect([shape().getBoundingClientRect().toJSON(), main().getAttribute("aria-busy"), getComputedStyle(DomFixture.one(main(), ".nol-split-text-button-label")).opacity]).toEqual([before, "true", "0"]);
    expect(main().textContent?.trim().startsWith("Steer")).toBe(true);
    AppearanceFixture.expectPixels(spinner.left + spinner.width / 2, half.left + half.width / 2);
    AppearanceFixture.expectPixels(spinner.top + spinner.height / 2, half.top + half.height / 2);
    expect([fixture.componentInstance.sent, menu()]).toEqual([0, null]);
  });

  it("gives the main half a tooltip only when it is given one, and the arrow its name", async () => {
    await renderAsync();
    const tooltips = (): readonly (string | null)[] => fixture.debugElement.queryAll(By.directive(TooltipDirective)).filter(t => shape().contains(DomFixture.host(t)))
      .map(t => t.injector.get(TooltipDirective)).map(t => t.isDisabled() ? null : t.text());
    const before = tooltips();

    fixture.componentInstance.tooltip.set("Steer (Enter)");
    await settleAsync();

    expect([before, tooltips()]).toEqual([[null, "Choose how to send"], ["Steer (Enter)", "Choose how to send"]]);
  });

  it("stays one outlined shape under forced colors, with the focus, the hovered half and the open arrow in Highlight", async () => {
    await renderAsync();
    await ForcedColorsFixture.activateAsync();
    const text = ForcedColorsFixture.resolve("ButtonText");
    const highlight = ForcedColorsFixture.resolve("Highlight");
    const border = getComputedStyle(shape(), "::before");

    expect([border.borderTopStyle, border.borderTopColor, border.height, getComputedStyle(arrow(), "::after").opacity])
      .toEqual(["solid", text, `${shape().getBoundingClientRect().height}px`, "1"]);

    await userEvent.hover(main());
    expect([getComputedStyle(main()).outlineStyle, getComputedStyle(main()).outlineColor]).toEqual(["dashed", highlight]);

    await userEvent.tab();
    expect([getComputedStyle(main()).outlineStyle, getComputedStyle(main()).outlineColor]).toEqual(["solid", highlight]);

    arrow().click();
    await settleAsync();
    const park = await AppearanceFixture.parkPointerAsync();
    onTestFinished(() => park.remove());
    expect([fillOf(arrow()), getComputedStyle(arrow()).color]).toEqual([highlight, ForcedColorsFixture.resolve("HighlightText")]);

    fixture.componentInstance.disabled.set(true);
    await settleAsync();
    expect([getComputedStyle(main()).color, getComputedStyle(shape(), "::before").borderTopColor]).toEqual([ForcedColorsFixture.resolve("GrayText"), ForcedColorsFixture.resolve("GrayText")]);
  });
});
