/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import "@noldova/context.core";

import { ContextMenuTriggerDirective } from "../../../../src/app/components/menu/context-menu-trigger.directive";
import { MenuGroupComponent } from "../../../../src/app/components/menu/menu-group.component";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuSeparatorComponent } from "../../../../src/app/components/menu/menu-separator.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { ResizeTokens } from "../../../../src/app/models/resize-tokens";
import { provideOverlayLayer } from "../../../../src/app/services/provide-overlay-layer";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { FrameOverlayLayerFixture } from "../../../fixtures/frame-overlay-layer.fixture";
import { LayerPressFixture } from "../../../fixtures/layer-press.fixture";
import { TwoWindowsFixture } from "../../../fixtures/two-windows.fixture";
import { WindowResizeObserversFixture } from "../../../fixtures/window-resize-observers.fixture";

@Component({
  imports: [ContextMenuTriggerDirective, MenuComponent, MenuGroupComponent, MenuItemComponent, MenuSeparatorComponent, MenuTriggerDirective],
  template: `
    <button type="button" class="trigger" style="position: fixed; top: 100px; left: 100px;" [nolMenuTriggerFor]="root">Open</button>
    <button type="button" class="target" style="position: fixed; top: 300px; left: 100px;" [nolContextMenuTriggerFor]="context">Target</button>
    <button type="button" class="outside" style="position: fixed; top: 100px; left: 700px;">Outside</button>
    <ng-template #root>
      <nol-menu class="root">
        <button nol-menu-item class="alpha" label="Alpha" (triggered)="chosen.push('alpha')"></button>
        <button nol-menu-item class="beta" label="Beta" [nolMenuTriggerFor]="submenu"></button>
        @if (hasMore()) {
          <button nol-menu-item class="gamma" label="A row much longer than the two above it"></button>
        }
      </nol-menu>
    </ng-template>
    <ng-template #submenu>
      <nol-menu class="submenu">
        <button nol-menu-item class="one" label="One" (triggered)="chosen.push('one')"></button>
        <button nol-menu-item class="two" label="Two"></button>
      </nol-menu>
    </ng-template>
    <ng-template #context>
      <nol-menu class="context">
        <button nol-menu-item class="copy" label="Copy" (triggered)="chosen.push('copy')"></button>
        <nol-menu-separator />
        <nol-menu-group label="More" [maxRows]="1">
          <button nol-menu-item label="Cut"></button>
          <button nol-menu-item label="Paste"></button>
        </nol-menu-group>
      </nol-menu>
    </ng-template>
  `
})
class LayerMenuHostComponent {
  public readonly chosen: string[] = [];
  public readonly hasMore = signal(false);
}

describe("Menus in the app's layer", () => {
  let fixture: ComponentFixture<LayerMenuHostComponent>;
  let layer: FrameOverlayLayerFixture;
  let observers: WindowResizeObserversFixture;

  beforeEach(async () => {
    AppearanceFixture.apply();
    layer = new FrameOverlayLayerFixture();
    observers = new WindowResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [provideOverlayLayer(() => layer), { provide: ResizeTokens.observers, useValue: observers }] });
    fixture = TestBed.createComponent(LayerMenuHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    await layer.readyAsync();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fixture.destroy();
    AppearanceFixture.reset();
  });

  function button(name: string): HTMLButtonElement {
    return DomFixture.oneOf(DomFixture.host(fixture), `.${name}`, HTMLButtonElement);
  }

  function inLayer(name: string): HTMLElement | null {
    return layer.document.querySelector<HTMLElement>(`.${name}`);
  }

  function inPage(name: string): HTMLElement | null {
    return document.querySelector<HTMLElement>(`.cdk-overlay-container .${name}`);
  }

  function rowInLayer(name: string): HTMLElement {
    const row = inLayer(name);
    if (Object.isNull(row))
      throw new Error(`No ${name} row is in the layer.`);
    return row;
  }

  function focusedInLayer(): string | undefined {
    return [...layer.document.activeElement?.classList ?? []].find(t => ["alpha", "beta", "one", "two", "copy"].includes(t));
  }

  function placeInWindow(element: Element): readonly number[] {
    const box = element.getBoundingClientRect();
    const corner = element.ownerDocument === document ? new DOMRect() : layer.frame.getBoundingClientRect();
    return [box.left + corner.left, box.top + corner.top, box.width, box.height].map(t => Math.round(t));
  }

  async function openAsync(name: string = "trigger"): Promise<void> {
    button(name).focus();
    button(name).click();
    await settledAsync();
  }

  async function settledAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise(resolve => requestAnimationFrame(resolve));
  }

  it("stands in the layer where it stands in the page, takes the focus, and gives it back with Escape", async () => {
    await openAsync();
    const menu = inPage("root");
    const place = Object.isNull(menu) ? null : placeInWindow(menu);
    layer.cover();
    await settledAsync();

    expect(inPage("root")).toBeNull();
    expect(placeInWindow(rowInLayer("root"))).toEqual(place);
    expect(layer.open.map(t => [Math.round(t.place.left), Math.round(t.place.top), Math.round(t.place.width), Math.round(t.place.height), t.takesFocus])).toEqual([[...place ?? [], true]]);
    expect(focusedInLayer()).toBe("alpha");

    await userEvent.keyboard("{ArrowDown}");
    expect(focusedInLayer()).toBe("beta");

    await userEvent.keyboard("{Escape}");
    await settledAsync();
    expect([layer.open.length, inLayer("root"), inPage("root"), document.activeElement]).toEqual([0, null, null, button("trigger")]);
  });

  it("opens in the layer, triggers its row there with Enter and with a press, and opens again", async () => {
    layer.cover();
    for (const press of [(): Promise<void> => userEvent.keyboard("{Enter}"), (): Promise<void> => Promise.resolve(LayerPressFixture.press(rowInLayer("alpha")))]) {
      await openAsync();
      expect(focusedInLayer()).toBe("alpha");
      await press();
      await settledAsync();
      expect([layer.open.length, inLayer("root"), document.activeElement]).toEqual([0, null, button("trigger")]);
    }

    expect(fixture.componentInstance.chosen).toEqual(["alpha", "alpha"]);
  });

  it("gives the layer the menu's place each time it opens, and its submenu's too, also after its button moved", async () => {
    const moves = ["100px", "100px", "180px", "60px"];
    const places: (readonly number[] | null)[][] = [];
    for (const top of moves) {
      button("trigger").style.top = top;
      await openAsync();
      await userEvent.keyboard("{ArrowDown}{ArrowRight}");
      await settledAsync();
      places.push(["root", "submenu"].map(t => {
        const row = inPage(t);
        return Object.isNull(row) ? null : placeInWindow(row);
      }));
      await userEvent.keyboard("{Escape}{Escape}");
      await settledAsync();
    }
    layer.cover();

    const given: (readonly number[])[][] = [];
    for (const top of moves) {
      button("trigger").style.top = top;
      await openAsync();
      await userEvent.keyboard("{ArrowDown}{ArrowRight}");
      await settledAsync();
      given.push(layer.open.map(t => [t.place.left, t.place.top, t.place.width, t.place.height].map(u => Math.round(u))));
      await userEvent.keyboard("{Escape}{Escape}");
      await settledAsync();
    }

    expect(new Set(places.map(t => JSON.stringify(t))).size).toBe(3);
    expect(given).toEqual(places);
  });

  it("closes from a press on the layer beside it, and from one in the page", async () => {
    layer.cover();
    await openAsync();
    LayerPressFixture.press(layer.document.body);
    await settledAsync();
    expect([layer.open.length, document.activeElement]).toEqual([0, button("trigger")]);

    await openAsync();
    await userEvent.click(button("trigger"));
    await settledAsync();
    expect(layer.open.length).toBe(0);
  });

  it("brings a menu along once its submenu touches a covered part, with the row's place and the keys as in the page", async () => {
    await openAsync();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await settledAsync();
    const submenu = inPage("submenu");
    const place = Object.isNull(submenu) ? null : placeInWindow(submenu);
    const [left, top, width] = place ?? [];
    await userEvent.keyboard("{ArrowLeft}");
    await settledAsync();
    expect(inPage("submenu")).toBeNull();

    layer.areas.set([new DOMRect((left ?? 0) + (width ?? 0) - 10, top, 200, 200)]);
    await settledAsync();
    expect(layer.open.length).toBe(0);

    await userEvent.keyboard("{ArrowRight}");
    await settledAsync();
    expect([inLayer("root") === null, inPage("root")]).toEqual([false, null]);
    expect(placeInWindow(rowInLayer("submenu"))).toEqual(place);
    expect(focusedInLayer()).toBe("one");

    layer.areas.update(areas => [...areas]);
    await settledAsync();
    expect([layer.open.length, inPage("root"), inPage("submenu")]).toEqual([2, null, null]);

    await userEvent.keyboard("{ArrowLeft}");
    await settledAsync();
    expect([layer.open.length, inPage("root")?.contains(document.activeElement), document.activeElement?.classList.contains("beta")]).toEqual([0, true, true]);

    layer.cover();
    await userEvent.keyboard("{ArrowRight}");
    await settledAsync();
    expect(placeInWindow(rowInLayer("submenu"))).toEqual(place);
    await userEvent.keyboard("{ArrowLeft}");
    await settledAsync();

    await userEvent.keyboard("{Escape}");
    await settledAsync();
    expect([layer.open.length, document.activeElement]).toEqual([0, button("trigger")]);
  });

  it("opens a submenu in the layer when its menu is there, also beside the covered part", async () => {
    layer.areas.set([new DOMRect(0, 0, 150, window.innerHeight)]);
    await openAsync();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await settledAsync();

    expect([layer.open.length, inPage("submenu"), focusedInLayer()]).toEqual([2, null, "one"]);

    layer.areas.set([]);
    await settledAsync();
    expect([layer.open.length, inPage("submenu")?.contains(document.activeElement), document.activeElement?.classList.contains("one")]).toEqual([0, true, true]);
  });

  it("opens a submenu from the pointer resting on its row in the layer", async () => {
    layer.cover();
    await openAsync();
    LayerPressFixture.moveOver(rowInLayer("beta"));
    await settledAsync();

    expect(inLayer("submenu")).not.toBeNull();
  });

  it("comes back to the page, with its focus, once nothing covers it", async () => {
    layer.cover();
    await openAsync();
    await userEvent.keyboard("{ArrowDown}");
    layer.areas.set([]);
    await settledAsync();

    expect([layer.open.length, inPage("root")?.contains(document.activeElement), document.activeElement?.classList.contains("beta")]).toEqual([0, true, true]);
    const box = inPage("beta")?.getBoundingClientRect() ?? new DOMRect();
    layer.frame.style.display = "none";
    expect(document.elementFromPoint(box.left + 5, box.top + 5)?.closest(".beta")).toBe(inPage("beta"));
  });

  it("stays in the page when the layer can't show it", async () => {
    layer.room = 0;
    layer.cover();
    await openAsync();

    expect([layer.holds.length, inPage("root")?.contains(document.activeElement)]).toEqual([0, true]);
  });

  it("is placed again when it grows in the layer", async () => {
    layer.cover();
    await openAsync();
    const before = layer.open[0]?.place.height ?? 0;
    fixture.componentInstance.hasMore.set(true);
    await settledAsync();

    expect(layer.open[0]?.place.height).toBeGreaterThan(before);
    expect(rowInLayer("root").getBoundingClientRect().height).toBe(layer.open[0]?.place.height);
  });

  it("stays open while the keyboard is on its way to the layer, and closes when it is lost", async () => {
    const windows = new TwoWindowsFixture(document, layer.document);
    layer.cover();
    await openAsync();
    const row = rowInLayer("alpha");
    windows.give(layer.document);
    TwoWindowsFixture.lose(button("trigger"));
    await settledAsync();
    expect(row.isConnected).toBe(true);

    windows.give(null);
    TwoWindowsFixture.lose(row);
    await DomChangeFixture.untilAsync(() => expect([row.isConnected, layer.open.length]).toEqual([false, 0]));
  });

  it("opens a context menu in the layer at the pointer, and returns the focus to its target", async () => {
    layer.cover();
    button("target").focus();
    button("target").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 120, clientY: 310 }));
    await settledAsync();
    expect(placeInWindow(rowInLayer("context")).slice(0, 2)).toEqual([120, 310]);
    expect(focusedInLayer()).toBe("copy");

    await userEvent.keyboard("{Escape}");
    await settledAsync();
    expect([layer.open.length, document.activeElement]).toEqual([0, button("target")]);

    button("target").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 120, clientY: 310 }));
    await settledAsync();
    expect(focusedInLayer()).toBe("copy");
    LayerPressFixture.press(layer.document.body);
    await settledAsync();
    expect([layer.open.length, document.activeElement]).toEqual([0, button("target")]);
  });

  it("tells the page's own listeners of a key in a submenu in the layer once, after the menu has had it", async () => {
    layer.cover();
    await openAsync();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await settledAsync();
    const heard: (readonly (string | boolean)[])[] = [];
    const listen = (event: KeyboardEvent): void => void heard.push([event.key, event.defaultPrevented, event.target === rowInLayer("one")]);
    document.addEventListener("keydown", listen);
    await userEvent.keyboard("q");
    document.removeEventListener("keydown", listen);

    expect(heard).toEqual([["q", false, true]]);
  });

  it("watches the sizes of its rows, group and separator from the layer's window", async () => {
    layer.cover();
    const before = observers.documents.length;
    button("target").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 120, clientY: 310 }));
    await settledAsync();

    expect(observers.documents.slice(before).filter(t => t === layer.document).length).toBe(3);
  });

  it("watches the group's rows and the separator's neighbours from the window they stand in, when the open menu leaves the layer and comes back", async () => {
    layer.cover();
    button("target").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 120, clientY: 310 }));
    await settledAsync();
    const menu = DomFixture.oneOf(rowInLayer("context"), "nol-menu-group", HTMLElement);
    const watched = [rowInLayer("copy"), DomFixture.oneOf(menu, "[nol-menu-item]", HTMLElement)];
    const places = (): readonly string[] => watched.map(t => observers.documentsWatching(t).map(u => u === layer.document ? "layer" : "page").join());
    const seen = [places()];

    layer.areas.set([]);
    await settledAsync();
    seen.push(places());
    layer.cover();
    await settledAsync();
    seen.push(places());

    expect(seen).toEqual([["layer", "layer"], ["page", "page"], ["layer", "layer"]]);
  });
});
