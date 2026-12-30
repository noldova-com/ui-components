/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { FocusMonitor } from "@angular/cdk/a11y";
import { DOCUMENT } from "@angular/common";
import { ComponentPortal } from "@angular/cdk/portal";
import { type ComponentRef, Component, DestroyRef, ElementRef, Injector, type Signal, computed, effect, inject, input, output } from "@angular/core";

import "@noldova/context.core";

import { OverlayAlignment } from "../../enums/overlay-alignment.js";
import { OverlayLayerUse } from "../../enums/overlay-layer-use.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import type { IWindowFocus } from "../../interfaces/i-window-focus.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import { DocumentTokens } from "../../models/document-tokens.js";
import { DomNode } from "../../models/dom-node.js";
import { DomType } from "../../models/dom-type.js";
import type { LinkMenuEvent } from "../../models/link-menu-event.js";
import type { LinkOpenEvent } from "../../models/link-open-event.js";
import type { LinkReference } from "../../models/link-reference.js";
import type { LinkReferenceState } from "../../models/link-reference-state.js";
import { OverlayAnchoring } from "../../models/overlay-anchoring.js";
import { OverlayLayerTokens } from "../../models/overlay-layer-tokens.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { PointerGraceArea } from "../../models/pointer-grace-area.js";
import { TooltipTokens } from "../../models/tooltip-tokens.js";
import { AnchoredOverlay } from "../../services/anchored-overlay.js";
import { OverlayBoundsService } from "../../services/overlay-bounds.service.js";
import { WindowPlaces } from "../../services/window-places.js";
import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";
import { LinkReferenceCardComponent } from "./link-reference-card.component.js";
import { LinkReferenceChipResources } from "./link-reference-chip.resources.js";
import { LinkReferenceImageComponent } from "./link-reference-image.component.js";

@Component({
  selector: "a[nol-link-reference-chip]",
  imports: [LinkReferenceImageComponent],
  templateUrl: "./link-reference-chip.component.html",
  styleUrl: "./link-reference-chip.component.css",
  host: {
    "class": "nol-link-reference-chip",
    "[class.nol-link-reference-chip-inline]": "isInline()",
    "[style.--nol-link-reference-state]": "stateColor()",
    "(pointerenter)": "scheduleShow()",
    "(pointerleave)": "leaveChip($event)",
    "(pointerdown)": "hide()",
    "(focusout)": "leaveFocus($event)",
    "(keydown)": "enterCard($event)"
  }
})
export class LinkReferenceChipComponent {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector: Injector = inject(Injector);
  private readonly bounds: OverlayBoundsService = inject(OverlayBoundsService);
  private readonly document: Document = inject(DOCUMENT);
  private readonly windowFocus: IWindowFocus = inject(DocumentTokens.windowFocus);
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly restDelay: number = inject(TooltipTokens.restDelay);
  private readonly places: WindowPlaces = new WindowPlaces(inject(OverlayLayerTokens.layers));
  private overlay: AnchoredOverlay | null = null;
  private card: ComponentRef<LinkReferenceCardComponent> | null = null;
  private cancelShow: (() => void) | null = null;
  private cancelHide: (() => void) | null = null;
  private stopGrace: (() => void) | null = null;
  private readonly focus: FocusMonitor = inject(FocusMonitor);

  protected readonly stateColor: Signal<string | null> = computed(() => {
    const state = this.reference().state;
    return Object.isNull(state) ? null : Resources.formatLightDark(state.light.color, state.dark.color);
  });
  protected readonly text: Signal<string> = computed(() => {
    const { reference, title } = this.reference();
    return Object.isNull(title) ? reference : `${reference}${Resources.linkReferenceSeparator}${title}`;
  });

  public readonly reference = input.required<LinkReference>();
  public readonly isInline = input<boolean>(false);
  public readonly linkActivate = output<LinkOpenEvent>();
  public readonly linkMenu = output<LinkMenuEvent>();

  public constructor() {
    const focus = this.focus;
    const dismissOnEscape = (event: KeyboardEvent): void => {
      if (event.key !== DomResources.escapeKey || !this.isShown)
        return;
      event.preventDefault();
      this.hide();
    };
    this.document.addEventListener(DomResources.keydownEvent, dismissOnEscape, { capture: true });
    const subscription = focus.monitor(this.host).subscribe(origin => {
      if (origin === DomResources.keyboardFocusOrigin)
        this.show();
    });
    effect(() => {
      const reference = this.reference();
      if (Object.isNull(reference.state))
        this.hide();
      else
        this.setCard(reference, reference.state);
    });
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener(DomResources.keydownEvent, dismissOnEscape, { capture: true });
      subscription.unsubscribe();
      focus.stopMonitoring(this.host);
      this.cancelPending();
      this.overlay?.dispose();
    });
  }

  public get isShown(): boolean {
    return this.overlay?.isOpen ?? false;
  }

  public show(): void {
    this.cancelPending();
    const reference = this.reference();
    if (this.isShown || Object.isNull(reference.state) || !reference.hasCard)
      return;
    const overlay = this.overlay ?? this.createOverlay();
    this.card = overlay.openComponent(new ComponentPortal(LinkReferenceCardComponent), this.host, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, this.bounds.gap));
    this.card.instance.linkActivate.subscribe(open => {
      this.hide();
      this.linkActivate.emit(open);
    });
    this.card.instance.linkMenu.subscribe(menu => this.linkMenu.emit(menu));
    this.setCard(reference, reference.state);
    this.card.changeDetectorRef.detectChanges();
    overlay.reposition();
  }

  public hide(): void {
    this.cancelPending();
    const hadFocus = this.hasFocusInCard();
    this.overlay?.close();
    if (hadFocus)
      this.focus.focusVia(this.host, Resources.programFocusOrigin, { preventScroll: true });
  }

  protected scheduleShow(): void {
    this.cancelPending();
    this.cancelShow = this.timeSource.after(() => this.show(), this.restDelay);
  }

  protected enterCard(event: KeyboardEvent): void {
    const first = this.linkElements().at(0);
    if (event.key !== Resources.tabKey || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || Object.isUndefined(first))
      return;
    event.preventDefault();
    this.overlay?.takeFocus();
    this.focus.focusVia(first, DomResources.keyboardFocusOrigin);
  }

  protected leaveFocus(event: FocusEvent): void {
    const target = event.relatedTarget;
    if (!DomType.is(target, Node) || this.overlay?.element.contains(target) !== true)
      this.hide();
  }

  protected leaveChip(event: PointerEvent): void {
    if (this.hasFocusInCard())
      return;
    if (Object.isNull(this.overlay) || !this.overlay.isOpen)
      this.hide();
    else
      this.leave(event, this.host, this.overlay.element);
  }

  private setCard(reference: LinkReference, state: LinkReferenceState): void {
    this.card?.setInput(LinkReferenceChipResources.linkReferenceInput, reference);
    this.card?.setInput(LinkReferenceChipResources.linkReferenceStateInput, state);
  }

  private linkElements(): readonly HTMLElement[] {
    const overlay = this.overlay;
    return Object.isNull(overlay) || !overlay.isOpen ? [] : [...overlay.element.querySelectorAll<HTMLElement>(LinkReferenceChipResources.linkReferenceLinkSelector)];
  }

  private hasFocusInCard(): boolean {
    const overlay = this.overlay;
    return !Object.isNull(overlay) && overlay.isOpen && !Object.isNull(DomNode.focusedIn(overlay.element));
  }

  private keepFocusRoute(overlay: AnchoredOverlay): void {
    overlay.element.addEventListener(DomResources.keydownEvent, event => {
      if (event.key !== Resources.tabKey || event.altKey || event.ctrlKey || event.metaKey)
        return;
      const links = this.linkElements();
      const index = links.findIndex(t => t === DomNode.focusedIn(overlay.element));
      if (event.shiftKey ? index > 0 : index < links.length - 1)
        return;
      // The page has the keyboard again only once the layer shows no card that took it.
      if (overlay.element.ownerDocument !== this.host.ownerDocument) {
        event.preventDefault();
        this.hide();
      }
      else if (event.shiftKey) {
        event.preventDefault();
        this.focus.focusVia(this.host, DomResources.keyboardFocusOrigin);
      }
      else
        this.focus.focusVia(this.host, Resources.programFocusOrigin);
    });
    overlay.element.addEventListener(LinkReferenceChipResources.focusoutEvent, event => {
      const target = event.relatedTarget;
      if (!this.windowFocus.hasFocus())
        return;
      if (!DomType.is(target, Node) || (!overlay.element.contains(target) && !this.host.contains(target)))
        this.hide();
    });
  }

  private createOverlay(): AnchoredOverlay {
    const overlay = new AnchoredOverlay(this.injector, LinkReferenceChipResources.linkReferenceCardPaneClass, OverlayLayerUse.KeepingFocus);
    overlay.element.addEventListener(DomResources.pointerLeaveEvent, event => {
      if (!this.hasFocusInCard())
        this.leave(event, overlay.element, this.host);
    });
    this.keepFocusRoute(overlay);
    overlay.detachments.subscribe(() => this.card = null);
    overlay.originLost.subscribe(() => this.hide());
    this.overlay = overlay;
    return overlay;
  }

  private leave(event: PointerEvent, from: HTMLElement, toward: HTMLElement): void {
    const target = event.relatedTarget;
    if (DomType.is(target, Node) && toward.contains(target))
      return;
    const point = this.places.pointOf(event);
    const area = new PointerGraceArea(point, this.places.boxOf(from), this.places.boxOf(toward));
    const crosses = WindowPlaces.crosses(event, from, toward);
    if (!(crosses || DomType.is(target, Node)) || !area.contains(point)) {
      this.hide();
      return;
    }
    this.cancelPending();
    // It may as well have left the window, which no later move would tell.
    if (crosses)
      this.cancelHide = this.timeSource.after(() => this.hide(), WindowPlaces.handoverTime);
    const move = (moved: PointerEvent): void => {
      if (DomType.is(moved.target, Node) && toward.contains(moved.target))
        this.cancelPending();
      else if (!area.contains(this.places.pointOf(moved)))
        this.hide();
      else
        this.endHandover();
    };
    this.document.addEventListener(DomResources.pointermoveEvent, move, { capture: true, passive: true });
    this.stopGrace = () => this.document.removeEventListener(DomResources.pointermoveEvent, move, { capture: true });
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
}
