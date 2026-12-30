/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { CdkMenu } from "@angular/cdk/menu";
import { TemplatePortal } from "@angular/cdk/portal";
import {
  Component, DestroyRef, ElementRef, Injector, type Signal, type TemplateRef, ViewContainerRef, type WritableSignal, afterNextRender, afterRenderEffect, computed,
  effect, inject, input, linkedSignal, output, signal, untracked, viewChild
} from "@angular/core";

import "@noldova/context.core";

import { AddressBarBorder } from "../../enums/address-bar-border.js";
import { AddressCrumbKind } from "../../enums/address-crumb-kind.js";
import { DropdownRadius } from "../../enums/dropdown-radius.js";
import { OverlayAlignment } from "../../enums/overlay-alignment.js";
import { OverlayLayerUse } from "../../enums/overlay-layer-use.js";
import { AddressCrumb } from "../../models/address-crumb.js";
import { AddressFold } from "../../models/address-fold.js";
import type { AddressSegment } from "../../models/address-segment.js";
import { CompletionChoice } from "../../models/completion-choice.js";
import { CompletionMatch } from "../../models/completion-match.js";
import { ComposingKey } from "../../models/composing-key.js";
import { DomNode } from "../../models/dom-node.js";
import { DomType } from "../../models/dom-type.js";
import { OverlayAnchoring } from "../../models/overlay-anchoring.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { AnchoredOverlay } from "../../services/anchored-overlay.js";
import { CompletionListComponent } from "../completion-list/completion-list.component.js";
import { FieldMessageComponent } from "../field-message/field-message.component.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { MenuItemComponent } from "../menu/menu-item.component.js";
import { MenuTriggerDirective } from "../menu/menu-trigger.directive.js";
import { MenuComponent } from "../menu/menu.component.js";
import { LateSpinnerComponent } from "../spinner/late-spinner.component.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { AddressBarResources } from "./address-bar.resources.js";
import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";

@Component({
  selector: "nol-address-bar",
  imports: [CompletionListComponent, FieldMessageComponent, IconButtonComponent, LateSpinnerComponent, MenuComponent, MenuItemComponent, MenuTriggerDirective, TooltipDirective],
  templateUrl: "./address-bar.component.html",
  styleUrl: "./address-bar.component.css",
  host: {
    "class": "nol-address-bar",
    "[class.nol-address-bar-browsable]": "canBrowse() && canEdit()",
    "[class.nol-address-bar-read-only]": "!canEdit()",
    "[class.nol-address-bar-borderless]": "isBorderless()"
  }
})
export class AddressBarComponent {
  private static count: number = 0;

  private readonly injector: Injector = inject(Injector);
  private readonly viewContainer: ViewContainerRef = inject(ViewContainerRef);
  private readonly field: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("field");
  private readonly crumbList: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("crumbList");
  private readonly measure: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("measure");
  private readonly measureMore: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("measureMore");
  private readonly measureChevron: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("measureChevron");
  private readonly measureEnd: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("measureEnd");
  private readonly lead: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("lead");
  private readonly input: Signal<ElementRef<HTMLInputElement> | undefined> = viewChild<ElementRef<HTMLInputElement>>("input");
  private readonly childrenList: Signal<CdkMenu | undefined> = viewChild("childrenList", { read: CdkMenu });
  private readonly dropdown: Signal<TemplateRef<unknown>> = viewChild.required<TemplateRef<unknown>>("dropdown");
  private readonly idPrefix: string = AddressBarResources.formatAddressBarIdPrefix(AddressBarComponent.count++);
  private readonly room: WritableSignal<number> = signal(0);
  private readonly leadWidth: WritableSignal<number> = signal(0);
  private readonly roving: WritableSignal<number> = signal(-1);
  private overlay: AnchoredOverlay | null = null;
  private resizer: ResizeObserver | null = null;
  private attempt: string | null = null;
  private removing: string | null = null;
  private childrenRequest: number = 0;

  protected readonly partResources: typeof AddressBarResources = AddressBarResources;
  protected readonly isBorderless: Signal<boolean> = computed(() => this.border() === AddressBarBorder.None);
  protected readonly crumbKinds: typeof AddressCrumbKind = AddressCrumbKind;
  protected readonly radii: typeof DropdownRadius = DropdownRadius;
  protected readonly listId: string = `${this.idPrefix}${AddressBarResources.addressBarListIdSuffix}`;
  protected readonly messageId: string = `${this.idPrefix}${AddressBarResources.addressBarMessageIdSuffix}`;
  protected readonly isEditing: WritableSignal<boolean> = signal(false);
  protected readonly text: WritableSignal<string> = signal(String.empty);
  protected readonly isOpen: WritableSignal<boolean> = signal(false);
  protected readonly isHistoryShown: WritableSignal<boolean> = signal(false);
  protected readonly isScrolled: WritableSignal<boolean> = signal(false);
  protected readonly folded: WritableSignal<number> = signal(0);
  protected readonly childrenOwner: WritableSignal<AddressSegment | null> = signal(null);
  protected readonly children: WritableSignal<readonly AddressSegment[] | null> = signal(null);
  protected readonly listWidth: WritableSignal<number> = signal(0);

  public readonly label = input.required<string>();
  public readonly segments = input.required<readonly AddressSegment[]>();
  public readonly path = input.required<string>();
  public readonly history = input<readonly string[]>([]);
  public readonly suggestions = input<readonly string[]>([]);
  public readonly childrenOf = input.required<(path: string) => Promise<readonly AddressSegment[]>>();
  public readonly canBrowse = input<boolean>(false);
  public readonly canEdit = input<boolean>(true);
  public readonly error = input<string | null>(null);
  public readonly keepsFocus = input<boolean>(true);
  public readonly border = input<AddressBarBorder>(AddressBarBorder.Default);
  public readonly dropdownRadius = input<DropdownRadius>(DropdownRadius.Large);
  public readonly navigated = output<string>();
  public readonly historyRemoved = output<string>();
  public readonly browsed = output<void>();
  public readonly queryChange = output<string>();
  public readonly editingEnded = output<boolean>();

  protected readonly removeLabel: (path: string) => string = AddressBarResources.formatAddressRemoveLabel;
  protected readonly crumbs: Signal<readonly AddressCrumb[]> = computed(() => AddressCrumb.of(this.segments(), this.folded()));
  protected readonly focusAt: Signal<number> = computed(() => {
    const at = this.roving();
    const crumbs = this.crumbs();
    return at >= 0 && at < crumbs.length ? at : crumbs.findIndex(t => t.isCurrent);
  });
  protected readonly hidden: Signal<readonly AddressSegment[]> = computed(() => this.segments().slice(0, this.folded()).toReversed());
  protected readonly onPath: Signal<ReadonlySet<string>> = computed(() => new Set(this.segments().map(t => t.path)));
  protected readonly isInvalid: Signal<boolean> = computed(() => this.isEditing() && !Object.isNull(this.error()));
  protected readonly choices: Signal<readonly CompletionChoice[]> = computed(() => {
    if (this.isHistoryShown())
      return this.history().map(t => new CompletionChoice(t, null, AddressBarResources.addressHistoryGlyph, null, true));
    const text = this.text();
    if (String.isNullOrEmpty(text))
      return [];
    const parentEnd = AddressBarComponent.parentEnd(text);
    const suggestions = this.suggestions();
    const typed = text.toLocaleLowerCase();
    const recent = this.history().filter(t => t.toLocaleLowerCase().startsWith(typed) && !suggestions.includes(t));
    return [...suggestions.map(t => new CompletionChoice(t, null, AddressBarResources.addressSuggestionGlyph, null, false, AddressBarComponent.matchOf(t, text, parentEnd))),
      ...recent.map(t => new CompletionChoice(t, null, AddressBarResources.addressHistoryGlyph, AddressBarResources.addressRecentGroup, true,
        AddressBarComponent.matchOf(t, text, parentEnd)))];
  });
  // The active choice stays the one the person made active while the list changes around it. Once it is gone none is, unless the person removed it from
  // the history: then the nearest one after it that is still there is, or else the nearest before it.
  protected readonly active: WritableSignal<number> = linkedSignal<readonly CompletionChoice[], number>({
    source: () => this.choices(),
    computation: (choices, previous) => {
      const label = previous?.source[previous.value]?.label;
      if (Object.isUndefined(previous) || Object.isUndefined(label))
        return -1;
      const labels = choices.map(t => t.label);
      if (label !== this.removing || labels.includes(label))
        return labels.indexOf(label);
      const near = [...previous.source.slice(previous.value + 1), ...previous.source.slice(0, previous.value).toReversed()];
      return labels.indexOf(near.find(t => labels.includes(t.label))?.label ?? label);
    }
  });
  protected readonly isListShown: Signal<boolean> = computed(() => this.isOpen() && this.choices().length > 0);
  protected readonly isEmptyShown: Signal<boolean> = computed(() => this.isHistoryShown() && this.choices().length === 0);
  protected readonly isDropdownShown: Signal<boolean> = computed(() => this.isListShown() || (this.isOpen() && this.isEmptyShown()));
  protected readonly activeId: Signal<string | null> = computed(() => {
    const active = this.active();
    return this.isOpen() && active >= 0 ? CompletionListComponent.optionId(this.listId, active) : null;
  });
  protected readonly completionRest: Signal<string | null> = computed(() => {
    const choice = this.isOpen() && !this.isHistoryShown() ? this.choices().at(this.active()) : undefined;
    const text = this.text();
    return !Object.isUndefined(choice) && this.active() >= 0 && choice.label.length > text.length && choice.label.toLocaleLowerCase().startsWith(text.toLocaleLowerCase())
      ? choice.label.slice(text.length)
      : null;
  });

  public constructor() {
    afterRenderEffect(() => {
      this.segments();
      this.room();
      this.leadWidth();
      this.folded.set(this.measureFolds(this.field().nativeElement.clientWidth));
    });
    effect(() => {
      if (!Object.isNull(this.error()))
        untracked(() => this.editAgain());
    });
    effect(() => {
      if (!this.canEdit())
        untracked(() => this.endEditable());
    });
    effect(() => {
      const history = this.history();
      untracked(() => {
        if (Object.isNull(this.removing) || history.includes(this.removing))
          return;
        // The removal is over once the active choice has followed it, so the same path, listed again later, is one like any other.
        this.active();
        this.removing = null;
      });
    });
    effect(() => {
      const isShown = this.isDropdownShown();
      untracked(() => {
        if (isShown && Object.isNull(this.overlay))
          this.openDropdown();
        else if (!isShown && !Object.isNull(this.overlay))
          this.closeDropdown();
      });
    });
    afterRenderEffect(() => {
      const input = this.input()?.nativeElement;
      if (!Object.isUndefined(input))
        untracked(() => this.enter(input));
    });
    afterNextRender(() => {
      const crumbs = this.field().nativeElement;
      const lead = this.lead().nativeElement;
      this.resizer = new ResizeObserver(() => {
        this.room.set(crumbs.clientWidth);
        this.leadWidth.set(lead.getBoundingClientRect().width);
      });
      this.resizer.observe(crumbs);
      this.resizer.observe(lead);
    });
    inject(DestroyRef).onDestroy(() => {
      this.resizer?.disconnect();
      this.closeDropdown();
    });
  }

  public edit(): void {
    if (!this.isEditing()) {
      this.startEditing(this.path(), false);
      return;
    }
    this.isOpen.set(false);
    const input = this.input()?.nativeElement;
    if (!Object.isUndefined(input))
      this.enter(input);
  }

  protected focusCrumb(index: number): void {
    this.roving.set(index);
  }

  protected childrenLabel(segment: AddressSegment): string {
    return AddressBarResources.formatAddressChildrenLabel(segment.label);
  }

  protected openChildren(segment: AddressSegment): void {
    const request = ++this.childrenRequest;
    this.childrenOwner.set(segment);
    this.children.set(null);
    this.childrenOf()(segment.path).then(
      rows => this.showChildren(request, rows),
      () => this.showChildren(request, [])
    );
  }

  protected toggleHistory(): void {
    if (this.isHistoryShown() && this.isOpen()) {
      this.isOpen.set(false);
      this.focusInput();
      return;
    }
    this.startEditing(this.isEditing() ? this.text() : this.path(), true);
  }

  protected moveFocus(event: KeyboardEvent): void {
    const count = this.crumbs().length;
    const isRtl = DomType.is(event.currentTarget, Element) && event.currentTarget.matches(DomResources.rightToLeftSelector);
    const step = new Map<string, number>([[AddressBarResources.addressRightKey, isRtl ? -1 : 1], [AddressBarResources.addressLeftKey, isRtl ? 1 : -1]]).get(event.key);
    const at = event.key === Resources.homeKey ? 0 : event.key === Resources.endKey ? count - 1 : Object.isUndefined(step) ? null : this.focusAt() + step;
    if (Object.isNull(at) || at < 0 || at >= count)
      return;
    event.preventDefault();
    this.roving.set(at);
    this.crumbList()?.nativeElement.querySelectorAll<HTMLElement>(AddressBarResources.crumbSelector).item(at)?.focus();
  }

  protected type(input: HTMLInputElement): void {
    this.removing = null;
    this.text.set(input.value);
    this.isHistoryShown.set(false);
    this.active.set(-1);
    this.isOpen.set(true);
    this.trackScroll(input);
    this.queryChange.emit(input.value);
  }

  // While an input method composes, its keys choose and accept the word.
  protected key(event: KeyboardEvent, input: HTMLInputElement): void {
    if (ComposingKey.isComposing(event))
      return;
    const count = this.choices().length;
    const active = this.active();
    const choice = this.isOpen() ? this.choices().at(active) : undefined;
    if (event.key === Resources.arrowDownKey || event.key === Resources.arrowUpKey) {
      event.preventDefault();
      if (!this.isOpen()) {
        this.isOpen.set(true);
        return;
      }
      if (count > 0)
        this.active.set(event.key === Resources.arrowDownKey ? (active + 1) % count : active <= 0 ? count - 1 : active - 1);
    } else if (event.key === Resources.tabKey && !event.shiftKey && !Object.isUndefined(choice) && active >= 0) {
      event.preventDefault();
      this.complete(choice.label, input);
    } else if (event.key === Resources.enterKey) {
      event.preventDefault();
      this.go(!Object.isUndefined(choice) && active >= 0 ? choice.label : this.text());
    } else if (event.key === DomResources.escapeKey && !event.defaultPrevented) {
      event.preventDefault();
      if (this.isDropdownShown())
        this.isOpen.set(false);
      else
        this.stopEditing(true, true);
    } else if (event.key === AddressBarResources.addressDeleteKey && !Object.isUndefined(choice) && active >= 0 && choice.isRemovable) {
      event.preventDefault();
      this.remove(choice);
    }
  }

  // Ends the edit, cancelled, once the focus leaves the field by any path, from the input or from a button inside the field; moving between the
  // input and those buttons keeps it, and the lead slot's content counts as outside. A segment losing the focus as the edit starts and
  // takes the segments away ends nothing.
  protected leave(event: FocusEvent): void {
    if (DomType.is(event.target, Element) && !Object.isNull(event.target.closest(AddressBarResources.crumbListSelector)))
      return;
    const next = event.relatedTarget;
    if (DomType.is(next, Node) && this.field().nativeElement.contains(next) && !this.lead().nativeElement.contains(next))
      return;
    this.stopEditing(false, true);
  }

  // A click on Browse ends any edit, cancelled, before it reports the click, as the app opens its own folder chooser; the focus only passing
  // through Browse keeps the edit.
  protected browse(): void {
    this.stopEditing(false, true);
    this.browsed.emit();
  }

  protected choose(choice: CompletionChoice): void {
    this.go(choice.label);
  }

  protected remove(choice: CompletionChoice): void {
    this.removing = choice.label;
    this.historyRemoved.emit(choice.label);
  }

  protected trackScroll(input: HTMLInputElement): void {
    this.isScrolled.set(input.scrollLeft > 0 || input.scrollWidth > input.clientWidth);
  }

  private static parentEnd(text: string): number {
    return Math.max(...AddressBarResources.addressSeparators.map(t => text.lastIndexOf(t))) + 1;
  }

  private static matchOf(label: string, text: string, parentEnd: number): CompletionMatch | null {
    return label.length > parentEnd && label.toLocaleLowerCase().startsWith(text.slice(0, parentEnd).toLocaleLowerCase())
      ? new CompletionMatch(parentEnd, label.length - parentEnd)
      : null;
  }

  private showChildren(request: number, rows: readonly AddressSegment[]): void {
    if (request !== this.childrenRequest)
      return;
    const list = this.childrenList();
    const hasFocus = !Object.isUndefined(list) && !Object.isNull(DomNode.focusedIn(list.nativeElement));
    this.children.set(rows);
    if (hasFocus)
      afterNextRender(() => {
        const { activeElement, body } = list.nativeElement.ownerDocument;
        if (activeElement === body || list.nativeElement.contains(activeElement))
          list.focusFirstItem();
      }, { injector: this.injector });
  }

  private measureFolds(room: number): number {
    const widths = Array.from(this.measure().nativeElement.querySelectorAll<HTMLElement>(AddressBarResources.measureSegmentSelector), t => t.getBoundingClientRect().width);
    const width = (part: Signal<ElementRef<HTMLElement>>): number => part().nativeElement.getBoundingClientRect().width;
    return AddressFold.count(widths, width(this.measureChevron), width(this.measureMore), room - width(this.measureEnd) - width(this.lead));
  }

  private startEditing(text: string, isHistoryShown: boolean): void {
    if (!this.canEdit())
      return;
    this.text.set(text);
    this.active.set(-1);
    this.isHistoryShown.set(isHistoryShown);
    this.isOpen.set(isHistoryShown);
    if (this.isEditing())
      this.focusInput();
    else
      this.isEditing.set(true);
  }

  private enter(input: HTMLInputElement): void {
    input.focus();
    input.select();
    this.trackScroll(input);
  }

  private editAgain(): void {
    this.startEditing(this.attempt ?? this.path(), false);
  }

  private complete(label: string, input: HTMLInputElement): void {
    this.text.set(label);
    this.active.set(-1);
    this.isHistoryShown.set(false);
    input.value = label;
    input.setSelectionRange(label.length, label.length);
    this.trackScroll(input);
    this.queryChange.emit(label);
  }

  private go(path: string): void {
    if (String.isNullOrWhitespace(path))
      return;
    this.attempt = path;
    this.stopEditing(true, false);
    this.navigated.emit(path);
  }

  private stopEditing(isFocusKept: boolean, isCancelled: boolean): void {
    if (!this.isEditing())
      return;
    this.removing = null;
    this.isEditing.set(false);
    this.isOpen.set(false);
    this.isHistoryShown.set(false);
    this.roving.set(-1);
    if (isFocusKept && this.keepsFocus())
      afterNextRender(() => this.focusCurrent(), { injector: this.injector });
    this.editingEnded.emit(isCancelled);
  }

  // Ends an edit the app's canEdit turned off, cancelled; the input it removes leaves the focus on the page's body, so while the bar keeps the
  // focus it moves it to the current segment, unless the app put it somewhere on editingEnded.
  private endEditable(): void {
    if (!this.isEditing())
      return;
    this.stopEditing(false, true);
    if (this.keepsFocus())
      afterNextRender(() => {
        const { activeElement, body } = this.field().nativeElement.ownerDocument;
        if (Object.isNull(activeElement) || activeElement === body)
          this.focusCurrent();
      }, { injector: this.injector });
  }

  private focusCurrent(): void {
    this.crumbList()?.nativeElement.querySelector<HTMLElement>(AddressBarResources.rovingSelector)?.focus();
  }

  private focusInput(): void {
    this.input()?.nativeElement.focus();
  }

  private openDropdown(): void {
    const field = this.field().nativeElement;
    const overlay = new AnchoredOverlay(this.injector, Resources.dropdownPaneClass, OverlayLayerUse.KeepingFocus);
    overlay.outsidePointerEvents.subscribe(event => {
      if (!event.composedPath().includes(field))
        this.isOpen.set(false);
    });
    overlay.originLost.subscribe(() => this.isOpen.set(false));
    this.overlay = overlay;
    this.listWidth.set(field.offsetWidth);
    overlay.openTemplate(new TemplatePortal(this.dropdown(), this.viewContainer), field,
      new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, Number.parseFloat(getComputedStyle(field).paddingInlineStart), 0, false));
  }

  private closeDropdown(): void {
    this.overlay?.dispose();
    this.overlay = null;
  }
}
