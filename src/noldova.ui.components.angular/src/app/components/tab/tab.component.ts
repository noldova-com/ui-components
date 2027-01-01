/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { AriaDescriber } from "@angular/cdk/a11y";
import { Component, DOCUMENT, DestroyRef, ElementRef, type Signal, ViewEncapsulation, type WritableSignal, afterRenderEffect, computed, inject, input, linkedSignal, output, untracked,
  viewChild, viewChildren } from "@angular/core";

import { TabMarkerPlacement } from "../../enums/tab-marker-placement.js";
import { ComposingKey } from "../../models/composing-key.js";
import { DomType } from "../../models/dom-type.js";
import type { IconName } from "../../models/icon-name.js";
import type { TabButton } from "../../models/tab-button.js";
import type { TabMarker } from "../../models/tab-marker.js";
import type { TabStatus } from "../../models/tab-status.js";
import { TooltipDefaults } from "../../models/tooltip-defaults.js";
import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";
import { SpinnerComponent } from "../spinner/spinner.component.js";
import { TabResources } from "./tab.resources.js";
import { TextFieldComponent } from "../text-field/text-field.component.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { ViewBadgeComponent } from "../view-badge/view-badge.component.js";

@Component({
  selector: "nol-tab",
  imports: [SpinnerComponent, TextFieldComponent, TooltipDirective, ViewBadgeComponent],
  templateUrl: "./tab.component.html",
  styleUrl: "./tab.component.css",
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: TooltipDefaults, useValue: TabResources.tabTooltip }],
  hostDirectives: [{ directive: TooltipDirective, inputs: ["nolTooltip: label"] }],
  host: {
    "class": "nol-tab",
    "role": "tab",
    "[attr.aria-label]": "accessibleName()",
    "[attr.aria-selected]": "selected()",
    "[attr.aria-busy]": "working() && !waiting() || null",
    "[attr.tabindex]": "selected() ? 0 : -1",
    "[class.nol-tab-selected]": "selected()",
    "[class.nol-tab-preview]": "preview()",
    "[class.nol-tab-working]": "working() && !hasLeadingMark()",
    "[class.nol-tab-close-marked]": "closeMarker() !== null",
    "[class.nol-tab-close-shown]": "closeShown()",
    "[class.nol-tab-button-room]": "buttonRoom()",
    "[class.nol-tab-underlined]": "underline() !== null",
    "[class.nol-tab-waiting]": "waiting() && !hasLeadingMark()",
    "[class.nol-tab-noted]": "hasNoteDot() && !hasLeadingMark()",
    "[class.nol-tab-dimmed]": "dimmed() !== null",
    "[class.nol-tab-editing]": "editing()",
    "(click)": "activate.emit()",
    "(keydown.enter)": "activate.emit()",
    "(keydown.space)": "onSpace($event)",
    "(keydown.delete)": "requestClose()",
    "(mousedown)": "onMouseDown($event)",
    "(auxclick)": "onAuxiliaryClick($event)"
  }
})
export class TabComponent {
  protected readonly resources: typeof Resources = Resources;
  protected readonly partResources: typeof TabResources = TabResources;
  protected readonly startMarker: Signal<TabMarker | null> = computed(() => this.marker()?.placement === TabMarkerPlacement.Start ? this.marker() : null);
  protected readonly closeMarker: Signal<TabMarker | null> = computed(() => this.marker()?.placement === TabMarkerPlacement.Close ? this.marker() : null);
  protected readonly closeLabel: Signal<string> = computed(() => {
    const close = Resources.formatCloseTab(this.label());
    const marker = this.closeMarker();
    return Object.isNull(marker) ? close : TabResources.formatMarkedClose(marker.label, close);
  });
  protected readonly accessibleName: Signal<string> = computed(() => [this.dimmed(), this.status()?.description, this.marker()?.label, this.underline(), this.badge(), this.button()?.description,
    this.waiting() ? TabResources.tabWaitingDescription : this.note()].reduce<string>((name, part) => Object.isNullOrUndefined(part) ? name : TabResources.formatBadged(name, part), this.label()));
  // Editing keeps the title its whole box, so the field has the room it promises.
  protected readonly shownButton: Signal<TabButton | null> = computed(() => this.editing() ? null : this.button());
  protected readonly hasNoteDot: Signal<boolean> = computed(() => !Object.isNull(this.note()) && !this.waiting());
  protected readonly hasWorkDot: Signal<boolean> = computed(() => this.hasNoteDot() || this.workDot() && (this.working() || this.waiting()));
  protected readonly hasLeadingSpinner: Signal<boolean> = computed(() => this.leadingSpinner() && this.working() && !this.waiting() && !this.hasWorkDot());
  protected readonly hasLeadingDot: Signal<boolean> = computed(() => this.leadingSpinner() && this.hasWorkDot());
  protected readonly hasLeadingMark: Signal<boolean> = computed(() => this.hasLeadingSpinner() || this.hasLeadingDot());
  protected readonly hasImage: Signal<boolean> = computed(() => !Object.isNull(this.image()) || !Object.isNull(this.imageGlyph()));
  protected readonly shownImageGlyph: Signal<string | null> = computed(() => this.imageGlyph() ?? (Object.isNull(this.image()) ? null : TabResources.tabImageGlyph));
  protected readonly isImageLoaded: WritableSignal<boolean> = linkedSignal({ source: () => this.image(), computation: () => false });

  protected readonly title: Signal<string> = computed(() => TabResources.formatLine(this.label()));

  // What the field holds, an input method's unfinished text included: the label is as wide as it.
  protected readonly typed: WritableSignal<string> = linkedSignal({ source: () => this.editing(), computation: () => untracked(this.title) });

  public readonly label = input.required<string>();
  public readonly icon = input<IconName>();
  public readonly selected = input<boolean>(false);
  public readonly preview = input<boolean>(false);
  public readonly working = input<boolean>(false);
  public readonly waiting = input<boolean>(false);
  public readonly closable = input<boolean>(true);
  public readonly closeShown = input<boolean>(false);
  public readonly badge = input<string | null>(null);
  public readonly badgeCount = input<number | null>(null);
  public readonly image = input<string | null>(null);
  public readonly imageGlyph = input<IconName | null>(null);
  public readonly status = input<TabStatus | null>(null);
  public readonly leadingSpinner = input<boolean>(false);
  public readonly workDot = input<boolean>(false);
  public readonly note = input<string | null>(null);
  public readonly dimmed = input<string | null>(null);
  public readonly marker = input<TabMarker | null>(null);
  public readonly button = input<TabButton | null>(null);
  public readonly buttonRoom = input<boolean>(false);
  public readonly underline = input<string | null>(null);
  public readonly editing = input<boolean>(false);
  public readonly activate = output<void>();
  public readonly close = output<void>();
  public readonly buttonPress = output<void>();
  public readonly labelKept = output<string>();
  public readonly labelCancelled = output<void>();

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document: Document = inject(DOCUMENT);
  private readonly fieldElement: Signal<ElementRef<HTMLInputElement> | undefined> = viewChild("field", { read: ElementRef });
  // The same field, or none while the title isn't edited.
  private readonly shownFields: Signal<readonly ElementRef<HTMLInputElement>[]> = viewChildren("field", { read: ElementRef });
  private isSettled: boolean = false;
  private readonly onMenuFocusLeft: (event: Event) => void = event => this.leaveMenu(event);
  private hadField: boolean = false;
  // Whether the field had the focus when the app left the mode: a blur while editing, as the person clicks elsewhere, clears it, while the blur of
  // the field's removal, once the mode is left, keeps it.
  private isFieldFocused: boolean = false;

  public constructor() {
    inject(DestroyRef).onDestroy(() => this.stopWaitingOnMenu());
    const describer = inject(AriaDescriber);
    afterRenderEffect(onCleanup => {
      if (!this.preview())
        return;
      describer.describe(this.host, TabResources.previewDescription);
      onCleanup(() => describer.removeDescription(this.host, TabResources.previewDescription));
    });
    afterRenderEffect(() => {
      const field = this.fieldElement()?.nativeElement;
      const hadField = this.hadField;
      this.hadField = !Object.isUndefined(field);
      this.stopWaitingOnMenu();
      if (Object.isUndefined(field)) {
        const { activeElement, body } = this.host.ownerDocument;
        if (hadField && this.isFieldFocused && (Object.isNull(activeElement) || activeElement === body))
          this.host.focus();
        this.isFieldFocused = false;
        return;
      }
      this.isSettled = false;
      field.value = untracked(this.typed);
      field.focus();
      field.select();
    });
    afterRenderEffect(() => {
      this.typed();
      if (this.editing())
        this.host.scrollIntoView({ block: DomResources.nearestEdge, inline: DomResources.nearestEdge });
    });
  }

  protected onSpace(event: Event): void {
    event.preventDefault();
    this.activate.emit();
  }

  protected onMouseDown(event: MouseEvent): void {
    if (event.button === Resources.middleButton)
      event.preventDefault();
  }

  protected onAuxiliaryClick(event: MouseEvent): void {
    if (event.button !== Resources.middleButton)
      return;
    event.preventDefault();
    this.requestClose();
  }

  protected onCloseClick(event: MouseEvent): void {
    event.stopPropagation();
    this.requestClose();
  }

  protected onButtonClick(event: MouseEvent): void {
    event.stopPropagation();
    this.buttonPress.emit();
  }

  protected onFieldInput(): void {
    for (const { nativeElement } of this.shownFields())
      this.typed.set(nativeElement.value);
  }

  protected onFieldKeyDown(event: KeyboardEvent): void {
    event.stopPropagation();
    if (ComposingKey.isComposing(event))
      return;
    if (event.key === Resources.enterKey) {
      event.preventDefault();
      this.keep();
    }
    else if (event.key === DomResources.escapeKey) {
      event.preventDefault();
      this.settle(() => this.labelCancelled.emit());
    }
  }

  protected onFieldFocus(): void {
    this.isFieldFocused = true;
  }

  protected onFieldBlur(event: FocusEvent): void {
    if (this.editing())
      this.isFieldFocused = false;
    if (TabComponent.isMenu(event.relatedTarget))
      this.document.addEventListener(DomResources.focusInEvent, this.onMenuFocusLeft);
    else
      this.keep();
  }

  protected keep(): void {
    const field = this.fieldElement()?.nativeElement;
    if (this.editing() && !Object.isUndefined(field))
      this.settle(() => this.labelKept.emit(field.value.trim()));
  }

  protected requestClose(): void {
    if (this.closable())
      this.close.emit();
  }

  private static isMenu(target: EventTarget | null): boolean {
    return DomType.is(target, Element) && !Object.isNull(target.closest(TabResources.menuPaneSelector));
  }

  private leaveMenu(event: Event): void {
    if (TabComponent.isMenu(event.target))
      return;
    this.stopWaitingOnMenu();
    if (event.target !== this.fieldElement()?.nativeElement)
      this.keep();
  }

  private stopWaitingOnMenu(): void {
    this.document.removeEventListener(DomResources.focusInEvent, this.onMenuFocusLeft);
  }

  private settle(report: () => void): void {
    if (this.isSettled)
      return;
    this.isSettled = true;
    report();
  }
}
