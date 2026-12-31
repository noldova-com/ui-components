/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { FocusOrigin } from "@angular/cdk/a11y";
import { CdkMenuTriggerBase, MENU_STACK, MenuStack } from "@angular/cdk/menu";
import { ChangeDetectorRef, DOCUMENT, Directive, ElementRef, Injector, inject } from "@angular/core";
import { merge, takeUntil } from "rxjs";

import "@noldova/context.core";

import { OverlayAlignment } from "../../enums/overlay-alignment.js";
import { OverlayLayerUse } from "../../enums/overlay-layer-use.js";
import type { IPopupTrigger } from "../../interfaces/i-popup-trigger.js";
import { DomNode } from "../../models/dom-node.js";
import { DomType } from "../../models/dom-type.js";
import { MenuPopupTrigger } from "../../models/menu-popup-trigger.js";
import { OverlayAnchoring } from "../../models/overlay-anchoring.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { TooltipTokens } from "../../models/tooltip-tokens.js";
import { AnchoredOverlay } from "../../services/anchored-overlay.js";
import { MenuFocusFill } from "../../services/menu-focus-fill.js";
import { OpenMenuTracker } from "../../services/open-menu-tracker.js";
import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";
import { ContextMenuTriggerResources } from "./context-menu-trigger.resources.js";

@Directive({
  selector: "[nolContextMenuTriggerFor]",
  exportAs: "nolContextMenuTriggerFor",
  inputs: [{ name: "menuTemplateRef", alias: "nolContextMenuTriggerFor" }],
  host: {
    "[attr.data-cdk-menu-stack-id]": "null",
    "[attr.aria-controls]": "isOpen() ? childMenu?.id : null",
    "(contextmenu)": "openUnlessEditable($event)",
    "(keydown)": "openFromKeyboardUnlessEditable($event)"
  },
  providers: [{ provide: MENU_STACK, useClass: MenuStack },
    { provide: TooltipTokens.popupTriggers, useFactory: () => ContextMenuTriggerDirective.popup(), multi: true }]
})
export class ContextMenuTriggerDirective extends CdkMenuTriggerBase {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document: Document = inject(DOCUMENT);
  private readonly tracker: OpenMenuTracker = inject(OpenMenuTracker);
  private readonly changes: ChangeDetectorRef = inject(ChangeDetectorRef);
  private readonly anchored: AnchoredOverlay = new AnchoredOverlay(inject(Injector), Resources.menuPaneClass, OverlayLayerUse.TakingFocus);
  private echoes: readonly string[] = [];
  private target: HTMLElement = this.host;
  // As the CDK's menu trigger does, this one says its menu opened before it attaches it.
  private isOpening: boolean = false;

  public constructor() {
    super();
    merge(this.closed, this.destroyed).subscribe(() => this.tracker.release(this));
    this.overlayRef = this.anchored.overlayRef;
    this.menuStack.closed.pipe(takeUntil(this.destroyed)).subscribe(({ item, focusParentTrigger }) => {
      if (item === this.childMenu && this.isOpen()) {
        this.closed.next();
        this.takeLostFocus();
        this.anchored.close();
        this.changes.markForCheck();
      }
      if (focusParentTrigger === true && this.menuStack.isEmpty())
        this.target.focus();
    });
    this.menuStack.hasFocus.pipe(takeUntil(this.destroyed)).subscribe(hasFocus => {
      if (!hasFocus)
        this.menuStack.closeAll();
    });
    this.anchored.outsidePointerEvents.pipe(takeUntil(this.destroyed)).subscribe(event => this.closeFromOutside(event));
    this.anchored.originLost.pipe(takeUntil(this.destroyed)).subscribe(() => this.menuStack.closeAll());
    this.anchored.detachments.pipe(takeUntil(this.destroyed)).subscribe(() => {
      delete this.childMenu;
    });
  }

  private static popup(): IPopupTrigger {
    const trigger = inject(ContextMenuTriggerDirective, { self: true });
    return new MenuPopupTrigger(trigger.opened, () => trigger.isOpening || trigger.isOpen());
  }

  private static isEditable(target: EventTarget | null): boolean {
    if (DomType.is(target, HTMLTextAreaElement))
      return true;
    if (DomType.is(target, HTMLInputElement))
      return ContextMenuTriggerResources.textInputTypes.includes(target.type);
    return DomType.is(target, HTMLElement) && target.isContentEditable;
  }

  public open(point: DOMRect, origin: FocusOrigin, target: HTMLElement = this.host): void {
    this.openOn(target, point, origin);
  }

  public openAtPointer(event: MouseEvent, target: HTMLElement = this.host): void {
    event.preventDefault();
    event.stopPropagation();
    this.echoes = event.ctrlKey ? [ContextMenuTriggerResources.auxclickEvent, Resources.clickEvent] : [ContextMenuTriggerResources.auxclickEvent];
    const isPress = event.button === Resources.secondaryButton || event.ctrlKey;
    this.openOn(target, new DOMRect(event.clientX, event.clientY, 0, 0), isPress ? Resources.mouseFocusOrigin : DomResources.keyboardFocusOrigin);
  }

  public openFromKeyboard(event: KeyboardEvent, target: HTMLElement = this.host): void {
    if (event.key !== Resources.contextMenuKey && !(event.key === Resources.menuKey && event.shiftKey))
      return;
    event.preventDefault();
    event.stopPropagation();
    this.echoes = [];
    const bounds = target.getBoundingClientRect();
    this.openOn(target, new DOMRect(bounds.left, bounds.bottom, 0, 0), DomResources.keyboardFocusOrigin);
  }

  public close(): void {
    this.menuStack.closeAll();
  }

  protected openUnlessEditable(event: MouseEvent): void {
    if (!ContextMenuTriggerDirective.isEditable(event.target))
      this.openAtPointer(event);
  }

  protected openFromKeyboardUnlessEditable(event: KeyboardEvent): void {
    if (!ContextMenuTriggerDirective.isEditable(event.target))
      this.openFromKeyboard(event);
  }

  private openOn(target: HTMLElement, point: DOMRect, origin: FocusOrigin): void {
    this.target = target;
    this.menuStack.closeAll();
    this.tracker.update(this);
    const portal = this.getMenuContentPortal();
    if (Object.isUndefined(portal))
      return;
    this.isOpening = true;
    try {
      this.opened.next();
      this.anchored.overlayRef.attach(portal);
    }
    finally {
      this.isOpening = false;
    }
    MenuFocusFill.focusFirst(this.childMenu, origin);
    this.anchored.follow(target, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 0), () => point);
  }

  private takeLostFocus(): void {
    if (this.document.activeElement === this.document.body || !Object.isNull(DomNode.focusedIn(this.anchored.element)))
      this.target.focus({ preventScroll: true });
  }

  private closeFromOutside(event: MouseEvent): void {
    if (this.echoes.includes(event.type)) {
      this.echoes = this.echoes.filter(t => t !== event.type);
      return;
    }
    this.menuStack.closeAll();
  }
}
