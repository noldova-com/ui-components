/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type Signal, afterRenderEffect, computed, inject, input, linkedSignal, output, viewChildren } from "@angular/core";

import "@noldova/context.core";

import { Resources } from "../../../resources.js";
import { AnnouncementPoliteness } from "../../enums/announcement-politeness.js";
import { DropdownRadius } from "../../enums/dropdown-radius.js";
import { CompletionActive } from "../../models/completion-active.js";
import type { CompletionChoice } from "../../models/completion-choice.js";
import { CompletionPiece } from "../../models/completion-piece.js";
import { CompletionRun } from "../../models/completion-run.js";
import { OverlayLayerTokens } from "../../models/overlay-layer-tokens.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { Announcer } from "../../services/announcer.js";
import type { OverlayLayers } from "../../services/overlay-layers.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { CompletionListImageComponent } from "./completion-list-image.component.js";
import { CompletionListResources } from "./completion-list.resources.js";

@Component({
  selector: "nol-completion-list",
  imports: [CompletionListImageComponent, IconButtonComponent, TooltipDirective],
  templateUrl: "./completion-list.component.html",
  styleUrl: "./completion-list.component.css",
  host: {
    "class": "nol-completion-list",
    "role": "listbox",
    "[id]": "listId()",
    "[attr.aria-label]": "label()",
    "[class.nol-completion-list-code]": "isCode()",
    "[class.nol-completion-list-active-filled]": "isActiveFilled()",
    "[class.nol-dropdown-radius-small]": "radius() === radii.Small",
    "[class.nol-dropdown-radius-medium]": "radius() === radii.Medium",
    "[style.--nol-completion-list-room]": "room()",
    "(mousedown)": "$event.preventDefault()"
  }
})
export class CompletionListComponent {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly layers: OverlayLayers | null = inject(OverlayLayerTokens.layers);
  private readonly activeName: Signal<string | undefined> = computed(() => this.names()[this.active()]);
  private readonly keyTooltips: Signal<readonly TooltipDirective[]> = viewChildren("option", { read: TooltipDirective });

  protected readonly partResources: typeof CompletionListResources = CompletionListResources;
  protected readonly radii: typeof DropdownRadius = DropdownRadius;
  protected readonly tooltipSide: OverlaySide = OverlaySide.end;
  protected readonly keyed: Signal<number | null> = linkedSignal<CompletionActive, number | null>({
    source: () => new CompletionActive(this.active(), this.choices()),
    computation: (source, previous) => Object.isUndefined(previous) || previous.source.index === source.index ? null : source.index
  });

  protected readonly ids: Signal<readonly string[]> = computed(() => {
    const listId = this.listId();
    return this.choices().map((_, index) => CompletionListComponent.optionId(listId, index));
  });
  protected readonly names: Signal<readonly string[]> = computed(() => this.choices().map(t => CompletionListResources.formatCompletionOption(t.label, t.spokenNote ?? t.note)));
  protected readonly pieces: Signal<readonly (readonly CompletionPiece[])[]> = computed(() => this.choices().map(t => CompletionPiece.of(t.label, t.matches)));
  protected readonly runs: Signal<readonly CompletionRun[]> = computed(() => CompletionRun.of(this.choices()));
  protected readonly groupIds: Signal<readonly string[]> = computed(() => {
    const listId = this.listId();
    return this.runs().map(t => CompletionListResources.formatCompletionGroupId(listId, t.first));
  });
  protected readonly removeHintId: Signal<string> = computed(() => CompletionListResources.formatCompletionRemoveHintId(this.listId()));
  protected readonly descriptionIds: Signal<readonly string[]> = computed(() => this.ids().map(t => CompletionListResources.formatCompletionDescriptionId(t)));
  protected readonly describedBy: Signal<readonly (string | null)[]> = computed(() => {
    const listId = this.listId();
    const removeHintId = this.removeHintId();
    return this.choices().map((t, index) => CompletionListResources.formatCompletionDescribedBy(
      Object.isNull(t.description) ? null : CompletionListResources.formatCompletionDescriptionId(CompletionListComponent.optionId(listId, index)), t.isRemovable ? removeHintId : null));
  });
  protected readonly hasRemovable: Signal<boolean> = computed(() => this.choices().some(t => t.isRemovable));
  protected readonly room: Signal<string | null> = computed(() => {
    const maxHeight = this.maxHeight();
    return Object.isNull(maxHeight) ? null : CompletionListResources.formatCompletionListRoom(maxHeight);
  });

  public readonly choices = input.required<readonly CompletionChoice[]>();
  public readonly active = input.required<number>();
  public readonly listId = input.required<string>();
  public readonly label = input.required<string>();
  public readonly isCode = input<boolean>(false);
  public readonly maxHeight = input<number | null>(null);
  public readonly removeLabel = input<(label: string) => string>(() => CompletionListResources.completionRemoveLabel);
  public readonly isActiveFilled = input<boolean>(false);
  public readonly radius = input<DropdownRadius>(DropdownRadius.Large);
  public readonly chosen = output<CompletionChoice>();
  public readonly removed = output<CompletionChoice>();

  public constructor() {
    afterRenderEffect(() => {
      const row = this.host.querySelector<HTMLElement>(`#${CSS.escape(CompletionListComponent.optionId(this.listId(), this.active()))}`);
      if (!Object.isNull(row))
        CompletionListComponent.reveal(this.host, row);
    });
    afterRenderEffect(() => {
      const keyed = this.keyed();
      this.keyTooltips().forEach((tooltip, index) => {
        if (index === keyed)
          tooltip.show();
        else
          tooltip.hide();
      });
    });
    // The field names its list's active row by an id, which doesn't reach into another document, so a screen reader is told of the row instead.
    const layers = this.layers;
    if (!Object.isNull(layers)) {
      const announcer = inject(Announcer);
      afterRenderEffect(() => {
        const name = this.activeName();
        if (!Object.isUndefined(name) && !layers.isInPage(this.host))
          announcer.announce(name, AnnouncementPoliteness.Assertive);
      });
    }
  }

  protected keyTooltipOf(choice: CompletionChoice): string {
    return Resources.formatJoinedTooltip(choice.label, choice.description);
  }

  protected remove(event: Event, choice: CompletionChoice): void {
    event.stopPropagation();
    this.removed.emit(choice);
  }

  public static optionId(listId: string, index: number): string {
    return CompletionListResources.formatCompletionOptionId(listId, index);
  }

  private static reveal(list: HTMLElement, row: HTMLElement): void {
    const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientTop + list.scrollTop;
    const bottom = top + row.offsetHeight;
    if (top < list.scrollTop)
      list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  }
}
