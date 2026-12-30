/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { OVERLAY_DEFAULT_CONFIG } from "@angular/cdk/overlay";
import type { DialogRef } from "@angular/cdk/dialog";
import { Component, Injectable, inject, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import "@noldova/context.core";

import { ButtonComponent } from "../../../../src/app/components/button/button.component";
import { DialogDescriptionDirective } from "../../../../src/app/components/dialog/dialog-description.directive";
import { DialogComponent } from "../../../../src/app/components/dialog/dialog.component";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { SelectComponent } from "../../../../src/app/components/select/select.component";
import { TooltipDirective } from "../../../../src/app/components/tooltip/tooltip.directive";
import { OverlayLayerUse } from "../../../../src/app/enums/overlay-layer-use";
import { ResizeTokens } from "../../../../src/app/models/resize-tokens";
import { SelectOption } from "../../../../src/app/models/select-option";
import { DialogService } from "../../../../src/app/services/dialog.service";
import { provideOverlayLayer } from "../../../../src/app/services/provide-overlay-layer";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { FrameOverlayLayerFixture } from "../../../fixtures/frame-overlay-layer.fixture";
import { LayerPressFixture } from "../../../fixtures/layer-press.fixture";
import { WindowResizeObserversFixture } from "../../../fixtures/window-resize-observers.fixture";

@Injectable({ providedIn: "root" })
class LayerDialogsFixture {
  public readonly hint = signal("What happens to its pictures");
  public readonly opened: DialogRef<unknown, LayerDialogComponent>[] = [];
  public layerUse: OverlayLayerUse.Never | undefined = undefined;
  private readonly service: DialogService = inject(DialogService);

  public open(): void {
    this.opened.push(this.service.open(LayerDialogComponent, ".again", null, this.layerUse));
  }

  public close(): void {
    this.opened.pop()?.close();
  }
}

@Component({
  imports: [ButtonComponent, DialogComponent, DialogDescriptionDirective, MenuComponent, MenuItemComponent, MenuTriggerDirective, SelectComponent, TooltipDirective],
  template: `
    <nol-dialog title="Delete the note" (dismissed)="dialogs.close()">
      <p nolDialogDescription>It can't come back.</p>
      <nol-select label="Copies" [options]="options" value="none" />
      <button type="button" class="more" [nolMenuTriggerFor]="menu">More</button>
      <button type="button" class="hint" [nolTooltip]="dialogs.hint()">Hint</button>
      <ng-template #menu><nol-menu><button nol-menu-item class="ask" label="Ask again" (triggered)="dialogs.open()"></button></nol-menu></ng-template>
      <button type="button" nol-button nolDialogAction="main" class="again" (click)="dialogs.open()">Again</button>
    </nol-dialog>
  `
})
class LayerDialogComponent {
  protected readonly options: readonly SelectOption[] = [new SelectOption("none", "None"), new SelectOption("one", "One")];
  protected readonly dialogs: LayerDialogsFixture = inject(LayerDialogsFixture);
}

@Component({
  imports: [MenuComponent, MenuItemComponent, MenuTriggerDirective],
  template: `
    <button type="button" class="opener" style="position: fixed; top: 100px; left: 100px;" (click)="dialogs.open()">Delete</button>
    <button type="button" class="actions" style="position: fixed; top: 100px; left: 300px;" [nolMenuTriggerFor]="menu">Actions</button>
    <ng-template #menu><nol-menu><button nol-menu-item class="delete" label="Delete" (triggered)="dialogs.open()"></button></nol-menu></ng-template>
  `
})
class LayerDialogHostComponent {
  protected readonly dialogs: LayerDialogsFixture = inject(LayerDialogsFixture);
}

describe("Dialogs in the app's layer", () => {
  let fixture: ComponentFixture<LayerDialogHostComponent>;
  let dialogs: LayerDialogsFixture;
  let layer: FrameOverlayLayerFixture;
  let observers: WindowResizeObserversFixture;

  beforeEach(async () => {
    AppearanceFixture.apply();
    layer = new FrameOverlayLayerFixture();
    observers = new WindowResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [provideOverlayLayer(() => layer), { provide: ResizeTokens.observers, useValue: observers }] });
    await layer.readyAsync();
  });

  afterEach(async () => {
    while (dialogs.opened.length > 0)
      dialogs.close();
    await settledAsync();
    fixture.destroy();
    AppearanceFixture.reset();
  });

  async function startAsync(): Promise<void> {
    fixture = TestBed.createComponent(LayerDialogHostComponent);
    dialogs = TestBed.inject(LayerDialogsFixture);
    await settledAsync();
  }

  async function settledAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise(resolve => requestAnimationFrame(resolve));
    await fixture.whenStable();
  }

  async function openAsync(name: string = "opener"): Promise<void> {
    const button = DomFixture.oneOf(DomFixture.host(fixture), `.${name}`, HTMLButtonElement);
    button.focus();
    button.click();
    await settledAsync();
  }

  async function pressAsync(name: string): Promise<void> {
    LayerPressFixture.press(shown(layer.document, `.${name}`));
    await settledAsync();
  }

  async function coverAsync(isCovered: boolean): Promise<void> {
    if (isCovered)
      layer.cover();
    else
      layer.areas.set([]);
    await settledAsync();
  }

  function shown(root: Document, selector: string): HTMLElement {
    const found = [...root.querySelectorAll<HTMLElement>(selector)].at(-1);
    if (Object.isUndefined(found))
      throw new Error(`No ${selector} is shown.`);
    return found;
  }

  function counts(): readonly [number, number] {
    return [document.querySelectorAll("nol-dialog").length, layer.document.querySelectorAll("nol-dialog").length];
  }

  function placeInWindow(element: Element): readonly number[] {
    const box = element.getBoundingClientRect();
    const corner = element.ownerDocument === document ? new DOMRect() : layer.frame.getBoundingClientRect();
    return [box.left + corner.left, box.top + corner.top, box.width, box.height].map(t => Math.round(t));
  }

  function isOnTop(element: Element | undefined): boolean {
    const box = element?.getBoundingClientRect() ?? new DOMRect();
    return element?.contains(element.ownerDocument.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)) === true;
  }

  function focusedIn(root: Document): string | undefined {
    return [...root.activeElement?.classList ?? []].find(t => ["opener", "actions", "more", "hint", "again"].includes(t));
  }

  it("stands where it stands in the page over a ground as large as the window, on its way there and back too", async () => {
    await startAsync();
    await openAsync();
    const place = placeInWindow(shown(document, "nol-dialog"));
    const seen: unknown[] = [];
    for (const isCovered of [true, false]) {
      await coverAsync(isCovered);
      const root = isCovered ? layer.document : document;
      seen.push([counts(), placeInWindow(shown(root, "nol-dialog")), placeInWindow(shown(root, ".nol-dialog-backdrop")), focusedIn(root), layer.open.map(t => [t.takesFocus, t.from])]);
    }

    const ground = [0, 0, window.innerWidth, window.innerHeight];
    expect(seen).toEqual([[[0, 1], place, ground, "again", [[true, null]]], [[1, 0], place, ground, "again", []]]);
  });

  it("opens in the layer with the focus in it, keeps Tab inside, and gives the focus back with Escape", async () => {
    await startAsync();
    await coverAsync(true);
    await openAsync();
    const opened = [counts(), focusedIn(layer.document), DomFixture.host(fixture).inert];
    await userEvent.keyboard("{Tab}");
    const wrapped = layer.document.activeElement;
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    const back = focusedIn(layer.document);
    const isInside = shown(layer.document, "nol-dialog").contains(wrapped);
    await userEvent.keyboard("{Escape}");
    await settledAsync();

    expect(opened).toEqual([[0, 1], "again", true]);
    expect([isInside, wrapped?.classList.contains("again"), back]).toEqual([true, false, "again"]);
    expect([counts(), layer.open.length, focusedIn(document), DomFixture.host(fixture).inert]).toEqual([[0, 0], 0, "opener", false]);
  });

  it.each([["the layer", true], ["the page", false]])("keeps the focus where it is on a press on the ground in %s", async (_place, isCovered) => {
    await startAsync();
    await coverAsync(isCovered);
    await openAsync();
    const root = isCovered ? layer.document : document;
    shown(root, ".hint").focus();
    LayerPressFixture.press(shown(root, ".nol-dialog-backdrop"));
    await settledAsync();

    expect([counts(), focusedIn(root)]).toEqual([isCovered ? [0, 1] : [1, 0], "hint"]);
  });

  it("takes the focus back into the dialog in the layer on a press on the ground while nothing has it", async () => {
    await startAsync();
    await coverAsync(true);
    await openAsync();
    (layer.document.activeElement as HTMLElement).blur();
    const before = layer.document.activeElement?.tagName;
    LayerPressFixture.press(shown(layer.document, ".nol-dialog-backdrop"));
    await settledAsync();

    expect([before, layer.document.activeElement?.closest(".cdk-overlay-pane")?.querySelector("nol-dialog") ?? null]).toEqual(["BODY", layer.document.querySelector("nol-dialog")]);
  });

  it("shows a second dialog over the first, and gives the focus back to it and then to the page", async () => {
    await startAsync();
    await coverAsync(true);
    await openAsync();
    await pressAsync("again");
    const [first, second] = [...layer.document.querySelectorAll("nol-dialog")];
    const isAbove = Boolean((first as Element).compareDocumentPosition(second as Element) & Node.DOCUMENT_POSITION_FOLLOWING);
    const isSecondOnTop = isOnTop(second);
    const seen: unknown[] = [];
    for (let left = 0; left < 2; left++) {
      await userEvent.keyboard("{Escape}");
      await settledAsync();
      seen.push([counts(), layer.open.length, focusedIn(left === 0 ? layer.document : document)]);
    }

    expect([isAbove, isSecondOnTop]).toEqual([true, true]);
    expect(seen).toEqual([[[0, 1], 1, "again"], [[0, 0], 0, "opener"]]);
  });

  it("opens from a menu in the layer, in the page and in a dialog, and gives the focus back to what opened the menu", async () => {
    await startAsync();
    await coverAsync(true);
    await openAsync("actions");
    await pressAsync("delete");
    const first = counts();
    await pressAsync("more");
    await pressAsync("ask");
    const second = counts();
    dialogs.close();
    await settledAsync();
    const inner = focusedIn(layer.document);
    dialogs.close();
    await settledAsync();

    expect([first, second, inner, focusedIn(document), layer.open.length]).toEqual([[0, 1], [0, 2], "more", "actions", 0]);
  });

  it("stays in the page when it must not move, and takes the dialog it opened from there with it", async () => {
    await startAsync();
    await coverAsync(true);
    await openAsync();
    const alone = counts();
    dialogs.layerUse = OverlayLayerUse.Never;
    await pressAsync("again");
    const both = [counts(), layer.open.length, focusedIn(document)];
    dialogs.close();
    await settledAsync();

    expect([alone, both]).toEqual([[0, 1], [[2, 0], 0, "again"]]);
    expect(counts()).toEqual([0, 1]);
  });

  it.each([[true], [false]])("stays above the dialog that comes back to the page for it, without moving itself, with popovers %s", async usePopover => {
    TestBed.configureTestingModule({ providers: [{ provide: OVERLAY_DEFAULT_CONFIG, useValue: { usePopover } }] });
    await startAsync();
    await coverAsync(true);
    await openAsync();
    dialogs.layerUse = OverlayLayerUse.Never;
    const removed: Node[] = [];
    const moves = new MutationObserver(records => removed.push(...records.flatMap(t => [...t.removedNodes])));
    moves.observe(document.body, { childList: true, subtree: true });
    await pressAsync("again");
    moves.disconnect();
    const [first, second] = [...document.querySelectorAll("nol-dialog")];
    const seen = [isOnTop(second), second?.contains(document.activeElement), first?.contains(document.activeElement), removed.some(t => t.contains(second ?? null))];
    await userEvent.keyboard("{Escape}");
    await settledAsync();
    const after = [counts(), focusedIn(layer.document)];
    await userEvent.keyboard("{Escape}");
    await settledAsync();

    expect(seen).toEqual([true, true, false, false]);
    expect([after, counts(), focusedIn(document)]).toEqual([[[0, 1], "again"], [0, 0], "opener"]);
  });

  it.each([
    ["menu", ".more", "[role=menuitem]", "[role=menu]", Infinity], ["menu", ".more", "[role=menuitem]", "[role=menu]", 1],
    ["select", ".nol-select-button", "[role=option]", "[role=listbox]", Infinity], ["select", ".nol-select-button", "[role=option]", "[role=listbox]", 1]
  ])("shows a dialog's %s over it, and closes that alone with the first Escape, by %s with %s in %s and room for %s", async (_name, trigger, row, list, room) => {
    await startAsync();
    await coverAsync(true);
    await openAsync();
    layer.room = room;
    LayerPressFixture.press(shown(layer.document, trigger));
    await settledAsync();
    const root = room === 1 ? document : layer.document;
    const opened = [counts(), isOnTop(shown(root, row)), Boolean(root.activeElement?.closest(list))];
    await userEvent.keyboard("{Escape}");
    await settledAsync();
    const first = [counts(), root.querySelectorAll(list).length, layer.document.activeElement?.matches(trigger)];
    await userEvent.keyboard("{Escape}");
    await settledAsync();

    expect(opened).toEqual([room === 1 ? [1, 0] : [0, 1], true, true]);
    expect([first, counts(), focusedIn(document)]).toEqual([[[0, 1], 0, true], [0, 0], "opener"]);
  });

  it("is named and described where it stands, and leaves the page alone behind it, through a second dialog and back", async () => {
    await startAsync();
    await coverAsync(true);
    const page = DomFixture.host(fixture);
    const hidden = (): readonly boolean[] => [layer.frame, page].map(t => !Object.isNull(t.closest("[inert], [aria-hidden=true]")));
    const textOf = (attribute: string): string | undefined =>
      layer.document.getElementById([...layer.document.querySelectorAll("[role=dialog]")].at(-1)?.getAttribute(attribute) ?? "")?.textContent.trim();
    await openAsync();
    const words = [textOf("aria-labelledby"), textOf("aria-describedby")];
    const seen = [hidden()];
    await pressAsync("again");
    seen.push(hidden());
    dialogs.close();
    await settledAsync();
    seen.push(hidden());
    await coverAsync(false);
    seen.push(hidden());
    await coverAsync(true);
    seen.push(hidden());
    dialogs.close();
    await settledAsync();
    seen.push(hidden());

    expect(words).toEqual(["Delete the note", "It can't come back."]);
    expect(seen).toEqual([[false, true], [false, true], [false, true], [true, true], [false, true], [false, false]]);
  });

  it("leaves only the layer's frame free where it stands in a part of the page", async () => {
    await startAsync();
    const part = document.createElement("section");
    const beside = document.createElement("p");
    document.body.append(part);
    part.append(beside);
    part.moveBefore(layer.frame, null);
    await coverAsync(true);
    await openAsync();
    const seen = [part, beside, layer.frame].map(t => [t.inert, t.ariaHidden]);
    dialogs.close();
    await settledAsync();
    const after = [part, beside, layer.frame].map(t => [t.inert, t.ariaHidden]);
    part.remove();

    expect(seen).toEqual([[false, null], [true, null], [false, null]]);
    expect(after).toEqual([[false, null], [false, null], [false, null]]);
  });

  it("stays in the page when the layer has no room for it", async () => {
    layer.room = 0;
    await startAsync();
    await coverAsync(true);
    await openAsync();

    expect([counts(), focusedIn(document)]).toEqual([[1, 0], "again"]);
  });

  it("takes its whole ground away at once as it closes in the layer, and fades it in the page where nothing is covered", async () => {
    await startAsync();
    const left: unknown[] = [];
    for (const isCovered of [true, false]) {
      await coverAsync(isCovered);
      await openAsync();
      shown(isCovered ? layer.document : document, ".nol-dialog-backdrop").getAnimations().forEach(t => t.finish());
      dialogs.close();
      const grounds = [...document.querySelectorAll<HTMLElement>(".nol-dialog-backdrop")];
      const opener = DomFixture.oneOf(DomFixture.host(fixture), ".opener", HTMLButtonElement);
      const { left: x, top: y } = opener.getBoundingClientRect();
      left.push([layer.document.querySelectorAll(".nol-dialog-backdrop").length, layer.open.length, grounds.map(t => [t.getAnimations().length, placeInWindow(t)]),
        document.elementFromPoint(x + 5, y + 5) === opener]);
      await settledAsync();
    }

    expect(left).toEqual([[0, 0, [], true], [0, 0, [[1, [0, 0, window.innerWidth, window.innerHeight]]], true]]);
  });

  it("fades an upper dialog's ground in the layer, over the dialog that is still there, which takes the next press", async () => {
    await startAsync();
    await coverAsync(true);
    await openAsync();
    await pressAsync("again");
    shown(layer.document, ".nol-dialog-backdrop").getAnimations().forEach(t => t.finish());
    dialogs.close();
    const grounds = [...layer.document.querySelectorAll<HTMLElement>(".nol-dialog-backdrop")];
    const fading = grounds.at(-1);
    const again = shown(layer.document, ".again");
    const seen = [grounds.length, document.querySelectorAll(".nol-dialog-backdrop").length, fading?.getAnimations().length, placeInWindow(fading ?? again), isOnTop(again)];
    if (!Object.isUndefined(fading)) {
      fading.style.pointerEvents = "auto";
      seen.push(isOnTop(again));
    }

    expect(seen).toEqual([2, 0, 1, [0, 0, window.innerWidth, window.innerHeight], true, false]);
  });

  it("takes its ground with it in an app whose overlays use no popover", async () => {
    TestBed.configureTestingModule({ providers: [{ provide: OVERLAY_DEFAULT_CONFIG, useValue: { usePopover: false } }] });
    await startAsync();
    await openAsync();
    const seen: unknown[] = [];
    for (const isCovered of [true, false]) {
      await coverAsync(isCovered);
      const root = isCovered ? layer.document : document;
      const ground = shown(root, ".nol-dialog-backdrop");
      seen.push([document.querySelectorAll(".nol-dialog-backdrop").length, ground.nextElementSibling?.contains(shown(root, "nol-dialog"))]);
    }

    expect(seen).toEqual([[0, true], [1, true]]);
  });

  it("follows a drag of its title in the layer, and is watched by the layer's window", async () => {
    await startAsync();
    await coverAsync(true);
    await openAsync();
    const dialog = shown(layer.document, "nol-dialog");
    const before = placeInWindow(dialog);
    const title = shown(layer.document, ".nol-dialog-header");
    const view = layer.document.defaultView as Window & typeof globalThis;
    const at = title.getBoundingClientRect();
    const point = (type: string, x: number, buttons: number): PointerEvent =>
      new view.PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, clientX: at.left + 20 + x, clientY: at.top + 5, button: 0, buttons });
    vi.spyOn(title, "setPointerCapture").mockImplementation(() => undefined);
    title.dispatchEvent(point("pointerdown", 0, 1));
    title.dispatchEvent(point("pointermove", 30, 1));
    title.dispatchEvent(point("pointerup", 30, 0));
    await settledAsync();
    const moved = placeInWindow(dialog);

    expect(moved).toEqual([(before[0] ?? 0) + 30, ...before.slice(1)]);
    expect(observers.documentsWatching(dialog).at(-1)).toBe(layer.document);
  });

  it("keeps the descriptions its elements name beside it in the layer, as they change", async () => {
    await startAsync();
    await coverAsync(true);
    await openAsync();
    const described = (): string => (shown(layer.document, ".hint").getAttribute("aria-describedby") ?? "").split(" ")
      .map(t => layer.document.getElementById(t)?.textContent ?? "").join("|");
    const first = described();
    dialogs.hint.set("Its pictures stay");
    await settledAsync();
    const second = described();
    dialogs.close();
    await settledAsync();

    expect([first, second]).toEqual(["What happens to its pictures", "Its pictures stay"]);
    expect(layer.document.querySelectorAll(".cdk-describedby-message-container").length).toBe(0);
  });
});
