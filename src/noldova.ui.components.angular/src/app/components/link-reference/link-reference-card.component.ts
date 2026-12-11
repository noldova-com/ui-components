/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet } from "@angular/common";
import { Component, DestroyRef, type InputSignal, LOCALE_ID, type OutputEmitterRef, type Signal, computed, inject, input, output } from "@angular/core";

import "@noldova/context.core";

import { AvatarSize } from "../../enums/avatar-size.js";
import type { LinkReference } from "../../models/link-reference.js";
import { LinkReferenceAge } from "../../models/link-reference-age.js";
import { LinkReferencePlace } from "../../models/link-reference-place.js";
import type { LinkReferenceState } from "../../models/link-reference-state.js";
import type { LinkReferenceStatus } from "../../models/link-reference-status.js";
import { LinkMenuEvent } from "../../models/link-menu-event.js";
import { LinkOpenEvent } from "../../models/link-open-event.js";
import { MessageTime } from "../../models/message-time.js";
import { TimeFormatTokens } from "../../models/time-format-tokens.js";
import type { TimeFormats } from "../../models/time-formats.js";
import type { ClockTicker } from "../../services/clock-ticker.js";
import { SharedClock } from "../../services/shared-clock.js";
import { Resources } from "../../../resources.js";
import { AvatarComponent } from "../avatar/avatar.component.js";
import { LinkReferenceCardResources } from "./link-reference-card.resources.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { LinkReferenceImageComponent } from "./link-reference-image.component.js";
import { LinkReferenceWorkItemStateComponent } from "./link-reference-work-item-state.component.js";

@Component({
  selector: "nol-link-reference-card",
  imports: [AvatarComponent, LinkReferenceImageComponent, LinkReferenceWorkItemStateComponent, NgTemplateOutlet, TooltipDirective],
  templateUrl: "./link-reference-card.component.html",
  styleUrl: "./link-reference-card.component.css",
  host: {
    "class": "nol-link-reference-card",
    "(contextmenu)": "openCardMenu($event)",
    "[class.nol-link-reference-card-in-message]": "isInMessage()",
    "[style.--nol-link-reference-state]": "stateColor()",
    "[style.--nol-link-reference-state-background]": "stateBackground()"
  }
})
export class LinkReferenceCardComponent {
  private readonly locale: string = inject(LOCALE_ID);
  private readonly clock: ClockTicker = inject(SharedClock).every(Resources.messageClockInterval);
  private readonly formats: Signal<TimeFormats> = inject(TimeFormatTokens.formats);
  private linkMenuEvent: MouseEvent | null = null;

  protected readonly resources: typeof Resources = Resources;
  protected readonly partResources: typeof LinkReferenceCardResources = LinkReferenceCardResources;
  protected readonly avatarSizes: typeof AvatarSize = AvatarSize;
  protected readonly stateColor: Signal<string> = computed(() => Resources.formatLightDark(this.state().light.color, this.state().dark.color));
  protected readonly stateBackground: Signal<string> = computed(() => Resources.formatLightDark(this.state().light.background, this.state().dark.background));
  protected readonly age: Signal<LinkReferenceAge | null> = computed(() => {
    const time = this.reference().time;
    if (Object.isNull(time))
      return null;
    const times = MessageTime.of(this.locale, false);
    return new LinkReferenceAge(times.shortRelativeOf(time, this.clock.now()), this.formats().full?.(time) ?? times.absoluteOf(time));
  });
  protected readonly locationTooltip: Signal<string> = computed(() => {
    const tooltip = this.reference().locationTooltip;
    return Object.isNull(tooltip) ? String.empty : tooltip;
  });
  protected readonly hasFoot: Signal<boolean> = computed(() => {
    const { author, diff, comments, duration, action, statuses, footnote, workItemState } = this.reference();
    return !Object.isNull(author) || !Object.isNull(diff) || !Object.isNull(comments) || !Object.isNull(duration) || !Object.isNull(action) || statuses.length > 0
      || !Object.isNull(footnote) || !Object.isNull(workItemState);
  });

  protected readonly place: Signal<LinkReferencePlace | null> = computed(() => {
    const location = this.reference().location;
    if (Object.isNull(location))
      return null;
    const space = location.lastIndexOf(LinkReferenceCardResources.linkReferenceLocationSeparator);
    const number = location.slice(space + 1);
    if (space <= 0 || !LinkReferenceCardResources.linkReferenceNumberPattern.test(number))
      return new LinkReferencePlace(location, null, LinkReferenceCardComponent.wordsOf(location));
    const name = location.slice(0, space);
    return new LinkReferencePlace(name, number, LinkReferenceCardComponent.wordsOf(name));
  });
  public readonly reference: InputSignal<LinkReference> = input.required<LinkReference>();
  public readonly state: InputSignal<LinkReferenceState> = input.required<LinkReferenceState>();
  public readonly isInMessage: InputSignal<boolean> = input<boolean>(false);
  public readonly linkActivate: OutputEmitterRef<LinkOpenEvent> = output<LinkOpenEvent>();
  public readonly linkMenu: OutputEmitterRef<LinkMenuEvent> = output<LinkMenuEvent>();

  public constructor() {
    inject(DestroyRef).onDestroy(this.clock.watch());
  }

  protected toneOf(status: LinkReferenceStatus): string | null {
    const tone = status.tone;
    return Object.isNull(tone) ? null : Resources.formatLightDark(tone.light, tone.dark);
  }

  protected activate(event: MouseEvent | KeyboardEvent, href: string): void {
    event.preventDefault();
    this.linkActivate.emit(new LinkOpenEvent(href, event));
  }

  protected activateKey(event: KeyboardEvent, href: string): void {
    if (event.key === Resources.enterKey)
      this.activate(event, href);
  }

  protected openMenu(event: MouseEvent, href: string): void {
    this.linkMenuEvent = event;
    this.linkMenu.emit(new LinkMenuEvent(href, event, true));
  }

  protected openCardMenu(event: MouseEvent): void {
    const href = this.reference().itemHref;
    if (event !== this.linkMenuEvent && !Object.isNull(href))
      this.openMenu(event, href);
  }

  protected activateAuxiliary(event: MouseEvent, href: string): void {
    if (event.button === Resources.middleButton)
      this.activate(event, href);
  }

  private static wordsOf(name: string): readonly (readonly string[])[] {
    return name.split(LinkReferenceCardResources.linkReferenceWordPattern).map(t => t.split(LinkReferenceCardResources.linkReferencePathPattern));
  }
}
