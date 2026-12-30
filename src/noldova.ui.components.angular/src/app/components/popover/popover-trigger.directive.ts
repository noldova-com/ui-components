/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { FocusMonitor } from "@angular/cdk/a11y";
import { DOCUMENT } from "@angular/common";
import { TemplatePortal } from "@angular/cdk/portal";
import {
  DestroyRef, Directive, ElementRef, Injector, type Signal, type TemplateRef, ViewContainerRef, type WritableSignal, afterNextRender, forwardRef, inject, input, output, signal
} from "@angular/core";

import "@noldova/context.core";

import { OverlayAlignment } from "../../enums/overlay-alignment.js";
import { OverlayLayerUse } from "../../enums/overlay-layer-use.js";
import { PopoverOpening } from "../../enums/popover-opening.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import { ComposingKey } from "../../models/composing-key.js";
import { DomNode } from "../../models/dom-node.js";
import { DomType } from "../../models/dom-type.js";
import { KeyboardStops } from "../../models/keyboard-stops.js";
import { OverlayAnchoring } from "../../models/overlay-anchoring.js";
import { OverlayLayerTokens } from "../../models/overlay-layer-tokens.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { PointerGraceArea } from "../../models/pointer-grace-area.js";
import { TooltipTokens } from "../../models/tooltip-tokens.js";
import { AnchoredOverlay } from "../../services/anchored-overlay.js";
import { HoverPopoverTracker } from "../../services/hover-popover-tracker.js";
import { OverlayBoundsService } from "../../services/overlay-bounds.service.js";
import type { OverlayLayers } from "../../services/overlay-layers.js";
import { OverlayOriginsService } from "../../services/overlay-origins.service.js";
import { PanePresses } from "../../services/pane-presses.js";
import { TooltipPace } from "../../services/tooltip-pace.js";
import { WindowPlaces } from "../../services/window-places.js";
import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";
import { TooltipDirectiveResources } from "../tooltip/tooltip-directive.resources.js";
import { PopoverTriggerResources } from "./popover-trigger.resources.js";

@Directive({
  selector: "[nolPopoverTrigger]",
  exportAs: "nolPopoverTrigger",
  host: {
    "aria-haspopup": "dialog",
    "[attr.aria-expanded]": "isOpen()",
    "(pointerdown)": "notePointer($event)",
    "(pointercancel)": "forgetPointer()",
    "(keydown)": "pressKey($event)",
    "(click)": "press()",
    "(pointerenter)": "enter($event)",
    "(pointerleave)": "leaveTrigger($event)",
    "(focusout)": "leaveFocus($event)"
  },
  providers: [{ provide: TooltipTokens.popupTriggers, useExisting: forwardRef(() => PopoverTriggerDirective), multi: true }]
})
export class PopoverTriggerDirective {
  private readonly injector: Injector = inject(Injector);
  private readonly viewContainer: ViewContainerRef = inject(ViewContainerRef);
  private readonly bounds: OverlayBoundsService = inject(OverlayBoundsService);
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document: Document = inject(DOCUMENT);
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly popovers: HoverPopoverTracker = inject(HoverPopoverTracker);
  private readonly origins: OverlayOriginsService = inject(OverlayOriginsService);
  private readonly pace: TooltipPace = inject(TooltipPace);
  private readonly focus: FocusMonitor = inject(FocusMonitor);
  private readonly layers: OverlayLayers | null = inject(OverlayLayerTokens.layers);
  private readonly places: WindowPlaces = new WindowPlaces(this.layers);
  private readonly open: WritableSignal<boolean> = signal(false);
  private overlay: AnchoredOverlay | null = null;
  private presses: PanePresses | null = null;
  private pointerType: string = String.empty;
  private isHeldByFocus: boolean = false;
  private isPinned: boolean = false;
  private keepsFocus: boolean = false;
  private cancelShow: (() => void) | null = null;
  private cancelHide: (() => void) | null = null;
  private stopGrace: (() => void) | null = null;

  public readonly template = input.required<TemplateRef<unknown>>({ alias: "nolPopoverTrigger" });
  public readonly side = input<OverlaySide>(OverlaySide.above, { alias: "nolPopoverSide" });
  public readonly alignment = input<OverlayAlignment>(OverlayAlignment.End, { alias: "nolPopoverAlignment" });
  public readonly openOn = input<PopoverOpening>(PopoverOpening.Click, { alias: "nolPopoverOpenOn" });
  public readonly pins = input<boolean>(false, { alias: "nolPopoverPins" });
  public readonly opened = output<void>();
  public readonly isOpen: Signal<boolean> = this.open.asReadonly();

  public constructor() {
    const subscription = this.focus.monitor(this.host).subscribe(origin => {
      if (origin === DomResources.keyboardFocusOrigin && this.opensOnHover)
        this.show(false, true);
    });
    inject(DestroyRef).onDestroy(() => {
      subscription.unsubscribe();
      this.focus.stopMonitoring(this.host);
      this.close();
    });
  }

  public toggle(): void {
    if (this.open())
      this.close();
    else
      this.show(true, false);
  }

  public openWithoutFocus(): void {
    if (this.open())
      return;
    this.keepsFocus = true;
    this.show(false, false);
  }

  public close(): void {
    if (this.open() && this.opensOnHover)
      this.pace.close();
    this.dismiss();
  }

  protected notePointer(event: PointerEvent): void {
    this.pointerType = event.pointerType;
  }

  protected forgetPointer(): void {
    this.pointerType = String.empty;
  }

  protected pressKey(event: KeyboardEvent): void {
    const opens = event.key === Resources.spaceKey || (event.key === Resources.enterKey && !this.host.matches(PopoverTriggerResources.linkSelector));
    if (!this.opensOnHover || event.target !== this.host || !opens)
      return;
    event.preventDefault();
    this.show(true, true);
  }

  protected press(): void {
    const isTap = this.pointerType === PopoverTriggerResources.touchPointerType;
    this.pointerType = String.empty;
    if (!this.opensOnHover || isTap)
      this.toggle();
    else if (this.pinsOnClick)
      this.togglePin();
  }

  protected enter(event: PointerEvent): void {
    if (!this.opensOnHover || event.pointerType === PopoverTriggerResources.touchPointerType)
      return;
    this.cancelPending();
    if (!this.open())
      this.cancelShow = this.timeSource.after(() => this.show(false, false), this.pace.delayFor(false));
  }

  protected leaveTrigger(event: PointerEvent): void {
    if (!this.opensOnHover || event.pointerType === PopoverTriggerResources.touchPointerType)
      return;
    if (Object.isNull(this.overlay))
      this.cancelPending();
    else if (!this.isHeldByFocus && !this.isPinned)
      this.leave(event, this.overlay, true);
  }

  protected leaveFocus(event: FocusEvent): void {
    const pane = this.overlay;
    if (!this.isHeldByFocus || this.isPinned || Object.isNull(pane))
      return;
    const target = event.relatedTarget;
    if (!(DomType.is(target, Element) && this.origins.leadsTo(target, [this.host, pane.element])))
      this.close();
  }

  private get opensOnHover(): boolean {
    return this.openOn() === PopoverOpening.Hover;
  }

  private get pinsOnClick(): boolean {
    return this.opensOnHover && this.pins() && !this.host.matches(PopoverTriggerResources.linkSelector);
  }

  private dismiss(): void {
    this.cancelPending();
    const hadFocus = !Object.isNull(this.overlay) && !Object.isNull(DomNode.focusedIn(this.overlay.element));
    this.isHeldByFocus = false;
    this.isPinned = false;
    this.keepsFocus = false;
    this.open.set(false);
    this.presses?.dispose();
    this.presses = null;
    if (!Object.isNull(this.overlay)) {
      this.popovers.release(this.overlay.element);
      this.overlay.dispose();
    }
    this.overlay = null;
    if (hadFocus)
      this.focus.focusVia(this.host, PopoverTriggerResources.returnedFocusOrigin);
  }

  private togglePin(): void {
    if (this.isPinned) {
      this.close();
      return;
    }
    this.isPinned = true;
    this.show(true, false);
  }

  private show(movesFocus: boolean, byFocus: boolean): void {
    this.cancelPending();
    this.isHeldByFocus ||= byFocus;
    const overlay = this.overlay ?? this.openOverlay(movesFocus ? OverlayLayerUse.TakingFocus : OverlayLayerUse.KeepingFocus);
    if (movesFocus) {
      overlay.takeFocus();
      afterNextRender(() => {
        if (overlay.isOpen)
          overlay.element.querySelector<HTMLElement>(`.${PopoverTriggerResources.popoverClass}`)?.focus();
      }, { injector: this.injector });
    }
  }

  private openOverlay(layerUse: OverlayLayerUse): AnchoredOverlay {
    const overlay = new AnchoredOverlay(this.injector, PopoverTriggerResources.popoverPaneClass, layerUse);
    overlay.outsidePointerEvents.subscribe(event => {
      if (!(DomType.is(event.target, Node) && this.host.contains(event.target)))
        this.close();
    });
    overlay.keydownEvents.subscribe(event => this.closeFromKeyboard(event, overlay.element));
    overlay.originLost.subscribe(() => this.close());
    overlay.element.addEventListener(DomResources.pointerLeaveEvent, event => {
      if (this.opensOnHover && !this.isHeldByFocus && !this.isPinned && event.pointerType !== PopoverTriggerResources.touchPointerType)
        this.leave(event, overlay, false);
    });
    this.takeFocusFromPresses(overlay);
    overlay.element.addEventListener(PopoverTriggerResources.focusOutEvent, event => this.leaveFocus(event));
    overlay.element.addEventListener(Resources.clickEvent, event => {
      if (this.pinsOnClick && this.overlay === overlay && PopoverTriggerDirective.isMouseClick(event)) {
        this.cancelPending();
        this.isPinned = true;
      }
    });
    this.overlay = overlay;
    this.open.set(true);
    overlay.openTemplate(new TemplatePortal(this.template(), this.viewContainer), this.host, new OverlayAnchoring(this.side(), this.alignment(), this.bounds.gap));
    if (this.opensOnHover) {
      this.popovers.dismissOthers(this.host);
      this.popovers.track(overlay.element, this.host, () => {
        // Replacing a card must not shorten the wait on the next trigger crossed on the way to this one.
        if (!this.isPinned && !this.isHeldByFocus)
          this.dismiss();
      });
    }
    this.opened.emit();
    return overlay;
  }

  // The app's layer gives the keyboard back to the page after a press in a popover that keeps the focus there, so one that put the focus on a part
  // of it takes the keyboard, once its click has come too: the popover changes its place in the layer for it.
  private takeFocusFromPresses(overlay: AnchoredOverlay): void {
    if (Object.isNull(this.layers))
      return;
    this.presses = new PanePresses(overlay.element, this.timeSource, () => {
      if (!Object.isNull(DomNode.focusedIn(overlay.element)))
        overlay.takeFocus();
    });
  }

  private closeFromKeyboard(event: KeyboardEvent, pane: HTMLElement): void {
    if (event.defaultPrevented || ComposingKey.isComposing(event) || (event.key !== DomResources.escapeKey && !(event.key === Resources.tabKey && PopoverTriggerDirective.isLeaving(event, pane))))
      return;
    event.preventDefault();
    const wasPinned = this.isPinned;
    const keptFocus = this.keepsFocus;
    this.close();
    if (!this.opensOnHover && !keptFocus)
      this.host.focus();
    else if (wasPinned)
      this.focus.focusVia(this.host, PopoverTriggerResources.returnedFocusOrigin);
  }

  private leave(event: PointerEvent, overlay: AnchoredOverlay, isFromTrigger: boolean): void {
    const target = event.relatedTarget;
    const toward = isFromTrigger ? overlay.element : this.host;
    if (DomType.is(target, Node) && toward.contains(target))
      return;
    const boxes = overlay.placedBoxes;
    const crosses = WindowPlaces.crosses(event, overlay.element, this.host);
    if (!(crosses || DomType.is(target, Node)) || Object.isNull(boxes)) {
      this.scheduleHide();
      return;
    }
    const point = this.places.pointOf(event);
    const area = isFromTrigger ? new PointerGraceArea(point, boxes.origin, boxes.pane) : new PointerGraceArea(point, boxes.pane, boxes.origin);
    if (!area.contains(point)) {
      this.scheduleHide();
      return;
    }
    this.cancelPending();
    // It may as well have left the window, which no later move would tell.
    if (crosses)
      this.cancelHide = this.timeSource.after(() => this.close(), WindowPlaces.handoverTime);
    const move = (moved: PointerEvent): void => {
      if (DomType.is(moved.target, Node) && toward.contains(moved.target))
        this.cancelPending();
      else if (!area.contains(this.places.pointOf(moved)))
        this.scheduleHide();
      else
        this.endHandover();
    };
    this.document.addEventListener(DomResources.pointermoveEvent, move, { capture: true, passive: true });
    this.stopGrace = () => this.document.removeEventListener(DomResources.pointermoveEvent, move, { capture: true });
  }

  private scheduleHide(): void {
    this.cancelPending();
    this.cancelHide = this.timeSource.after(() => this.close(), TooltipDirectiveResources.tooltipHideDelay);
  }

  // A move heard in the gap says that the pointer is still over one of the windows.
  private endHandover(): void {
    this.cancelHide?.();
    this.cancelHide = null;
  }

  private cancelPending(): void {
    this.cancelShow?.();
    this.endHandover();
    this.stopGrace?.();
    this.cancelShow = null;
    this.stopGrace = null;
  }

  private static isMouseClick(event: Event): boolean {
    return DomType.is(event, PointerEvent) && !String.isNullOrEmpty(event.pointerType) && event.pointerType !== PopoverTriggerResources.touchPointerType;
  }

  private static isLeaving(event: KeyboardEvent, pane: HTMLElement): boolean {
    const focused = pane.querySelector(":focus");
    if (Object.isNull(focused))
      return false;
    const toward = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
    return ![...pane.querySelectorAll<HTMLElement>(Resources.focusableSelector)]
      .some(t => KeyboardStops.has(t, focused) && (focused.compareDocumentPosition(t) & toward) !== 0);
  }
}
