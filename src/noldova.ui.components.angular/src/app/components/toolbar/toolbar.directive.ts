/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { FocusKeyManager } from "@angular/cdk/a11y";
import { DestroyRef, Directive, ElementRef, Injector, type Signal, type WritableSignal, afterNextRender, computed, contentChildren, effect, inject, input, signal, untracked } from "@angular/core";

import "@noldova/context.core";

import { ToolbarOrientation } from "../../enums/toolbar-orientation.js";
import { DomResources } from "../../../dom-resources.js";
import { DomType } from "../../models/dom-type.js";
import { ToolbarItemDirective } from "./toolbar-item.directive.js";
import { ToolbarResources } from "./toolbar.resources.js";

@Directive({
  selector: "[nolToolbar]",
  host: {
    "role": "toolbar",
    "[attr.aria-orientation]": "ariaOrientation()",
    "[attr.aria-label]": "label()",
    "(focusin)": "follow($event)",
    "(focusout)": "leave($event)",
    "(keydown)": "move($event)"
  }
})
export class ToolbarDirective {
  private readonly ownItems: Signal<readonly ToolbarItemDirective[]> = contentChildren(ToolbarItemDirective, { descendants: true });
  private readonly items: Signal<readonly ToolbarItemDirective[]> = computed(() => [...this.addedItems(), ...this.ownItems()]);
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector: Injector = inject(Injector);
  private readonly keys: FocusKeyManager<ToolbarItemDirective> = new FocusKeyManager(this.items, this.injector).skipPredicate(() => false).withHomeAndEnd();
  private readonly current: WritableSignal<ToolbarItemDirective | null> = signal(null);
  private hasFocus: boolean = false;

  protected readonly ariaOrientation: Signal<string> = computed(() =>
    this.orientation() === ToolbarOrientation.Vertical ? DomResources.verticalOrientation : DomResources.horizontalOrientation);

  public readonly orientation = input<ToolbarOrientation>(ToolbarOrientation.Horizontal, { alias: "nolToolbarOrientation" });
  public readonly label = input<string | null>(null, { alias: "nolToolbarLabel" });
  public readonly isWrapping = input<boolean>(false, { alias: "nolToolbarWrap" });
  public readonly start = input<number>(0, { alias: "nolToolbarStart" });
  public readonly addedItems = input<readonly ToolbarItemDirective[]>([], { alias: "nolToolbarItems" });

  public constructor() {
    const changes = this.keys.change.subscribe(() => this.current.set(this.keys.activeItem));
    inject(DestroyRef).onDestroy(() => {
      changes.unsubscribe();
      this.keys.destroy();
    });
    effect(() => {
      const isVertical = this.orientation() === ToolbarOrientation.Vertical;
      this.keys.withVerticalOrientation(isVertical).withWrap(this.isWrapping());
    });
    effect(() => {
      const items = this.items();
      const current = this.current();
      const isGone = !Object.isNull(current) && !items.includes(current);
      const stop = !Object.isNull(current) && !isGone ? current : items[this.start()] ?? items[0] ?? null;
      for (const item of items)
        item.setTabStop(item === stop);
      if (isGone && this.hasFocus)
        untracked(() => this.refocus(stop));
    });
  }

  protected follow(event: FocusEvent): void {
    this.hasFocus = true;
    const item = this.items().find(t => t.element === event.target);
    if (Object.isUndefined(item))
      return;
    this.keys.updateActiveItem(item);
    this.current.set(item);
  }

  protected leave(event: FocusEvent): void {
    const { relatedTarget, target } = event;
    if (DomType.is(relatedTarget, Node) && this.host.contains(relatedTarget))
      return;
    if (DomType.is(relatedTarget, Node) && relatedTarget.isConnected) {
      this.hasFocus = false;
      return;
    }
    queueMicrotask(() => {
      if (DomType.is(target, Node) && target.isConnected && !this.host.contains(this.host.ownerDocument.activeElement))
        this.hasFocus = false;
    });
  }

  protected move(event: KeyboardEvent): void {
    if (!ToolbarResources.toolbarMoveKeys[this.orientation()].includes(event.key) || !this.items().some(t => t.element === event.target))
      return;
    const direction = this.host.matches(DomResources.rightToLeftSelector) ? DomResources.rightToLeftDirection : DomResources.leftToRightDirection;
    this.keys.withHorizontalOrientation(this.orientation() === ToolbarOrientation.Vertical ? null : direction);
    this.keys.onKeydown(event);
  }

  private refocus(stop: ToolbarItemDirective | null): void {
    afterNextRender(() => {
      if (!Object.isNull(stop) && this.items().includes(stop) && this.isFocusOnPage())
        this.keys.setActiveItem(stop);
      else
        this.hasFocus = false;
    }, { injector: this.injector });
  }

  private isFocusOnPage(): boolean {
    const active = this.host.ownerDocument.activeElement;
    return Object.isNull(active) || active === this.host.ownerDocument.body;
  }
}
