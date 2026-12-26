/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { FocusOrigin } from "@angular/cdk/a11y";
import { CDK_MENU, CdkMenuBar, CdkMenuTrigger, MENU_STACK, type Menu, MenuStack, MenuTracker } from "@angular/cdk/menu";
import { ChangeDetectorRef, DOCUMENT, Directive, ElementRef, Injector, type Signal, computed, forwardRef, inject, input } from "@angular/core";
import { merge, takeUntil } from "rxjs";

import "@noldova/context.core";

import { OverlayAlignment } from "../../enums/overlay-alignment.js";
import { OverlayLayerUse } from "../../enums/overlay-layer-use.js";
import type { IPopupTrigger } from "../../interfaces/i-popup-trigger.js";
import { DomNode } from "../../models/dom-node.js";
import { MenuPopupTrigger } from "../../models/menu-popup-trigger.js";
import { OverlayAnchoring } from "../../models/overlay-anchoring.js";
import { OverlayLayerTokens } from "../../models/overlay-layer-tokens.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { TooltipTokens } from "../../models/tooltip-tokens.js";
import { AnchoredOverlay } from "../../services/anchored-overlay.js";
import { ElementDirectionality } from "../../services/element-directionality.js";
import { OpenMenuTracker } from "../../services/open-menu-tracker.js";
import type { OverlayLayers } from "../../services/overlay-layers.js";
import { Resources } from "../../../resources.js";

@Directive({
  selector: "[nolMenuTriggerFor]",
  exportAs: "nolMenuTriggerFor",
  inputs: [{ name: "menuTemplateRef", alias: "nolMenuTriggerFor" }],
  host: {
    "[attr.aria-controls]": "isOpen() ? childMenu?.id : null"
  },
  providers: [{ provide: CdkMenuTrigger, useExisting: forwardRef(() => MenuTriggerDirective) }, { provide: MENU_STACK, useFactory: () => MenuTriggerDirective.stack() },
    { provide: TooltipTokens.popupTriggers, useFactory: () => MenuTriggerDirective.popup(), multi: true },
    { provide: TooltipTokens.submenuSide, useFactory: () => MenuTriggerDirective.submenuSide() },
    { provide: MenuTracker, useExisting: OpenMenuTracker }, ElementDirectionality.provide()]
})
export class MenuTriggerDirective extends CdkMenuTrigger {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document: Document = inject(DOCUMENT);
  private readonly changes: ChangeDetectorRef = inject(ChangeDetectorRef);
  private readonly parent: Menu | null = MenuTriggerDirective.submenuParent(inject(CDK_MENU, { optional: true }));
  private readonly anchored: AnchoredOverlay = new AnchoredOverlay(inject(Injector), Resources.menuPaneClass, OverlayLayerUse.TakingFocus);
  private readonly layers: OverlayLayers | null = inject(OverlayLayerTokens.layers);
  // Where the open submenu stands, and while it is closed, where it opens when it has room.
  private readonly openSide: Signal<OverlaySide> = computed(() => this.anchored.placedSide() ?? OverlaySide.end);
  // The CDK says the menu opened before it attaches it.
  private isOpening: boolean = false;

  public readonly alignment = input<OverlayAlignment>(OverlayAlignment.Start, { alias: "nolMenuAlignment" });

  public constructor() {
    super();
    const tracker = inject(OpenMenuTracker);
    merge(this.closed, this.destroyed).subscribe(() => tracker.release(this));
    this.overlayRef = this.anchored.overlayRef;
    this.anchored.originLost.pipe(takeUntil(this.destroyed)).subscribe(() => this.menuStack.closeAll());
    this.anchored.detachments.pipe(takeUntil(this.destroyed)).subscribe(() => this.forgetMenu());
    if (Object.isNull(this.parent))
      this.closed.pipe(takeUntil(this.destroyed)).subscribe(() => this.takeLostFocus());
  }

  private static submenuParent(menu: Menu | null): Menu | null {
    return menu instanceof CdkMenuBar ? null : menu;
  }

  private static stack(): MenuStack {
    const parent = Object.isNull(inject(CDK_MENU, { optional: true })) ? null : inject(MENU_STACK, { optional: true, skipSelf: true });
    return parent ?? new MenuStack();
  }

  // A row that opens a submenu keeps its tooltip beside it, so only a trigger outside a menu counts.
  private static popup(): IPopupTrigger | null {
    const trigger = inject(MenuTriggerDirective, { self: true });
    return Object.isNull(trigger.parent) ? new MenuPopupTrigger(trigger.opened, () => trigger.isOpening || trigger.isOpen()) : null;
  }

  private static submenuSide(): Signal<OverlaySide> | null {
    const trigger = inject(MenuTriggerDirective, { self: true });
    return Object.isNull(trigger.parent) ? null : trigger.openSide;
  }

  public override toggle(): void {
    if (Object.isNull(this.parent))
      super.toggle();
    else
      this.open();
  }

  public override open(): void {
    const wasOpen = this.isOpen();
    this.isOpening = true;
    try {
      super.open();
    }
    finally {
      this.isOpening = false;
    }
    if (!wasOpen && this.isOpen())
      this.follow();
  }

  public openFocusing(origin: FocusOrigin): void {
    this.open();
    this.childMenu?.focusFirstItem(origin);
  }

  private forgetMenu(): void {
    delete this.childMenu;
    this.changes.markForCheck();
  }

  private takeLostFocus(): void {
    if (this.document.activeElement === this.document.body || !Object.isNull(DomNode.focusedIn(this.anchored.element)))
      this.host.focus({ preventScroll: true });
  }

  private follow(): void {
    if (Object.isNull(this.parent)) {
      this.anchored.follow(this.host, new OverlayAnchoring(OverlaySide.below, this.alignment(), 0));
      return;
    }
    const panel = this.parent.nativeElement;
    const style = getComputedStyle(panel);
    const offset = -(parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth));
    this.anchored.follow(this.host, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Start, 0, offset), () => {
      const row = this.boxOf(this.host);
      const edges = this.boxOf(panel);
      return new DOMRect(edges.left, row.top, edges.width, row.height);
    });
  }

  private boxOf(element: Element): DOMRect {
    return Object.isNull(this.layers) ? element.getBoundingClientRect() : this.layers.boxOf(element);
  }
}
