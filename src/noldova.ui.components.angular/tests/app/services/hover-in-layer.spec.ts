/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import "@noldova/context.core";

import { LinkReferenceChipComponent } from "../../../src/app/components/link-reference/link-reference-chip.component";
import { PopoverTriggerDirective } from "../../../src/app/components/popover/popover-trigger.directive";
import { PopoverDirective } from "../../../src/app/components/popover/popover.directive";
import { TooltipDirective } from "../../../src/app/components/tooltip/tooltip.directive";
import { LinkGesture } from "../../../src/app/enums/link-gesture";
import { PopoverOpening } from "../../../src/app/enums/popover-opening";
import { ClockTokens } from "../../../src/app/models/clock-tokens";
import { LinkReference } from "../../../src/app/models/link-reference";
import { LinkReferenceColor } from "../../../src/app/models/link-reference-color";
import { LinkReferenceImage } from "../../../src/app/models/link-reference-image";
import { LinkReferenceState } from "../../../src/app/models/link-reference-state";
import { TooltipTokens } from "../../../src/app/models/tooltip-tokens";
import { provideOverlayLayer } from "../../../src/app/services/provide-overlay-layer";
import { WindowPlaces } from "../../../src/app/services/window-places";
import { AppearanceFixture } from "../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../fixtures/dom.fixture";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";
import { LayerPressFixture } from "../../fixtures/layer-press.fixture";
import { TestTimeSource } from "../../fixtures/test-time-source";
import { TwoWindowsFixture } from "../../fixtures/two-windows.fixture";

@Component({
  imports: [LinkReferenceChipComponent, PopoverDirective, PopoverTriggerDirective, TooltipDirective],
  template: `
    <button type="button" class="tip" style="position: fixed; top: 100px; left: 100px;" nolTooltip="Opens in a new tab">Open</button>
    <button type="button" class="card" style="position: fixed; top: 100px; left: 300px;" [nolPopoverTrigger]="card" [nolPopoverOpenOn]="hover" [nolPopoverPins]="true">Usage</button>
    <button type="button" #click class="click" style="position: fixed; top: 100px; left: 500px;" [nolPopoverTrigger]="card">Details</button>
    <a nol-link-reference-chip class="chip" href="https://code.example/12" style="position: fixed; top: 300px; left: 100px;" [reference]="reference()"></a>
    <input class="field" aria-label="Note" style="position: fixed; top: 400px; left: 100px;" />
    <ng-template #card><div nolPopover label="Details"><button type="button" class="inside">Reset</button><input class="name" aria-label="Name" /></div></ng-template>
  `
})
class HoverHostComponent {
  protected readonly hover: PopoverOpening = PopoverOpening.Hover;
  protected readonly reference = signal(new LinkReference("example/app#12", "Pull request", new LinkReferenceImage("data:image/gif;base64,R0lGODlhAQABAAAAACw="), {
    state: new LinkReferenceState("Open", new LinkReferenceColor("green", "transparent"), new LinkReferenceColor("green", "transparent")),
    title: "Keep links readable", location: "example/app #12", locationHref: "https://code.example/app"
  }));
  public readonly chip = viewChild.required(LinkReferenceChipComponent);
  public readonly click = viewChild.required("click", { read: PopoverTriggerDirective });
}

describe("What the pointer opens, in the app's layer", () => {
  const panes: readonly (readonly [string, string])[] = [["tip", ".nol-tooltip-pane"], ["card", ".nol-popover-pane"], ["chip", ".nol-link-reference-card-pane"]];
  let fixture: ComponentFixture<HoverHostComponent>;
  let layer: FrameOverlayLayerFixture;
  let time: TestTimeSource;
  let windows: TwoWindowsFixture;

  beforeEach(async () => {
    AppearanceFixture.apply();
    layer = new FrameOverlayLayerFixture();
    time = new TestTimeSource();
    windows = new TwoWindowsFixture(document, layer.document);
    TestBed.configureTestingModule({
      providers: [provideOverlayLayer(() => layer), { provide: ClockTokens.timeSource, useValue: time }, { provide: TooltipTokens.restDelay, useValue: 0 }]
    });
    fixture = TestBed.createComponent(HoverHostComponent);
    await layer.readyAsync();
    layer.cover();
    await settledAsync();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fixture.destroy();
    AppearanceFixture.reset();
  });

  async function settledAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise(resolve => requestAnimationFrame(resolve));
    time.runFrames();
  }

  function host(name: string): HTMLElement {
    return DomFixture.oneOf(DomFixture.host(fixture), `.${name}`, HTMLElement);
  }

  function inLayer(selector: string): HTMLElement {
    const found = layer.document.querySelector<HTMLElement>(selector);
    if (Object.isNull(found))
      throw new Error(`No ${selector} is in the layer.`);
    return found;
  }

  function isShown(selector: string): boolean {
    return !Object.isNull(layer.document.querySelector(selector));
  }

  // At the element's edge toward the other one, below or above it, as the pointer goes straight across.
  function send(element: HTMLElement, type: string, atBottom: boolean, relatedTarget: Element | null = null): void {
    const view = element.ownerDocument.defaultView as Window & typeof globalThis;
    const box = element.getBoundingClientRect();
    element.dispatchEvent(new view.PointerEvent(type, {
      bubbles: type === "pointermove" || type === "pointerout", composed: true, pointerType: "mouse", relatedTarget, clientX: box.left + box.width / 2, clientY: atBottom ? box.bottom - 1 : box.top + 1
    }));
  }

  function leave(element: HTMLElement, atBottom: boolean): void {
    for (const type of ["pointerout", "pointerleave"])
      send(element, type, atBottom);
  }

  async function hoverAsync(name: string): Promise<void> {
    send(host(name), "pointerenter", true);
    time.advance(0);
    await settledAsync();
  }

  it.each(panes)("shows the pane of the %s without the focus, and keeps it while the pointer goes over to it and back", async (name, pane) => {
    host(name).focus();
    fixture.componentInstance.chip().hide();
    await hoverAsync(name);
    const takesFocus = layer.open.map(t => t.takesFocus);
    const from = layer.open[0]?.from?.toJSON();
    const isBelow = inLayer(pane).getBoundingClientRect().top + layer.frame.getBoundingClientRect().top > host(name).getBoundingClientRect().top;
    leave(host(name), isBelow);
    const onWay = isShown(pane);
    send(inLayer(pane), "pointermove", !isBelow);
    time.advance(WindowPlaces.handoverTime);
    const over = isShown(pane);
    leave(inLayer(pane), !isBelow);
    send(host(name), "pointermove", isBelow);
    send(host(name), "pointerenter", isBelow);
    time.advance(WindowPlaces.handoverTime);

    expect(from).toEqual(host(name).getBoundingClientRect().toJSON());
    expect([takesFocus, onWay, over, isShown(pane), document.activeElement]).toEqual([[false], true, true, true, host(name)]);
  });

  it.each(panes)("keeps the pane of the %s while the pointer rests on a part the layer's own document made", async (name, pane) => {
    await hoverAsync(name);
    const { left, top, width, height } = inLayer(pane).getBoundingClientRect();
    const icon = inLayer(pane).appendChild(layer.document.createElement("i"));
    icon.style.cssText = `position: fixed; left: ${left}px; top: ${top}px; width: ${width}px; height: ${height}px;`;
    const isBelow = inLayer(pane).getBoundingClientRect().top + layer.frame.getBoundingClientRect().top > host(name).getBoundingClientRect().top;
    leave(host(name), isBelow);
    send(icon, "pointermove", !isBelow);
    time.advance(WindowPlaces.handoverTime * 10);

    expect(isShown(pane)).toBe(true);
  });

  it.each([["the layer", true], ["the page", false]])("asks for no keyboard on the next hover of a link whose card the person entered in %s", async (_place, isCovered) => {
    if (!isCovered)
      layer.areas.set([]);
    host("chip").focus();
    await hoverAsync("chip");
    windows.give(isCovered ? layer.document : document);
    await userEvent.keyboard("{Tab}");
    await settledAsync();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await settledAsync();
    layer.cover();
    windows.give(document);
    host("field").focus();
    await settledAsync();
    await hoverAsync("chip");
    await userEvent.keyboard("ab");

    expect([layer.open.map(t => t.takesFocus), isShown(".nol-link-reference-card-pane")]).toEqual([[false], true]);
    expect(DomFixture.oneOf(DomFixture.host(fixture), ".field", HTMLInputElement).value).toBe("ab");
  });

  it.each(panes)("hides the pane of the %s once the pointer has left the window from it or from what opened it", async (name, pane) => {
    const seen: boolean[] = [];
    for (const isFromPane of [false, true]) {
      await hoverAsync(name);
      const isBelow = inLayer(pane).getBoundingClientRect().top + layer.frame.getBoundingClientRect().top > host(name).getBoundingClientRect().top;
      leave(host(name), isBelow);
      if (isFromPane) {
        send(inLayer(pane), "pointermove", !isBelow);
        leave(inLayer(pane), !isBelow);
      }
      time.advance(WindowPlaces.handoverTime - 1);
      seen.push(isShown(pane));
      time.advance(1);
      seen.push(isShown(pane));
    }

    expect([seen, layer.open.length]).toEqual([[true, false, true, false], 0]);
  });

  it.each(panes)("keeps the pane of the %s while the pointer crosses the gap to it and back slowly", async (name, pane) => {
    await hoverAsync(name);
    const { left: layerLeft, top: layerTop } = layer.frame.getBoundingClientRect();
    const place = inLayer(pane).getBoundingClientRect();
    const box = host(name).getBoundingClientRect();
    const isBelow = place.top + layerTop > box.top;
    const middle = isBelow ? (box.bottom + place.top + layerTop) / 2 : (box.top + place.bottom + layerTop) / 2;
    const halfway = (box.left + box.width / 2 + place.left + layerLeft + place.width / 2) / 2;
    const crossed: boolean[] = [];
    const rest = (): void => {
      document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: halfway, clientY: middle }));
      time.advance(WindowPlaces.handoverTime * 2);
      crossed.push(isShown(pane));
    };
    leave(host(name), isBelow);
    rest();
    send(inLayer(pane), "pointermove", !isBelow);
    leave(inLayer(pane), !isBelow);
    rest();
    send(host(name), "pointermove", isBelow);
    send(host(name), "pointerenter", isBelow);
    time.advance(WindowPlaces.handoverTime * 10);

    expect([crossed, isShown(pane)]).toEqual([[true, true], true]);
  });

  it("hides the tooltip at once when the pointer goes on from it to another part of the page", async () => {
    await hoverAsync("tip");
    const isBelow = inLayer(".nol-tooltip-pane").getBoundingClientRect().top + layer.frame.getBoundingClientRect().top > host("tip").getBoundingClientRect().top;
    leave(host("tip"), isBelow);
    send(inLayer(".nol-tooltip-pane"), "pointermove", !isBelow);
    leave(inLayer(".nol-tooltip-pane"), isBelow);
    const onWay = isShown(".nol-tooltip-pane");
    send(host("field"), "pointermove", true);
    time.advance(0);

    expect([onWay, isShown(".nol-tooltip-pane"), layer.open.length]).toEqual([true, false, 0]);
  });

  it("hides the tooltip on a press where it lies, which it doesn't take itself", async () => {
    await hoverAsync("tip");
    const box = inLayer(".nol-tooltip-pane").getBoundingClientRect();
    const at = new DOMPoint(box.left + box.width / 2, box.top + box.height / 2);
    const under = layer.document.elementFromPoint(at.x, at.y);
    const view = layer.document.defaultView as Window & typeof globalThis;
    under?.dispatchEvent(new view.PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", clientX: at.x, clientY: at.y }));

    expect([under?.closest(".nol-tooltip-pane"), isShown(".nol-tooltip-pane")]).toEqual([null, false]);
  });

  it("takes the focus for a popover that a click opens, and gives it back with Escape", async () => {
    host("click").focus();
    host("click").click();
    await settledAsync();
    const opened = [layer.open.map(t => t.takesFocus), layer.document.activeElement?.classList.contains("nol-popover")];
    await userEvent.keyboard("{Escape}");
    await settledAsync();

    expect(opened).toEqual([[true], true]);
    expect([layer.open.length, document.activeElement]).toEqual([0, host("click")]);
  });

  it("takes the focus for a hovered popover once a key asks for it, at the same place", async () => {
    await hoverAsync("card");
    const before = inLayer(".nol-popover-pane").getBoundingClientRect().toJSON();
    host("card").focus();
    windows.give(layer.document);
    await userEvent.keyboard("{Enter}");
    await settledAsync();

    expect([layer.open.map(t => t.takesFocus), layer.document.activeElement?.classList.contains("nol-popover")]).toEqual([[true], true]);
    expect(inLayer(".nol-popover-pane").getBoundingClientRect().toJSON()).toEqual(before);
  });

  it("takes the focus in the layer for a popover the person already works in as the window gets covered", async () => {
    layer.areas.set([]);
    await hoverAsync("card");
    host("card").focus();
    await userEvent.keyboard("{Enter}");
    await settledAsync();
    const inPage = [layer.open.length, document.activeElement?.classList.contains("nol-popover")];
    layer.cover();
    await settledAsync();

    expect([inPage, layer.open.map(t => t.takesFocus), layer.document.activeElement?.classList.contains("nol-popover")]).toEqual([[0, true], [true], true]);
  });

  it.each([["hovered", true], ["opened without the focus", false]])("takes the keyboard for a popover that was %s once a press put the focus on its field", async (_how, isHovered) => {
    host("field").focus();
    if (isHovered)
      await hoverAsync("card");
    else {
      fixture.componentInstance.click().openWithoutFocus();
      await settledAsync();
    }
    const before = layer.open.map(t => t.takesFocus);
    const name = inLayer(".name");
    const view = layer.document.defaultView as Window & typeof globalThis;
    name.dispatchEvent(new view.PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    name.focus();
    name.dispatchEvent(new view.PointerEvent("pointerup", { bubbles: true, pointerType: "mouse" }));
    const during = layer.open.map(t => t.takesFocus);
    time.advance(0);
    await settledAsync();

    expect([before, during, layer.open.map(t => t.takesFocus)]).toEqual([[false], [false], [true]]);
    expect(layer.document.activeElement).toBe(inLayer(".name"));
  });

  it("changes the hold of a hovered popover only once the pointer that pressed its field is released", async () => {
    await hoverAsync("card");
    const view = layer.document.defaultView as Window & typeof globalThis;
    const tell = (type: string, pointerId: number): void => {
      inLayer(".name").dispatchEvent(new view.PointerEvent(type, { bubbles: true, pointerId, pointerType: "mouse" }));
      time.advance(0);
    };
    tell("pointerdown", 1);
    inLayer(".name").focus();
    tell("pointerup", 2);
    const during = layer.open.map(t => t.takesFocus);
    tell("pointerup", 1);
    await settledAsync();

    expect([during, layer.open.map(t => t.takesFocus)]).toEqual([[false], [true]]);
  });

  it("leaves the keyboard in the page after a press in a popover that put the focus on none of its parts, or closed it", async () => {
    const view = layer.document.defaultView as Window & typeof globalThis;
    const press = (): void => {
      for (const type of ["pointerdown", "pointerup"])
        inLayer(".name").dispatchEvent(new view.PointerEvent(type, { bubbles: true, pointerType: "mouse" }));
    };
    await hoverAsync("card");
    press();
    time.advance(0);
    const kept = layer.open.map(t => t.takesFocus);
    press();
    LayerPressFixture.press(document.body);
    time.advance(0);
    await settledAsync();

    expect([kept, layer.open.length]).toEqual([[false], 0]);
  });

  it("tells of a middle click on a link in the card in the layer", async () => {
    const gestures: LinkGesture[] = [];
    fixture.componentInstance.chip().linkActivate.subscribe(t => gestures.push(t.gesture));
    await hoverAsync("chip");
    const view = layer.document.defaultView as Window & typeof globalThis;
    inLayer(".nol-link-reference-card-link").dispatchEvent(new view.PointerEvent("auxclick", { bubbles: true, cancelable: true, button: 1 }));

    expect(gestures).toEqual([LinkGesture.Middle]);
  });

  it("pins a hovered popover from a press in it", async () => {
    await hoverAsync("card");
    const view = layer.document.defaultView as Window & typeof globalThis;
    inLayer(".inside").dispatchEvent(new view.PointerEvent("click", { bubbles: true, pointerType: "mouse" }));
    leave(inLayer(".nol-popover-pane"), false);
    time.advance(WindowPlaces.handoverTime);
    const isPinned = isShown(".nol-popover-pane");
    LayerPressFixture.press(layer.document.body);
    await settledAsync();

    expect([isPinned, isShown(".nol-popover-pane")]).toEqual([true, false]);
  });

  it.each([["{Tab}"], ["{Shift>}{Tab}{/Shift}"]])("enters a link's card with Tab, and closes it and returns to the link with %s", async keys => {
    host("chip").focus();
    await hoverAsync("chip");
    windows.give(layer.document);
    await userEvent.keyboard("{Tab}");
    await settledAsync();
    const entered = [layer.open.map(t => t.takesFocus), layer.document.activeElement?.tagName];
    await userEvent.keyboard(keys);
    await settledAsync();

    expect(entered).toEqual([[true], "A"]);
    expect([layer.open.length, document.activeElement]).toEqual([0, host("chip")]);
  });
});

describe("A press in a popover, without an app's layer", () => {
  it.each(["hovered", "clicked", "opened without the focus"])("is listened to by nothing of the kit's in one that was %s", async how => {
    const time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }, { provide: TooltipTokens.restDelay, useValue: 0 }] });
    const fixture = TestBed.createComponent(HoverHostComponent);
    await fixture.whenStable();
    const listeners = vi.spyOn(EventTarget.prototype, "addEventListener");
    if (how === "hovered") {
      DomFixture.oneOf(DomFixture.host(fixture), ".card", HTMLElement).dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
      time.advance(0);
    } else if (how === "clicked")
      DomFixture.oneOf(DomFixture.host(fixture), ".click", HTMLElement).click();
    else
      fixture.componentInstance.click().openWithoutFocus();
    await fixture.whenStable();
    const pane = DomFixture.oneOf(document, ".nol-popover-pane", HTMLElement);
    const timers = vi.spyOn(time, "after");
    const name = DomFixture.oneOf(pane, ".name", HTMLInputElement);
    name.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    name.focus();
    name.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "mouse" }));
    const pressEvents = listeners.mock.calls
      .filter(([type], i) => listeners.mock.contexts[i] === pane && type === "pointerdown" || ["pointerup", "pointercancel"].includes(type))
      .map(([type]) => type);
    const started = timers.mock.calls.length;
    vi.restoreAllMocks();
    fixture.destroy();

    expect([pressEvents, started]).toEqual([[], 0]);
  });
});
