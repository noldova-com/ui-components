/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT } from "@angular/common";
import type { FocusOrigin } from "@angular/cdk/a11y";
import { hasModifierKey } from "@angular/cdk/keycodes";
import { CdkMenu, CdkMenuItem, CdkTargetMenuAim, FocusNext } from "@angular/cdk/menu";
import { Component, DestroyRef, ElementRef, type Signal, type WritableSignal, computed, contentChildren, inject, input, signal } from "@angular/core";

import "@noldova/context.core";

import { DomResources } from "../../../dom-resources.js";
import { DropdownRadius } from "../../enums/dropdown-radius.js";
import { DomType } from "../../models/dom-type.js";
import { MenuFocusFill } from "../../services/menu-focus-fill.js";
import { MenuItemComponent } from "./menu-item.component.js";
import { MenuNoteComponent } from "./menu-note.component.js";
import { MenuOpensOnDirective } from "./menu-opens-on.directive.js";
import { MenuRow } from "./menu-row.js";
import { MenuResources } from "./menu.resources.js";

@Component({
  selector: "nol-menu",
  templateUrl: "./menu.component.html",
  styleUrl: "./menu.component.css",
  providers: [MenuFocusFill],
  hostDirectives: [CdkMenu, CdkTargetMenuAim],
  host: {
    "[class.nol-menu-pointer-still]": "isPointerStill()",
    "[class.nol-dropdown-radius-small]": "radius() === radii.Small",
    "[class.nol-dropdown-radius-medium]": "radius() === radii.Medium",
    "[class.nol-menu-rowless]": "items().length === 0",
    "[style.min-width]": "minWidthStyle()",
    "[attr.aria-describedby]": "describedBy()"
  }
})
export class MenuComponent {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly menuItems: Signal<readonly CdkMenuItem[]> = contentChildren(MenuItemComponent, { descendants: true, read: CdkMenuItem });
  private readonly marks: Signal<readonly MenuOpensOnDirective[]> = contentChildren(MenuOpensOnDirective, { descendants: true });

  private readonly notes: Signal<readonly ElementRef<HTMLElement>[]> =
    contentChildren<MenuNoteComponent, ElementRef<HTMLElement>>(MenuNoteComponent, { descendants: true, read: ElementRef });
  private noteIds: readonly string[] = [];

  protected readonly items: Signal<readonly MenuItemComponent[]> = contentChildren(MenuItemComponent, { descendants: true });
  protected readonly radii: typeof DropdownRadius = DropdownRadius;
  protected readonly isPointerStill: WritableSignal<boolean> = signal(true);
  protected readonly minWidthStyle: Signal<string | null> = computed(() => {
    const minWidth = this.minWidth();
    return Object.isNull(minWidth) ? null : MenuResources.formatMenuMinWidth(minWidth);
  });

  public readonly minWidth = input<number | null>(null);
  public readonly radius = input<DropdownRadius>(DropdownRadius.Large);

  public constructor() {
    const host = this.host;
    const document = inject(DOCUMENT);
    const menu = inject(CdkMenu, { self: true });
    const fill = inject(MenuFocusFill, { self: true });
    const rows = (): readonly MenuRow[] => {
      const own = menu.items.toArray();
      const menuItems = this.menuItems();
      return this.items().flatMap((t, index) => {
        const menuItem = menuItems[index];
        return Object.isUndefined(menuItem) || !own.includes(menuItem) ? [] : [new MenuRow(t, menuItem)];
      });
    };
    const marked = (): CdkMenuItem | null => {
      const own = menu.items.toArray();
      const item = this.marks().find(t => t.opensOn() && !Object.isNull(t.item) && own.includes(t.item) && !t.item.disabled)?.item ?? null;
      return menu.isInline ? null : item;
    };
    const focusRow = (row: MenuRow | undefined): void => {
      if (!menu.isInline && !Object.isUndefined(row))
        menu.setActiveMenuItem(row.menuItem);
    };
    const ordered = menu.items.changes.subscribe(() => menu.items.reset(menu.items.toArray().sort((a, b) => {
      const position = a._elementRef.nativeElement.compareDocumentPosition(b._elementRef.nativeElement);
      return (position & Node.DOCUMENT_POSITION_PRECEDING) - (position & Node.DOCUMENT_POSITION_FOLLOWING);
    })));
    const focusNotes = (): boolean => {
      if (menu.isInline || menu.items.length > 0 || this.notes().length === 0)
        return false;
      host.tabIndex = -1;
      host.focus();
      return true;
    };
    const focusFirstItem = menu.focusFirstItem.bind(menu);
    const focusLastItem = menu.focusLastItem.bind(menu);
    menu.focusFirstItem = (origin?: FocusOrigin): void => {
      fill.take(origin);
      if (focusNotes())
        return;
      const mark = marked();
      if (!Object.isNull(mark)) {
        menu.setActiveMenuItem(mark);
        return;
      }
      focusFirstItem(origin);
      const own = rows();
      focusRow(own.find(t => t.item.checked() === true) ?? own[0]);
    };
    menu.focusLastItem = (origin?: FocusOrigin): void => {
      fill.take(origin);
      if (focusNotes())
        return;
      const mark = marked();
      if (!Object.isNull(mark)) {
        menu.setActiveMenuItem(mark);
        return;
      }
      focusLastItem(origin);
      const own = rows();
      focusRow(own.find(t => t.item.checked() === true) ?? own.at(-1));
    };
    const handleKeyEvent = menu._handleKeyEvent.bind(menu);
    menu._handleKeyEvent = (event: KeyboardEvent): void => {
      const isHandled = event.key === DomResources.escapeKey && event.defaultPrevented;
      if (!isHandled && (event.target !== host || !MenuComponent.leaveByArrow(menu, event)))
        handleKeyEvent(event);
    };
    const held: Element[] = [];
    const holdEnter = (event: MouseEvent): void => {
      event.stopPropagation();
      if (DomType.is(event.target, Element))
        held.push(event.target);
    };
    const stop = (): void => {
      host.removeEventListener(MenuResources.mouseenterEvent, holdEnter, true);
      document.removeEventListener(DomResources.pointermoveEvent, release, true);
    };
    const release = (): void => {
      stop();
      this.isPointerStill.set(false);
      for (const element of held.splice(0))
        if (element.matches(MenuResources.hoverSelector))
          element.dispatchEvent(new MouseEvent(MenuResources.mouseenterEvent));
    };
    host.addEventListener(MenuResources.mouseenterEvent, holdEnter, true);
    document.addEventListener(DomResources.pointermoveEvent, release, true);
    inject(DestroyRef).onDestroy(() => {
      stop();
      ordered.unsubscribe();
    });
  }

  // The CDK leaves a menu by Left and Right only from an item, and a menu that holds only notes has the focus itself.
  private static leaveByArrow(menu: CdkMenu, event: KeyboardEvent): boolean {
    if (event.key !== MenuResources.menuLeftKey && event.key !== MenuResources.menuRightKey || hasModifierKey(event))
      return false;
    const stack = menu.menuStack;
    const isInBar = stack.inlineMenuOrientation() === DomResources.horizontalOrientation;
    const isBack = event.key === MenuResources.menuLeftKey !== menu.nativeElement.matches(DomResources.rightToLeftSelector);
    if (isBack && (stack.hasInlineMenu() || stack.length() > 1))
      stack.close(menu, { focusNextOnEmpty: isInBar ? FocusNext.previousItem : FocusNext.currentItem, focusParentTrigger: true });
    else if (!isBack && isInBar)
      stack.closeAll({ focusNextOnEmpty: FocusNext.nextItem, focusParentTrigger: true });
    else
      return false;
    event.preventDefault();
    return true;
  }

  // The app may write or bind the attribute itself, and its binding runs first, so each check keeps what stands there but the notes' own ids.
  protected describedBy(): string | null {
    const current = this.host.getAttribute(MenuResources.describedByAttribute)?.split(DomResources.ariaIdSeparator) ?? [];
    const given = current.filter(t => !this.noteIds.includes(t));
    this.noteIds = this.notes().map(t => t.nativeElement.id);
    const ids = [...given, ...this.noteIds];
    return ids.length === 0 ? null : ids.join(DomResources.ariaIdSeparator);
  }
}
