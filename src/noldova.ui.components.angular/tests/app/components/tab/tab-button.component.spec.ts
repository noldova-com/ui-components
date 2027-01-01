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

import { GalleryTabComponent } from "../../../../src/app/components/gallery/gallery-tab.component";
import { TabComponent } from "../../../../src/app/components/tab/tab.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { TabButton } from "../../../../src/app/models/tab-button";
import type { Theme } from "../../../../src/app/models/theme";
import { FixtureTheme } from "../../../../src/testing/models/fixture-theme";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [TabComponent],
  template: `
    <button type="button" class="before">Before</button>
    <div role="tablist" style="display: flex; width: 60rem" [attr.dir]="direction()">
      <nol-tab [label]="label()" [style.flex]="'none'" [style.width]="width()" imageGlyph="public" [closeShown]="true" [selected]="selected()" [closable]="closable()" [working]="working()"
        [waiting]="waiting()" [badge]="badge()" [badgeCount]="3" [editing]="editing()" [button]="button()" (activate)="heard('activate')" (close)="heard('close')"
        (buttonPress)="heard('press')" (dblclick)="heard('rename')" />
    </div>
  `
})
class ButtonTabHostComponent {
  public readonly label: WritableSignal<string> = signal("A title far too long for the widest tab there is in any row");
  public readonly width: WritableSignal<string | null> = signal<string | null>(null);
  public readonly selected: WritableSignal<boolean> = signal(false);
  public readonly closable: WritableSignal<boolean> = signal(true);
  public readonly working: WritableSignal<boolean> = signal(false);
  public readonly waiting: WritableSignal<boolean> = signal(false);
  public readonly badge: WritableSignal<string | null> = signal<string | null>(null);
  public readonly editing: WritableSignal<boolean> = signal(false);
  public readonly direction: WritableSignal<string> = signal("ltr");
  public readonly button: WritableSignal<TabButton | null> = signal<TabButton | null>(null);
  public readonly events: string[] = [];

  protected heard(event: string): void {
    this.events.push(event);
  }
}

// Tabs as wide as their content where there is room, and no wider than they need where there is none.
@Component({
  imports: [TabComponent],
  template: `
    <div role="tablist" style="display: flex" [style.width]="width()">
      <nol-tab class="first" [label]="label()" imageGlyph="public" [closeShown]="true" [badge]="badge()" [badgeCount]="3" [buttonRoom]="buttonRoom()" [button]="button()" />
      <nol-tab class="next" label="Next" imageGlyph="public" [closeShown]="true" />
    </div>
  `
})
class ButtonRowHostComponent {
  public readonly label: WritableSignal<string> = signal("I");
  public readonly width: WritableSignal<string> = signal("60rem");
  public readonly badge: WritableSignal<string | null> = signal<string | null>(null);
  public readonly buttonRoom: WritableSignal<boolean> = signal(true);
  public readonly button: WritableSignal<TabButton | null> = signal<TabButton | null>(null);
}

describe("TabComponent's second button", () => {
  let fixture: ComponentFixture<ButtonTabHostComponent>;
  let host: ButtonTabHostComponent;
  const mute = new TabButton("volume_up", "Mute tab", "playing sound");
  const themes: readonly Theme[] = [DefaultTheme.theme, FixtureTheme.theme];

  beforeEach(() => TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] }));

  afterEach(async () => {
    (await AppearanceFixture.parkPointerAsync()).remove();
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  function render(change: (host: ButtonTabHostComponent) => void, theme: Theme = DefaultTheme.theme, mode: ThemeMode = ThemeMode.Light): void {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(ButtonTabHostComponent);
    host = fixture.componentInstance;
    change(host);
    fixture.detectChanges();
  }

  function update(change: () => void): void {
    change();
    fixture.detectChanges();
  }

  const tab = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-tab");
  const part = (selector: string): HTMLElement => DomFixture.one(tab(), selector);
  const box = (selector: string): DOMRect => part(selector).getBoundingClientRect();
  const maybe = (selector: string): HTMLElement | null => DomFixture.maybe(tab(), selector);
  const edges = (selector: string): readonly number[] => {
    const { left, right } = box(selector);
    return [left, right];
  };
  // What must stay in place when the button comes and goes.
  const places = (): readonly number[] => [tab().getBoundingClientRect().left, tab().getBoundingClientRect().right, box(".nol-tab-label").left,
    ...[".nol-tab-badge", ".nol-tab-action"].flatMap(t => maybe(t) === null ? [] : edges(t))];
  const expectSame = (actual: readonly number[], expected: readonly number[]): void => {
    expect(actual).toHaveLength(expected.length);
    actual.forEach((value, index) => AppearanceFixture.expectPixels(value, DomFixture.at(expected, index)));
  };

  for (const theme of themes)
    for (const mode of AppearanceFixture.modes)
      for (const width of [null, "16rem", "8rem"])
        for (const closable of [true, false])
          for (const badge of [null, "3 unread"])
            it(`keeps the tab's other parts in place and ends the title as far before it as before the close button, in ${theme.name} ${mode}, ${width ?? "as wide as its content"}, ${closable ? "closable" : "not closable"}, ${badge === null ? "without" : "with"} a badge`, () => {
              render(t => {
                t.width.set(width);
                t.closable.set(closable);
                t.badge.set(badge);
              }, theme, mode);
              const before = places();
              const gap = Number.parseFloat(getComputedStyle(tab()).getPropertyValue("--nol-space-1")) * AppearanceFixture.toPixels(1);
              const end = box(".nol-tab-label").right;
              update(() => host.button.set(mute));
              const after = places();
              const button = box(".nol-tab-button");
              const slot = button.width;
              const title = box(".nol-tab-label").right;
              update(() => host.button.set(null));

              expectSame(after, before);
              expectSame(places(), before);
              AppearanceFixture.expectPixels(button.left - title, gap);
              AppearanceFixture.expectPixels(button.right, end + gap);
              expect(slot).toBeGreaterThanOrEqual(24);
              expect(button.right).toBeLessThanOrEqual(box(".nol-tab-pill").right + 0.5);
            });

  for (const theme of themes)
    for (const mode of AppearanceFixture.modes)
      it(`fits the image, the button and the close button side by side in a tab without room for a title, in ${theme.name} ${mode}`, () => {
        render(t => {
          t.width.set("0");
          t.button.set(mute);
        }, theme, mode);
        tab().style.width = "min-content";
        const [image, button, close, pill] = [box(".nol-tab-image"), box(".nol-tab-button"), box(".nol-tab-close"), box(".nol-tab-pill")];

        expect([box(".nol-tab-label").width, image.right <= button.left, pill.right >= close.right - 0.5]).toEqual([0, true, true]);
        AppearanceFixture.expectPixels(close.left, button.right);
        AppearanceFixture.expectPixels(button.width, close.width);
        AppearanceFixture.expectPixels(button.top, close.top);
      });

  for (const panelSize of [12, 13, 18])
    for (const direction of ["ltr", "rtl"])
      for (const width of [null, "min-content"])
        for (const badge of [null, "3 unread"])
          it(`gives each press to the button it is on, at panel size ${panelSize}, ${direction}, ${width === null ? "wide" : "at its narrowest"}, ${badge === null ? "without" : "with"} a badge`, () => {
            render(t => {
              t.direction.set(direction);
              t.width.set(width);
              t.badge.set(badge);
              t.button.set(mute);
            });
            AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, panelSize);
            tab().scrollIntoView({ block: "center", inline: "center" });
            // Where a part starts and ends along the line of the text.
            const along = (selector: string): readonly number[] => direction === "ltr" ? edges(selector) : edges(selector).map(t => -t).toReversed();
            const pressedAt = (place: number): Element | null => {
              const { top, height } = box(".nol-tab-button");
              return document.elementFromPoint(direction === "ltr" ? place : -place, top + height / 2)?.closest("button") ?? null;
            };
            const [buttonStart = 0, buttonEnd = 0] = along(".nol-tab-button");
            const [closeStart = 0, closeEnd = 0] = along(".nol-tab-close");

            expect(buttonEnd - closeStart).toBeLessThan(1 / 32);
            if (badge === null)
              AppearanceFixture.expectPixels(buttonEnd, closeStart);
            expect(DomFixture.at(along(".nol-tab-image"), 1) - buttonStart).toBeLessThan(1 / 32);
            expect([buttonStart + 1, buttonEnd - 1].map(pressedAt)).toEqual([part(".nol-tab-button"), part(".nol-tab-button")]);
            expect([closeStart + 1, closeEnd - 1].map(pressedAt)).toEqual([part(".nol-tab-close"), part(".nol-tab-close")]);
            expect(box(".nol-tab-button").width).toBeGreaterThanOrEqual(24);
            const { left, right } = tab().getBoundingClientRect();
            const [tabStart, tabEnd] = direction === "ltr" ? [left, right] : [-right, -left];
            expect(tabStart - buttonStart).toBeLessThan(1 / 32);
            expect(closeEnd - tabEnd).toBeLessThan(1 / 32);
          });

  for (const panelSize of [12, 13, 18])
    for (const direction of ["ltr", "rtl"])
      it(`fits with the close button in the Gallery's narrow tab, at panel size ${panelSize}, ${direction}`, () => {
        AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, panelSize);
        const gallery = TestBed.createComponent(GalleryTabComponent);
        DomFixture.host(gallery).dir = direction;
        gallery.detectChanges();
        const narrow = DomFixture.one(DomFixture.host(gallery), ".nol-gallery-tab-narrow");
        const { left, right } = narrow.getBoundingClientRect();
        const [button, close] = [".nol-tab-button", ".nol-tab-close"].map(t => DomFixture.one(narrow, t).getBoundingClientRect());

        for (const target of [DomFixture.present(button), DomFixture.present(close)]) {
          expect(left - target.left).toBeLessThan(1 / 32);
          expect(target.right - right).toBeLessThan(1 / 32);
        }
      });

  for (const panelSize of [12, 13, 18])
    for (const width of ["60rem", "1rem"])
      for (const label of ["I", "A title longer than its tab needs"])
        for (const badge of [null, "3 unread"])
          it(`moves nothing in its row with room kept for it, at panel size ${panelSize}, ${width === "1rem" ? "in a full row" : "in a row with room"}, titled ${label}, ${badge === null ? "without" : "with"} a badge`, () => {
            AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, panelSize);
            const row = TestBed.createComponent(ButtonRowHostComponent);
            row.componentInstance.width.set(width);
            row.componentInstance.label.set(label);
            row.componentInstance.badge.set(badge);
            const placesWith = (button: TabButton | null): readonly number[] => {
              row.componentInstance.button.set(button);
              row.detectChanges();
              const first = DomFixture.one(DomFixture.host(row), ".first");
              const next = DomFixture.one(DomFixture.host(row), ".next").getBoundingClientRect();
              expect(DomFixture.maybe(first, ".nol-tab-button") === null).toBe(button === null);
              const parts = [".nol-tab-close", ...badge === null ? [] : [".nol-tab-badge"]].map(t => DomFixture.one(first, t).getBoundingClientRect());
              return [first.getBoundingClientRect(), next, ...parts].flatMap(t => [t.left, t.right]).concat(DomFixture.one(first, ".nol-tab-label").getBoundingClientRect().left);
            };
            const without = placesWith(null);

            expectSame(placesWith(mute), without);
            expectSame(placesWith(null), without);
          });

  it("keeps no room in a tab that doesn't ask for it", () => {
    AppearanceFixture.apply();
    const row = TestBed.createComponent(ButtonRowHostComponent);
    const widthWith = (buttonRoom: boolean): readonly number[] => {
      row.componentInstance.buttonRoom.set(buttonRoom);
      row.detectChanges();
      return [".first .nol-tab-text", ".first .nol-tab-label"].map(t => DomFixture.one(DomFixture.host(row), t).getBoundingClientRect().width);
    };
    const [plain = 0, title = 0] = widthWith(false);
    const [kept = 0] = widthWith(true);

    AppearanceFixture.expectPixels(plain, title);
    AppearanceFixture.expectPixels(kept, AppearanceFixture.toPixels(1));
  });

  it("fits a tab 4.5rem wide in the default look", () => {
    render(t => {
      t.width.set("4.5rem");
      t.button.set(mute);
    });

    expect(box(".nol-tab-image").right).toBeLessThanOrEqual(box(".nol-tab-button").left);
    AppearanceFixture.expectPixels(box(".nol-tab-close").left, box(".nol-tab-button").right);
    AppearanceFixture.expectPixels(box(".nol-tab-close").right, box(".nol-tab-pill").right);
  });

  for (const mode of AppearanceFixture.modes)
    it(`looks like the close button at rest and under the pointer, in ${mode} mode`, async () => {
      render(t => t.button.set(mute), DefaultTheme.theme, mode);
      const look = (selector: string): readonly string[] => {
        const own = getComputedStyle(part(selector));
        const square = getComputedStyle(part(selector), "::before");
        return [own.visibility, own.color, own.width, own.height, square.width, square.height, square.borderRadius, square.backgroundColor];
      };
      const atRest = [look(".nol-tab-button"), look(".nol-tab-close")];
      await userEvent.hover(part(".nol-tab-button"));
      const buttonHovered = look(".nol-tab-button");
      await userEvent.hover(part(".nol-tab-close"));
      const closeHovered = look(".nol-tab-close");

      expect(atRest[0]).toEqual(atRest[1]);
      expect(buttonHovered).toEqual(closeHovered);
      expect(buttonHovered).not.toEqual(atRest[0]);
      expect(part(".nol-tab-button").textContent.trim()).toBe("volume_up");
    });

  for (const selected of [false, true])
    it(`takes the close button's color and hover line under forced colors, ${selected ? "selected" : "not selected"}`, async () => {
      await ForcedColorsFixture.activateAsync();
      render(t => {
        t.selected.set(selected);
        t.button.set(mute);
      });
      await userEvent.hover(part(".nol-tab-button"));
      const line = getComputedStyle(part(".nol-tab-button"), "::before");

      expect([getComputedStyle(part(".nol-tab-button")).color, line.outlineStyle]).toEqual([getComputedStyle(part(".nol-tab-close")).color, "dashed"]);
    });

  for (const working of [true, false])
    it(`stays in sight and in place while the tab ${working ? "works" : "waits"}`, () => {
      render(t => t.button.set(mute));
      const before = edges(".nol-tab-button");
      update(() => (working ? host.working : host.waiting).set(true));

      expect(getComputedStyle(part(".nol-tab-button")).visibility).toBe("visible");
      expectSame(edges(".nol-tab-button"), before);
    });

  it("reports a press only as a press, and leaves the focus where it is", async () => {
    render(t => t.button.set(mute));
    const before = DomFixture.one(DomFixture.host(fixture), ".before");
    before.focus();
    await userEvent.click(part(".nol-tab-button"));
    const once = [...host.events];
    await userEvent.dblClick(part(".nol-tab-button"));

    expect([once, host.events, document.activeElement]).toEqual([["press"], ["press", "press", "press"], before]);
  });

  for (const key of ["Enter", " "])
    it(`reports ${key === " " ? "Space" : key} on the button itself only as a press`, async () => {
      render(t => t.button.set(mute));
      part(".nol-tab-button").focus();
      await userEvent.keyboard(key === " " ? " " : `{${key}}`);

      expect(host.events).toEqual(["press"]);
    });

  it("closes the tab on a middle click, as anywhere on it", async () => {
    render(t => t.button.set(mute));
    await userEvent.click(part(".nol-tab-button"), { button: "middle" });

    expect(host.events).toEqual(["close"]);
  });

  it("is named and described for what it does and says, out of the Tab order", async () => {
    render(t => {
      t.label.set("Concert");
      t.badge.set("3 unread");
      t.waiting.set(true);
      t.button.set(mute);
    });
    const button = part(".nol-tab-button");
    const named = [tab().getAttribute("aria-label"), button.getAttribute("aria-label"), button.getAttribute("tabindex")];
    await userEvent.hover(button);
    await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")?.textContent.trim()).toBe("Mute tab"));
    update(() => host.button.set(new TabButton("volume_off", "Unmute tab")));

    expect(named).toEqual(["Concert, 3 unread, playing sound, waiting for your answer", "Mute tab", "-1"]);
    expect([tab().getAttribute("aria-label"), part(".nol-tab-button").getAttribute("aria-label")]).toEqual(["Concert, 3 unread, waiting for your answer", "Unmute tab"]);
  });

  it("leaves the field its whole box while the title is edited, and comes back after", () => {
    render(t => {
      t.label.set("Hi");
      t.editing.set(true);
    });
    const field = edges(".nol-tab-field");
    update(() => host.button.set(mute));
    const whileEdited = [maybe(".nol-tab-button"), edges(".nol-tab-field")];
    update(() => host.editing.set(false));

    expect(whileEdited).toEqual([null, field]);
    expect(maybe(".nol-tab-button")).not.toBeNull();
  });
});
