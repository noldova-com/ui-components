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
import { OverlayBoundsService } from "../../../src/app/services/overlay-bounds.service";
import { provideOverlayLayer } from "../../../src/app/services/provide-overlay-layer";
import { AppearanceFixture } from "../../../src/testing/services/appearance-fixture";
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

  it.each([
    ["page, from a pane that starts below the window row", false, 1, 1], ["layer, from a pane that starts below the window row", true, 1, 1],
    ["page, from a pane that starts over the window row", false, 0, 0], ["layer, from a pane that starts over the window row", true, 0, 0]
  ])("keeps an overlay out of the window row by where its origin stands in the window: in the %s", (_name, isInLayer, start, kept) => {
    onTestFinished(() => AppearanceFixture.reset());
    AppearanceFixture.apply();
    const gap = TestBed.inject(OverlayBoundsService).gap;
    const row = AppearanceFixture.measureLook("window-row-height");
    const edge = row + gap;
    anchor.style.cssText = `position: fixed; left: 40px; box-sizing: border-box; border: 0; padding: 0; top: ${start * row}px; height: ${start === 0 ? row / 2 : gap}px;`;
    if (isInLayer)
      layer.cover();
    const first = openRows(TestBed.inject(Injector), anchor);
    const inner = first.element.ownerDocument.createElement("div");
    inner.style.height = "20px";
    DomFixture.oneOf(first.element, ".rows", HTMLElement).prepend(inner);
    const second = new AnchoredOverlay(TestBed.inject(Injector), "test-pane", OverlayLayerUse.TakingFocus);
    second.openComponent(new ComponentPortal(RowsComponent), inner, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Center, 0));
    TestBed.inject(ApplicationRef).tick();
    const inset = isInLayer ? FrameOverlayLayerFixture.inset : 0;
    const seen = [first.element, second.element].map(t => t.getBoundingClientRect().top + inset);
    const isShownThere = second.element.ownerDocument === (isInLayer ? layer.document : document);
    second.dispose();
    first.dispose();

    expect(isShownThere).toBe(true);
    expect(seen[0]).toBeCloseTo(start === 0 ? row / 2 : edge, 1);
    expect(seen[1]).toBeCloseTo(kept === 0 ? gap : edge, 1);
  });

  describe("with a chain of three", () => {
    let chain: AnchoredOverlay[];

    function openNext(): void {
      const from = chain[chain.length - 1]?.element ?? overlay.element;
      chain.push(openRows(TestBed.inject(Injector), DomFixture.oneOf(from, ".rows", HTMLElement)));
    }

    function coverOnly(pane: AnchoredOverlay): void {
      const box = pane.element.getBoundingClientRect();
      layer.areas.set([new DOMRect(box.left, box.bottom - 10, box.width, 10)]);
      TestBed.inject(ApplicationRef).tick();
    }

    function inLayer(): readonly boolean[] {
      return [overlay, ...chain].map(t => t.element.ownerDocument === layer.document);
    }

    beforeEach(() => {
      chain = [];
      openNext();
      openNext();
    });

    afterEach(() => chain.forEach(t => t.dispose()));

    it("goes to the layer for its last pane and comes back once nothing covers it, each scrolled as it was", () => {
      const rows = [overlay, ...chain].map(t => DomFixture.oneOf(t.element, ".rows", HTMLElement));
      rows.forEach(t => t.scrollTo(0, 200));
      coverOnly(chain[1] ?? overlay);
      expect([inLayer(), rows.map(t => t.scrollTop)]).toEqual([[true, true, true], [200, 200, 200]]);

      layer.areas.set([]);
      TestBed.inject(ApplicationRef).tick();
      expect([inLayer(), rows.map(t => t.scrollTop), layer.open.length]).toEqual([[false, false, false], [200, 200, 200], 0]);
    });

    it("comes back once its last pane, the only covered one, has closed", async () => {
      coverOnly(chain[1] ?? overlay);
      const covered = inLayer();
      chain.pop()?.dispose();
      await Promise.resolve();

      expect([covered, inLayer(), layer.open.length]).toEqual([[true, true, true], [false, false], 0]);
    });

    it("stays in the page and gives back what it was granted when the layer refuses one of it", () => {
      layer.room = 2;
      coverOnly(chain[1] ?? overlay);

      expect([inLayer(), layer.holds.length > 0, layer.open.length]).toEqual([[false, false, false], true, 0]);
    });

    it("comes back when the layer refuses the next pane, and goes there again once that has closed", async () => {
      chain.pop()?.dispose();
      layer.room = 2;
      coverOnly(overlay);
      const before = inLayer();
      openNext();
      const refused = [inLayer(), layer.open.length];
      chain.pop()?.dispose();
      await Promise.resolve();

      expect([before, refused, inLayer(), layer.open.length]).toEqual([[true, true], [[false, false, false], 0], [true, true], 2]);
    });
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
