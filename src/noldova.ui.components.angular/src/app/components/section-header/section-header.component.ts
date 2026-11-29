/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet } from "@angular/common";
import { Component, type Signal, computed, contentChildren, input, model } from "@angular/core";

import { SectionHeaderCaretPosition } from "../../enums/section-header-caret-position.js";
import type { IconName } from "../../models/icon-name.js";
import { SectionHeaderActionDirective } from "./section-header-action.directive.js";
import { SectionHeaderDetailDirective } from "./section-header-detail.directive.js";
import { SectionHeaderResources } from "./section-header.resources.js";

@Component({
  selector: "nol-section-header",
  templateUrl: "./section-header.component.html",
  styleUrl: "./section-header.component.css",
  imports: [NgTemplateOutlet],
  host: {
    "class": "nol-section-header",
    "[attr.role]": "hasEnd() ? null : 'heading'",
    "[attr.aria-level]": "hasEnd() ? null : level()",
    "[class.nol-section-header-with-actions]": "hasEnd()",
    "[class.nol-section-header-actions-shown]": "actionsShown()",
    "[class.nol-section-header-caret-start]": "caretAtStart()",
    "[class.nol-section-header-with-icon]": "!!icon()",
    "[class.nol-section-header-collapsible]": "collapsible()",
    "[class.nol-section-header-uppercase]": "uppercase()",
    "[class.nol-section-header-quiet]": "quiet()",
    "[class.nol-section-header-collapsed]": "collapsible() && !expanded()"
  }
})
export class SectionHeaderComponent {
  protected readonly partResources: typeof SectionHeaderResources = SectionHeaderResources;

  public readonly label = input.required<string>();
  public readonly level = input<number>(SectionHeaderResources.sectionHeaderLevel);
  public readonly icon = input<IconName | null>(null);
  public readonly collapsible = input<boolean>(false);
  public readonly uppercase = input<boolean>(false);
  public readonly quiet = input<boolean>(false);
  public readonly controls = input<string | null>(null);
  public readonly actionsShown = input<boolean>(false);
  public readonly caretPosition = input<SectionHeaderCaretPosition>(SectionHeaderCaretPosition.End);
  public readonly expanded = model<boolean>(true);

  private readonly actions: Signal<readonly SectionHeaderActionDirective[]> = contentChildren(SectionHeaderActionDirective);
  private readonly details: Signal<readonly SectionHeaderDetailDirective[]> = contentChildren(SectionHeaderDetailDirective);
  protected readonly hasActions: Signal<boolean> = computed(() => this.actions().length > 0);
  protected readonly hasDetail: Signal<boolean> = computed(() => this.details().length > 0);
  protected readonly hasEnd: Signal<boolean> = computed(() => this.hasActions() || this.hasDetail());
  protected readonly caretAtStart: Signal<boolean> = computed(() => this.caretPosition() === SectionHeaderCaretPosition.Start);

  protected toggle(): void {
    this.expanded.set(!this.expanded());
  }
}
