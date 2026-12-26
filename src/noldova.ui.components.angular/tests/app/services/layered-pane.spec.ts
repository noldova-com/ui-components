/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { OVERLAY_DEFAULT_CONFIG } from "@angular/cdk/overlay";
import { ComponentPortal } from "@angular/cdk/portal";
import { ApplicationRef, Component, Injector } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { OverlayAlignment } from "../../../src/app/enums/overlay-alignment";
import { OverlayLayerUse } from "../../../src/app/enums/overlay-layer-use";
import { OverlayAnchoring } from "../../../src/app/models/overlay-anchoring";
import { OverlaySide } from "../../../src/app/models/overlay-side";
import { OverlayLayerTokens } from "../../../src/app/models/overlay-layer-tokens";
import { ResizeTokens } from "../../../src/app/models/resize-tokens";
import { AnchoredOverlay } from "../../../src/app/services/anchored-overlay";
import { provideOverlayLayer } from "../../../src/app/services/provide-overlay-layer";
import { DomFixture } from "../../fixtures/dom.fixture";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";
import { HangLimitFixture } from "../../fixtures/hang-limit.fixture";
import { WindowResizeObserversFixture } from "../../fixtures/window-resize-observers.fixture";

@Component({
  template: `<div class="rows" tabindex="0" style="width: 120px; height: 100px; overflow: auto;"><div style="width: 400px; height: 1000px;"></div></div>`
})
class RowsComponent {
}

describe("LayeredPane", () => {
  let layer: FrameOverlayLayerFixture;
  let observers: WindowResizeObserversFixture;
  let anchor: HTMLElement;
  let overlay: AnchoredOverlay;

  function openRows(injector: Injector, origin: HTMLElement): AnchoredOverlay {
    const opened = new AnchoredOverlay(injector, "test-pane", OverlayLayerUse.TakingFocus);
    opened.openComponent(new ComponentPortal(RowsComponent), origin, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 0));
    TestBed.inject(ApplicationRef).tick();
    return opened;
  }

  beforeEach(() => {
    layer = new FrameOverlayLayerFixture();
    observers = new WindowResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [provideOverlayLayer(() => layer), { provide: ResizeTokens.observers, useValue: observers }] });
    anchor = document.body.appendChild(document.createElement("button"));
    overlay = openRows(TestBed.inject(Injector), anchor);
  });

  afterEach(() => {
    overlay.dispose();
    anchor.remove();
  });

  it("keeps where its content was scrolled to on the way to the layer and back", () => {
    const rows = DomFixture.oneOf(overlay.element, ".rows", HTMLElement);
    const host = overlay.overlayRef.hostElement;
    const popover = host.getAttribute("popover");
    rows.scrollTo(30, 200);
    const seen: (boolean | number | string | null)[] = [];
    for (const areas of [[new DOMRect(0, 0, window.innerWidth, window.innerHeight)], []]) {
      layer.areas.set(areas);
      TestBed.inject(ApplicationRef).tick();
      seen.push(rows.ownerDocument === layer.document, rows.scrollLeft, rows.scrollTop, host.style.position, host.getAttribute("popover"));
    }

    expect(popover).toBe("manual");
    expect(seen).toEqual([true, 30, 200, "absolute", null, false, 30, 200, "", popover]);
  });

  it("stays without a popover on the way back in an app whose overlays use none", () => {
    const injector = Injector.create({ parent: TestBed.inject(Injector), providers: [{ provide: OVERLAY_DEFAULT_CONFIG, useValue: { usePopover: false } }] });
    const plain = openRows(injector, anchor);
    const host = plain.overlayRef.hostElement;
    layer.cover();
    TestBed.inject(ApplicationRef).tick();
    const isInLayer = host.ownerDocument === layer.document;
    layer.areas.set([]);
    TestBed.inject(ApplicationRef).tick();
    const seen = [isInLayer, host.ownerDocument === document, host.hasAttribute("popover")];
    plain.dispose();

    expect(seen).toEqual([true, true, false]);
  });

  it("loses its origin when a box made in the layer scrolls it away", async () => {
    const box = layer.document.body.appendChild(layer.document.createElement("div"));
    box.style.cssText = "position: fixed; top: 60px; left: 40px; width: 120px; height: 100px; overflow: auto;";
    const button = box.appendChild(document.createElement("button"));
    box.appendChild(document.createElement("div")).style.height = "1000px";
    const opened = openRows(TestBed.inject(Injector), button);
    let losses = 0;
    opened.originLost.subscribe(() => losses++);
    const isInLayer = opened.element.ownerDocument === layer.document;
    box.scrollTop = 40;
    await vi.waitFor(() => expect(losses).toBe(1), HangLimitFixture.wait);
    opened.dispose();

    expect(isInLayer).toBe(true);
  });

  it("watches its size from the window it is in", () => {
    layer.cover();
    TestBed.inject(ApplicationRef).tick();
    layer.areas.set([]);
    TestBed.inject(ApplicationRef).tick();

    expect(observers.documents).toEqual([document, null, layer.document, document]);
  });

  it("gives its room in the layer back when it is destroyed there", () => {
    layer.cover();
    TestBed.inject(ApplicationRef).tick();
    const open = layer.open.length;
    overlay.dispose();

    expect([open, layer.open.length, layer.document.querySelector(".rows")]).toEqual([1, 0, null]);
  });

  it("counts from the layer's own corner while no pane is in it", () => {
    expect(TestBed.inject(OverlayLayerTokens.layers)?.boxOf(layer.document.body).top).toBe(0);
  });
});
