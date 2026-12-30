/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { FocusMonitor, InputModalityDetector } from "@angular/cdk/a11y";
import { Dialog, type DialogRef } from "@angular/cdk/dialog";
import { OverlayContainer, type OverlayRef } from "@angular/cdk/overlay";
import type { ComponentType } from "@angular/cdk/portal";
import { DOCUMENT, Injectable, Injector, afterNextRender, inject } from "@angular/core";

import { DialogServiceResources } from "./dialog-service.resources.js";
import { OverlayLayerUse } from "../enums/overlay-layer-use.js";
import type { ITimeSource } from "../interfaces/i-time-source.js";
import { ClockTokens } from "../models/clock-tokens.js";
import { DialogTokens } from "../models/dialog-tokens.js";
import { DomNode } from "../models/dom-node.js";
import { DomType } from "../models/dom-type.js";
import { OverlayLayerTokens } from "../models/overlay-layer-tokens.js";
import { LayeredDialog } from "./layered-dialog.js";
import type { OverlayLayers } from "./overlay-layers.js";
import { OverlayOriginsService } from "./overlay-origins.service.js";
import { Resources } from "../../resources.js";

@Injectable({ providedIn: "root" })
export class DialogService {
  private static count: number = 0;

  private readonly dialog: Dialog = inject(Dialog);
  private readonly overlays: OverlayContainer = inject(OverlayContainer);
  private readonly focus: FocusMonitor = inject(FocusMonitor);
  private readonly modality: InputModalityDetector = inject(InputModalityDetector);
  private readonly document: Document = inject(DOCUMENT);
  private readonly injector: Injector = inject(Injector);
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly origins: OverlayOriginsService = inject(OverlayOriginsService);
  private readonly layers: OverlayLayers | null = inject(OverlayLayerTokens.layers);
  private readonly returns: WeakMap<Element, readonly Element[]> = new WeakMap();
  private readonly layered: WeakMap<object, LayeredDialog> = new WeakMap();
  private background: readonly Element[] = [];
  private layerFrame: Element | null = null;

  public get isOpen(): boolean {
    return this.dialog.openDialogs.length > 0;
  }

  public isTopmost<T>(dialog: DialogRef<unknown, T>): boolean {
    return this.dialog.openDialogs.at(-1) === dialog;
  }

  public open<T>(component: ComponentType<T>, initialFocus: string = DialogServiceResources.dialogCloseSelector, returnFocus: HTMLElement | null = null,
    layerUse: OverlayLayerUse.Never | OverlayLayerUse.TakingFocus = OverlayLayerUse.TakingFocus): DialogRef<unknown, T> {
    const titleId = `${DialogServiceResources.dialogTitleIdPrefix}${DialogService.count++}`;
    const opener = Object.isNull(this.layers) ? this.document.activeElement : this.layers.focused();
    const returns = this.findReturns(opener, returnFocus);
    const byKey = this.modality.mostRecentModality === Resources.keyboardModality;
    const earlier = [...this.dialog.openDialogs];
    const container = this.overlays.getContainerElement();
    let shown = "";
    const reference = this.dialog.open<unknown, unknown, T>(component, {
      ariaLabelledBy: titleId,
      ariaModal: true,
      autoFocus: false,
      restoreFocus: false,
      disableClose: true,
      hasBackdrop: true,
      backdropClass: DialogServiceResources.dialogBackdropClass,
      panelClass: DialogServiceResources.dialogPaneClass,
      maxWidth: DialogServiceResources.noLimit,
      providers: [{ provide: DialogTokens.titleId, useValue: titleId }],
      closePredicate: () => {
        shown = getComputedStyle(backdrop).opacity;
        return true;
      }
    });
    const backdrop = reference.overlayRef.backdropElement as HTMLElement;
    const layered = this.layer(reference.overlayRef, layerUse, earlier.at(-1)?.overlayRef.overlayElement ?? opener);
    this.returns.set(reference.overlayRef.overlayElement, returns);
    backdrop.addEventListener(Resources.mousedownEvent, event => event.preventDefault());
    if (this.dialog.openDialogs.length === 1)
      this.makeBackgroundInert();
    if (!Object.isNull(layered)) {
      this.layered.set(reference, layered);
      this.keepFocusOnPress(reference.overlayRef, backdrop, layered);
      this.freeLayer();
      afterNextRender({ read: () => this.unhideLayer() }, { injector: this.injector });
    }
    const options: FocusOptions & { focusVisible: boolean } = { focusVisible: byKey };
    const focusFirst = (): void => {
      const first = reference.overlayRef.overlayElement.querySelector<HTMLElement>(initialFocus);
      if (!Object.isNull(first))
        this.focus.focusVia(first, Resources.programFocusOrigin, options);
    };
    // The CDK looks for the focus in the page alone, so with the dialog in the layer it focuses the dialog itself in the same render.
    const firstFocus = afterNextRender(Object.isNullOrUndefined(layered?.layer) ? { mixedReadWrite: focusFirst } : { read: focusFirst }, { injector: this.injector });
    reference.closed.subscribe(() => {
      firstFocus.destroy();
      this.liftInert();
      const layer = layered?.layer ?? null;
      const focused = (layer ?? this.document).activeElement;
      layered?.close();
      this.returnFocus(focused, returns);
      if (this.dialog.openDialogs.every(t => earlier.includes(t)))
        this.fadeOut(container, backdrop, shown, !Object.isNull(layer));
    });
    return reference;
  }

  private layer(overlay: OverlayRef, layerUse: OverlayLayerUse.Never | OverlayLayerUse.TakingFocus, origin: Element | null): LayeredDialog | null {
    return Object.isNull(this.layers) ? null : new LayeredDialog(this.layers, overlay, layerUse, origin, this.injector, () => this.freeLayer());
  }

  // The CDK looks for the focus in the page alone, so a press on the ground would take it from what has it in the layer's dialog.
  private keepFocusOnPress(overlay: OverlayRef, backdrop: HTMLElement, layered: LayeredDialog): void {
    backdrop.addEventListener(Resources.clickEvent, event => {
      if (!Object.isNull(layered.layer) && !Object.isNull(DomNode.focusedIn(overlay.overlayElement)))
        event.stopImmediatePropagation();
    }, { capture: true });
  }

  private fadeOut(container: HTMLElement, backdrop: HTMLElement, shown: string, wasInLayer: boolean): void {
    if (!container.isConnected)
      return;
    // The layer takes every press in the window while it shows anything, so the ground fades there only over a dialog that is still in it.
    const lower = this.dialog.openDialogs.map(t => this.layered.get(t)?.root).findLast(t => !Object.isNullOrUndefined(t));
    // A fade in the page would leave out what the layer covered, which gets bright at once, so the whole ground goes at once.
    if (wasInLayer && Object.isNullOrUndefined(lower))
      return;
    const host = this.document.createElement(DialogServiceResources.backdropHostTag);
    host.classList.add(DialogServiceResources.overlayPopoverClass);
    backdrop.style.pointerEvents = DialogServiceResources.noPointerEvents;
    backdrop.style.opacity = shown;
    host.append(backdrop);
    if (Object.isNullOrUndefined(lower)) {
      host.popover = DialogServiceResources.manualPopover;
      container.append(host);
      host.showPopover();
    }
    else {
      host.style.position = DialogServiceResources.inLayerPosition;
      host.style.zIndex = DialogServiceResources.overDialogIndex;
      lower.append(host);
    }
    void getComputedStyle(backdrop).opacity;
    backdrop.style.removeProperty(DialogServiceResources.opacityProperty);
    backdrop.classList.remove(DialogServiceResources.backdropShowingClass);
    const fade = backdrop.getAnimations().find(t => DomType.is(t, CSSTransition) && t.transitionProperty === DialogServiceResources.opacityProperty);
    if (Object.isUndefined(fade)) {
      host.remove();
      return;
    }
    const cancelLimit = this.timeSource.after(() => host.remove(), DialogServiceResources.backdropFadeLimit);
    for (const [type, state] of DialogServiceResources.fadeEnds)
      backdrop.addEventListener(type, event => {
        if (event.target === backdrop && event.propertyName === DialogServiceResources.opacityProperty && fade.playState === state) {
          cancelLimit();
          host.remove();
        }
      });
  }

  private makeBackgroundInert(): void {
    const container = this.overlays.getContainerElement();
    const kept = Object.isNull(this.layerFrame) ? [container] : [container, this.layerFrame];
    this.background = DialogService.around(container.parentElement as HTMLElement, kept)
      .filter(t => ![DialogServiceResources.inertAttribute, DialogServiceResources.ariaLiveAttribute, DialogServiceResources.popoverAttribute].some(u => t.hasAttribute(u)));
    for (const element of this.background)
      element.setAttribute(DialogServiceResources.inertAttribute, "");
  }

  // A layer in a frame of this page is behind the dialogs as the rest of the page is, unless it shows one of them.
  private freeLayer(): void {
    const layer = this.dialog.openDialogs.map(t => this.layered.get(t)?.layer).find(t => !Object.isNullOrUndefined(t));
    const frame = layer?.defaultView?.frameElement ?? null;
    if (frame === this.layerFrame)
      return;
    this.layerFrame = frame;
    this.liftBackground();
    this.makeBackgroundInert();
    this.unhideLayer();
  }

  // The CDK hides everything beside its container from assistive technology, in the first dialog's first render.
  private unhideLayer(): void {
    const page = this.overlays.getContainerElement().parentElement as HTMLElement;
    [...page.children].find(t => t.contains(this.layerFrame))?.removeAttribute(DialogServiceResources.ariaHiddenAttribute);
  }

  private liftInert(): void {
    if (this.isOpen)
      return;
    this.liftBackground();
    this.layerFrame = null;
  }

  private liftBackground(): void {
    for (const element of this.background)
      element.removeAttribute(DialogServiceResources.inertAttribute);
    this.background = [];
  }

  private static around(parent: Element, kept: readonly Element[]): readonly Element[] {
    return [...parent.children].filter(t => !kept.includes(t)).flatMap(t => kept.some(u => t.contains(u)) ? DialogService.around(t, kept) : [t]);
  }

  private findReturns(opener: Element | null, owner: HTMLElement | null): readonly Element[] {
    const returns = [opener, owner].filter((t): t is Element => !Object.isNull(t));
    for (let at = opener; !Object.isNull(at); at = this.origins.originOf(at)) {
      if (at !== opener)
        returns.push(at);
      const lower = this.findLowerDialog(at);
      if (!Object.isNull(lower))
        return [...returns, ...lower];
    }
    return returns;
  }

  private findLowerDialog(element: Element): readonly Element[] | null {
    for (let at = element.parentElement; !Object.isNull(at); at = at.parentElement) {
      const returns = this.returns.get(at);
      if (!Object.isUndefined(returns))
        return [at.querySelector(DialogServiceResources.dialogContainerSelector), ...returns].filter((t): t is Element => !Object.isNull(t));
    }
    return null;
  }

  private returnFocus(focused: Element | null, returns: readonly Element[]): void {
    if (!Object.isNull(focused) && focused !== focused.ownerDocument.body)
      return;
    for (const target of returns)
      if (DomType.is(target, HTMLElement) && target !== this.document.body && target.isConnected && Object.isNull(target.closest(DialogServiceResources.inertSelector))) {
        this.focus.focusVia(target, Resources.programFocusOrigin);
        if (target.ownerDocument.activeElement === target)
          return;
      }
  }
}
