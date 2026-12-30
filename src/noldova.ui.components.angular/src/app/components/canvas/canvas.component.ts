/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DestroyRef, ElementRef, type Signal, type WritableSignal, afterRenderEffect, computed, inject, input, model, signal, untracked, viewChild } from "@angular/core";

import "@noldova/context.core";

import { ButtonVariant } from "../../enums/button-variant.js";
import { CanvasControlsPlacement } from "../../enums/canvas-controls-placement.js";
import { CanvasFitAlignment } from "../../enums/canvas-fit-alignment.js";
import { CanvasBox } from "../../models/canvas-box.js";
import { CanvasItems } from "../../models/canvas-items.js";
import { CanvasMapMeasure } from "../../models/canvas-map-measure.js";
import { CanvasPoint } from "../../models/canvas-point.js";
import { CanvasView } from "../../models/canvas-view.js";
import { ContentMovedEvent } from "../../models/content-moved-event.js";
import { DomType } from "../../models/dom-type.js";
import { DragGesture } from "../../models/drag-gesture.js";
import { Resources } from "../../../resources.js";
import { ButtonComponent } from "../button/button.component.js";
import { CanvasMapComponent } from "../canvas-map/canvas-map.component.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { ToolbarItemDirective } from "../toolbar/toolbar-item.directive.js";
import { ToolbarDirective } from "../toolbar/toolbar.directive.js";
import { CanvasResources } from "./canvas.resources.js";

@Component({
  selector: "nol-canvas",
  imports: [ButtonComponent, CanvasMapComponent, IconButtonComponent, ToolbarDirective, ToolbarItemDirective],
  templateUrl: "./canvas.component.html",
  styleUrl: "./canvas.component.css",
  providers: [CanvasItems],
  host: {
    "role": "region",
    "tabindex": "0",
    "[attr.aria-label]": "label()",
    "[attr.aria-roledescription]": "partResources.canvasRoleDescription",
    "[attr.aria-keyshortcuts]": "partResources.canvasKeyShortcuts",
    "[class.nol-canvas-dragging]": "isDragging()",
    "[class.nol-canvas-floating]": "isFloating()",
    "[class.nol-canvas-flush]": "isFlush()",
    "[style.background-position]": "gridPosition()",
    "[style.--nol-canvas-dot-size]": "dotSize()",
    "[style.--nol-canvas-dot-gap]": "dotGap()",
    "[style.--nol-canvas-dot-color]": "dotColor()",
    "(pointerdown)": "onPointerDown($event)",
    "(pointermove)": "onPointerMove($event)",
    "(pointerup)": "onPointerEnd($event)",
    "(pointercancel)": "onPointerEnd($event)",
    "(lostpointercapture)": "onPointerEnd($event)",
    "(focusin)": "onFocusIn($event)",
    "(keydown)": "onKeyDown($event)",
    "(mousedown)": "onMouseDown()",
    "(mouseup)": "forgetPress()"
  }
})
export class CanvasComponent {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly items: Signal<readonly HTMLElement[]> = inject(CanvasItems, { self: true }).elements;
  private readonly plane: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("plane");
  private readonly tools: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("tools");
  private readonly bar: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("bar");
  private readonly map: Signal<ElementRef<HTMLElement> | undefined> = viewChild(CanvasMapComponent, { read: ElementRef });
  private readonly mapToggle: Signal<ElementRef<HTMLElement>> = viewChild.required("mapToggle", { read: ElementRef });
  private readonly shown: WritableSignal<CanvasView> = signal(CanvasView.initial);
  private readonly size: WritableSignal<CanvasBox> = signal(new CanvasBox(0, 0, 0, 0), { equal: (a, b) => a.equals(b) });
  private readonly pointers: Map<number, CanvasPoint> = new Map<number, CanvasPoint>();
  private pressStart: CanvasPoint = new CanvasPoint(0, 0);
  private pointed: EventTarget | null = null;
  private pressed: EventTarget | null = null;
  private hasFitted: boolean = false;
  private fitted: CanvasView = CanvasView.initial;
  private wasShowingAll: boolean = false;

  protected readonly partResources: typeof CanvasResources = CanvasResources;
  protected readonly textVariant: ButtonVariant = ButtonVariant.Text;
  protected readonly isDragging: WritableSignal<boolean> = signal(false);
  protected readonly hasMapRoom: WritableSignal<boolean> = signal(true);
  protected readonly contentBox: WritableSignal<CanvasBox> = signal(new CanvasBox(0, 0, 0, 0), { equal: (a, b) => a.equals(b) });
  protected readonly itemBoxes: WritableSignal<readonly CanvasBox[]> = signal([], { equal: (a, b) => CanvasComponent.sameBoxes(a, b) });
  protected readonly transform: Signal<string> = computed(() => {
    const view = this.shown();
    return `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;
  });
  protected readonly gridPosition: Signal<string> = computed(() => `${this.shown().x}px ${this.shown().y}px`);
  protected readonly zoomText: Signal<string> = computed(() => `${Math.round(this.shown().zoom * CanvasResources.canvasPercent)}%`);
  protected readonly visibleBox: Signal<CanvasBox> = computed(() => this.shown().visible(this.size().width, this.size().height));
  protected readonly isFloating: Signal<boolean> = computed(() => this.controlsPlacement() === CanvasControlsPlacement.Floating);
  protected readonly mapLabel: Signal<string> = computed(() => this.mapShown() ? CanvasResources.canvasHideMapLabel : CanvasResources.canvasShowMapLabel);

  public readonly label = input.required<string>();
  public readonly mapShown = model<boolean>(true);
  public readonly fitAlignment = input<CanvasFitAlignment>(CanvasFitAlignment.Centre);
  public readonly dotSize = input<string>(CanvasResources.canvasDotSize);
  public readonly dotGap = input<string>(CanvasResources.canvasDotGap);
  public readonly dotColor = input<string>(CanvasResources.canvasDotColor);
  public readonly controlsPlacement = input<CanvasControlsPlacement>(CanvasControlsPlacement.Edges);
  public readonly isFlush = input<boolean>(false);
  public readonly view: Signal<CanvasView> = this.shown.asReadonly();

  public constructor() {
    const onWheel = (event: WheelEvent): void => this.onWheel(event);
    const onBlur = (): void => this.endPointers();
    this.host.addEventListener(CanvasResources.canvasWheelEvent, onWheel, { passive: false });
    window.addEventListener(Resources.blurEvent, onBlur);
    let frame: number | null = null;
    const measureOnce = (): void => {
      frame ??= requestAnimationFrame(() => {
        frame = null;
        this.measure();
      });
    };
    const observer = new ResizeObserver(measureOnce);
    const moves = new MutationObserver(measureOnce);
    inject(DestroyRef).onDestroy(() => {
      if (!Object.isNull(frame))
        cancelAnimationFrame(frame);
      observer.disconnect();
      moves.disconnect();
      this.host.removeEventListener(CanvasResources.canvasWheelEvent, onWheel);
      window.removeEventListener(Resources.blurEvent, onBlur);
    });
    afterRenderEffect(() => {
      const items = this.items();
      observer.disconnect();
      for (const element of [this.host, this.plane().nativeElement, ...items])
        observer.observe(element);
      moves.observe(this.plane().nativeElement, CanvasResources.canvasContentMoves);
    });
    afterRenderEffect({
      read: () => {
        this.shown();
        this.size();
        this.contentBox();
        const area = this.freeAreaOnScreen();
        untracked(() => this.host.dispatchEvent(new ContentMovedEvent(area, this.host)));
      }
    });
    afterRenderEffect({
      read: () => {
        this.size();
        this.contentBox();
        const map = this.map()?.nativeElement;
        const hasRoom = Object.isUndefined(map) || this.hasRoomFor(map);
        untracked(() => {
          this.hasMapRoom.set(hasRoom);
          if (!Object.isUndefined(map) && !hasRoom && map.contains(this.host.ownerDocument.activeElement))
            this.mapToggle().nativeElement.focus();
        });
      }
    });
  }

  public fit(): void {
    this.shown.set(CanvasView.fit(this.contentBox(), this.freeArea(), this.fitAlignment()));
    this.fitted = this.shown();
    this.wasShowingAll = this.showsAll();
  }

  public actualSize(): void {
    this.zoomAround(1);
  }

  public zoomIn(): void {
    this.zoomAround(this.shown().zoom * CanvasResources.canvasZoomStep);
  }

  public zoomOut(): void {
    this.zoomAround(this.shown().zoom / CanvasResources.canvasZoomStep);
  }

  public centreOn(point: CanvasPoint): void {
    const size = this.size();
    this.shown.update(t => t.centreOn(point.x, point.y, size.width, size.height));
  }

  protected toggleMap(): void {
    this.mapShown.update(t => !t);
  }

  protected moveBy(distance: CanvasPoint): void {
    this.shown.update(t => t.panBy(-distance.x * t.zoom, -distance.y * t.zoom));
  }

  protected onPointerDown(event: PointerEvent): void {
    this.pointed = event.target;
    const path = event.composedPath();
    const inside = path.slice(0, path.indexOf(this.host)).filter((t): t is Element => DomType.is(t, Element));
    if (event.button !== Resources.primaryButton || inside.some(t => t.matches(CanvasResources.canvasNoPanSelector)))
      return;
    this.pointers.set(event.pointerId, new CanvasPoint(event.clientX, event.clientY));
    this.host.setPointerCapture(event.pointerId);
    this.pressStart = new CanvasPoint(event.clientX, event.clientY);
    this.isDragging.set(this.pointers.size > 1);
  }

  protected onPointerMove(event: PointerEvent): void {
    const last = this.pointers.get(event.pointerId);
    if (Object.isUndefined(last))
      return;
    if ((event.buttons & CanvasResources.canvasPrimaryButtons) === 0) {
      this.onPointerEnd(event);
      return;
    }
    const next = new CanvasPoint(event.clientX, event.clientY);
    if (this.pointers.size > 1) {
      this.pinch(event.pointerId, last, next);
      return;
    }
    if (!this.isDragging() && !DragGesture.hasStarted(this.pressStart.x, this.pressStart.y, next.x, next.y))
      return;
    this.isDragging.set(true);
    this.pointers.set(event.pointerId, next);
    this.shown.update(t => t.panBy(next.x - last.x, next.y - last.y));
  }

  protected onPointerEnd(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
    if (this.pointers.size === 0)
      this.isDragging.set(false);
  }

  // A press focuses with its mousedown, which only a click or a tap sends, a tap's after its pointerup; a press that slides off, drags,
  // is held for its menu or is cancelled sends none. The mousedown takes its pointerdown's target, since the canvas's capture of the
  // pointer may send the mousedown itself to the canvas, and its mouseup, the next key or the focus it gives ends it.
  protected onMouseDown(): void {
    this.pressed = this.pointed;
    this.pointed = null;
  }

  protected forgetPress(): void {
    this.pressed = null;
  }

  protected onFocusIn(event: FocusEvent): void {
    const target = event.target;
    const pressed = this.pressed;
    this.pressed = null;
    if (!DomType.is(target, Element) || !this.plane().nativeElement.contains(target) || (DomType.is(pressed, Node) && target.contains(pressed)))
      return;
    const plane = this.plane().nativeElement;
    const drawn = plane.getBoundingClientRect();
    const drawnZoom = drawn.width / plane.offsetWidth;
    const view = this.shown();
    const area = this.freeArea();
    const box = target.getBoundingClientRect();
    const scale = view.zoom / drawnZoom;
    const left = view.x + (box.left - drawn.left) * scale;
    const top = view.y + (box.top - drawn.top) * scale;
    const shift = (start: number, length: number, areaStart: number, areaLength: number): number =>
      start < areaStart || length > areaLength ? areaStart - start : Math.min(0, areaStart + areaLength - start - length);
    const dx = shift(left, box.width * scale, area.left, area.width);
    const dy = shift(top, box.height * scale, area.top, area.height);
    if (Math.abs(dx) >= CanvasResources.canvasFocusSlackPixels || Math.abs(dy) >= CanvasResources.canvasFocusSlackPixels)
      this.shown.set(view.panBy(dx, dy));
    plane.style.transform = this.transform();
  }

  protected onKeyDown(event: KeyboardEvent): void {
    this.pressed = null;
    if (event.target !== this.host || event.ctrlKey || event.altKey || event.metaKey)
      return;
    const step = CanvasResources.canvasKeyStepRem * this.rootSize();
    const pans: Readonly<Record<string, CanvasPoint>> = {
      [CanvasResources.canvasLeftKey]: new CanvasPoint(step, 0),
      [CanvasResources.canvasRightKey]: new CanvasPoint(-step, 0),
      [Resources.arrowUpKey]: new CanvasPoint(0, step),
      [Resources.arrowDownKey]: new CanvasPoint(0, -step)
    };
    const pan = pans[event.key];
    if (!Object.isUndefined(pan))
      this.shown.update(t => t.panBy(pan.x, pan.y));
    else if (CanvasResources.canvasZoomInKeys.includes(event.key))
      this.zoomIn();
    else if (CanvasResources.canvasZoomOutKeys.includes(event.key))
      this.zoomOut();
    else if (event.key === CanvasResources.canvasFitKey)
      this.fit();
    else
      return;
    event.preventDefault();
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();
    const rect = this.host.getBoundingClientRect();
    const dy = CanvasView.wheelPixels(event.deltaY, event.deltaMode, rect.height);
    if (event.ctrlKey || event.metaKey) {
      this.shown.update(t => t.zoomAt(t.zoom * CanvasView.wheelZoomFactor(dy), event.clientX - rect.left, event.clientY - rect.top));
      return;
    }
    const dx = CanvasView.wheelPixels(event.deltaX, event.deltaMode, rect.width);
    const isSideways = event.shiftKey && dx === 0;
    this.shown.update(t => isSideways ? t.panBy(-dy, 0) : t.panBy(-dx, -dy));
  }

  private pinch(pointerId: number, last: CanvasPoint, next: CanvasPoint): void {
    const others = [...this.pointers].filter(t => t[0] !== pointerId).map(t => t[1]);
    this.pointers.set(pointerId, next);
    const rect = this.host.getBoundingClientRect();
    for (const other of others.slice(0, 1)) {
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      this.shown.update(t => t.zoomAt(t.zoom * after / Math.max(before, 1), (next.x + other.x) / 2 - rect.left, (next.y + other.y) / 2 - rect.top));
    }
  }

  private endPointers(): void {
    this.pointers.clear();
    this.isDragging.set(false);
  }

  private freeArea(): CanvasBox {
    const shown = this.map()?.nativeElement;
    return this.freeAreaWith(Object.isUndefined(shown) || !this.hasRoomFor(shown) ? undefined : shown);
  }

  // The free area ends an inset above the map as it is drawn, whose height follows the content's proportions and the room the canvas gives its width,
  // at a whole pixel, as the area's other edges are.
  private freeAreaWith(map: HTMLElement | undefined): CanvasBox {
    const size = this.size();
    const tools = this.tools().nativeElement;
    if (this.isFloating()) {
      const inset = Number.parseFloat(getComputedStyle(tools).bottom);
      const bottom = Object.isUndefined(map) ? tools.offsetTop + this.bar().nativeElement.offsetTop - inset
        : this.drawnMapTop(map, CanvasComponent.paddingWidthOf(tools)) - inset;

      return new CanvasBox(inset, inset, size.width - inset * 2, bottom - inset);
    }
    const inset = tools.offsetTop;
    const top = inset + tools.offsetHeight + inset;
    const bottom = Object.isUndefined(map) ? size.height - inset : this.drawnMapTop(map, CanvasComponent.paddingWidthOf(this.host) - inset * 2) - inset;

    return new CanvasBox(inset, top, size.width - inset * 2, bottom - top);
  }

  // The top of the map, from the canvas's padding edge, as drawn for the current content, which it may not have drawn yet: its bottom stays where it
  // is, and its width is the width its drawing wants, cut to the room it has.
  private drawnMapTop(map: HTMLElement, room: number): number {
    const ratio = CanvasMapMeasure.ratioOf(this.contentBox());
    const borders = map.offsetWidth - map.clientWidth;
    const height = Math.min(CanvasMapMeasure.widthRemOf(ratio) * this.rootSize(), room - borders) / ratio + borders;
    const bottom = map.getBoundingClientRect().bottom - this.host.getBoundingClientRect().top - this.host.clientTop;

    return Math.floor(bottom - height);
  }

  // The width of an element's padding box, unrounded, as the map's max-width resolves against it; clientWidth rounds it to a whole pixel.
  private static paddingWidthOf(element: HTMLElement): number {
    const style = getComputedStyle(element);

    return element.getBoundingClientRect().width - Number.parseFloat(style.borderLeftWidth) - Number.parseFloat(style.borderRightWidth);
  }

  // The map gives way, hiding, and Fit treats it as absent, where it leaves Fit no room to keep the content clear of the controls even at the
  // smallest zoom: on a canvas too short for both, as at its minimum height. A floating map also hides where its top would pass the canvas's
  // top inset.
  private hasRoomFor(map: HTMLElement): boolean {
    const tools = this.tools().nativeElement;
    if (this.isFloating() && tools.offsetTop + map.offsetTop < this.host.clientHeight - tools.offsetTop - tools.offsetHeight)
      return false;
    const area = this.freeAreaWith(map);
    return area.height > 0 && this.contentBox().height * CanvasView.minimumZoom <= area.height;
  }

  private freeAreaOnScreen(): DOMRectReadOnly {
    const area = this.freeArea();
    const at = this.host.getBoundingClientRect();
    return new DOMRectReadOnly(at.left + this.host.clientLeft + area.left, at.top + this.host.clientTop + area.top, area.width, area.height);
  }

  private zoomAround(zoom: number): void {
    const size = this.size();
    this.shown.update(t => t.zoomAt(zoom, size.width / 2, size.height / 2));
  }

  private rootSize(): number {
    return Number.parseFloat(getComputedStyle(this.host.ownerDocument.documentElement).fontSize);
  }

  private static sameBoxes(a: readonly CanvasBox[], b: readonly CanvasBox[]): boolean {
    return a.length === b.length && a.every((t, i) => b.slice(i, i + 1).every(u => u.equals(t)));
  }

  private measure(): void {
    const plane = this.plane().nativeElement;
    const base = plane.getBoundingClientRect();
    const zoom = new DOMMatrixReadOnly(getComputedStyle(plane).transform).a;
    const size = new CanvasBox(0, 0, this.host.clientWidth, this.host.clientHeight);
    const isResized = !size.equals(this.size());
    this.size.set(size);
    this.contentBox.set(new CanvasBox(0, 0, plane.offsetWidth, plane.offsetHeight));
    const boxes = this.items().filter(t => plane.contains(t)).map(t => {
      const box = t.getBoundingClientRect();
      return new CanvasBox((box.left - base.left) / zoom, (box.top - base.top) / zoom, box.width / zoom, box.height / zoom);
    });
    this.itemBoxes.set(boxes);
    if (size.width === 0 || size.height === 0 || boxes.length === 0)
      return;
    if (this.shown() === this.fitted && (!this.hasFitted || isResized && this.wasShowingAll && !this.showsAll()))
      this.fit();
    else
      this.wasShowingAll = this.showsAll();
    this.hasFitted = true;
  }

  private showsAll(): boolean {
    const area = this.freeArea();
    const slack = CanvasResources.canvasRefitSlack;
    return new CanvasBox(area.left - slack, area.top - slack, area.width + slack * 2, area.height + slack * 2).contains(this.shown().toScreen(this.contentBox()));
  }
}
