/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet } from "@angular/common";
import { Component, ElementRef, Injector, LOCALE_ID, type Signal, type TemplateRef, ViewEncapsulation, type WritableSignal, afterNextRender, afterRenderEffect, computed, contentChild,
  effect, inject, input, model, output, signal, untracked, viewChild } from "@angular/core";

import "@noldova/context.core";

import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";
import { AnnouncementPoliteness } from "../../enums/announcement-politeness.js";
import { ButtonVariant } from "../../enums/button-variant.js";
import { PermissionRisk } from "../../enums/permission-risk.js";
import { PermissionStatus } from "../../enums/permission-status.js";
import type { IResizeObservers } from "../../interfaces/i-resize-observers.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import type { DrawnMeasures } from "../../models/drawn-measures.js";
import type { PermissionOption } from "../../models/permission-option.js";
import type { PermissionRequest } from "../../models/permission-request.js";
import { ResizeTokens } from "../../models/resize-tokens.js";
import { TimeFormatTokens } from "../../models/time-format-tokens.js";
import type { TimeFormats } from "../../models/time-formats.js";
import { VirtualListTokens } from "../../models/virtual-list-tokens.js";
import { Announcer } from "../../services/announcer.js";
import type { ClockTicker } from "../../services/clock-ticker.js";
import { MidnightTicker } from "../../services/midnight-ticker.js";
import { PendingPermissions } from "../../services/pending-permissions.js";
import { SharedClock } from "../../services/shared-clock.js";
import { ButtonComponent } from "../button/button.component.js";
import { PermissionCardResources } from "./permission-card.resources.js";
import { PermissionDetailsDirective } from "./permission-details.directive.js";
import { SpinnerComponent } from "../spinner/spinner.component.js";
import { ToolbarItemDirective } from "../toolbar/toolbar-item.directive.js";
import { ToolbarDirective } from "../toolbar/toolbar.directive.js";

@Component({
  selector: "nol-permission-card",
  imports: [ButtonComponent, NgTemplateOutlet, SpinnerComponent, ToolbarDirective, ToolbarItemDirective],
  templateUrl: "./permission-card.component.html",
  styleUrl: "./permission-card.component.css",
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-permission-card",
    "[class]": "riskClass()",
    "role": "group",
    "tabindex": "-1",
    "[attr.aria-labelledby]": "id + '-heading'",
    "[attr.aria-describedby]": "describedBy()"
  }
})
export class PermissionCardComponent {
  private static count: number = 0;

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector: Injector = inject(Injector);
  private readonly announcer: Announcer = inject(Announcer);
  private readonly pending: PendingPermissions = inject(PendingPermissions);
  private readonly clock: ClockTicker = inject(SharedClock).every(Resources.runningClockInterval);
  private readonly midnight: MidnightTicker = inject(SharedClock).midnight;
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly minutes: Intl.NumberFormat = new Intl.NumberFormat(inject(LOCALE_ID), { style: "unit", unit: "minute", unitDisplay: "short" });
  private readonly times: Intl.DateTimeFormat = new Intl.DateTimeFormat(inject(LOCALE_ID), { timeStyle: "short" });
  private readonly dates: Intl.DateTimeFormat = new Intl.DateTimeFormat(inject(LOCALE_ID), { dateStyle: "medium", timeStyle: "short" });
  private readonly formats: Signal<TimeFormats> = inject(TimeFormatTokens.formats);
  private readonly observers: IResizeObservers = inject(ResizeTokens.observers);
  private readonly drawnMeasures: DrawnMeasures | null = inject(VirtualListTokens.drawnMeasures, { optional: true });
  private readonly ownDetails: Signal<PermissionDetailsDirective | undefined> = contentChild(PermissionDetailsDirective);
  private readonly detailsText: Signal<ElementRef<HTMLElement> | undefined> = viewChild("details", { read: ElementRef });
  private readonly code: Signal<ElementRef<HTMLElement> | undefined> = viewChild("code", { read: ElementRef });
  private readonly moreButton: Signal<ElementRef<HTMLElement> | undefined> = viewChild("more", { read: ElementRef });
  private readonly cancelButton: Signal<ElementRef<HTMLElement> | undefined> = viewChild("cancel", { read: ElementRef });
  private readonly status: Signal<PermissionStatus> = computed(() => this.request().status);
  private readonly pendingId: Signal<string | null> = computed(() => this.status() === PermissionStatus.Pending ? this.request().id : null);
  private readonly expiresAt: Signal<number | null> = computed(() => this.request().status === PermissionStatus.Pending ? this.request().expiresAt?.getTime() ?? null : null);
  private readonly phase: Signal<Pick<PermissionRequest, "id" | "status">> = computed(() => ({ id: this.request().id, status: this.request().status }),
    { equal: (a, b) => a.id === b.id && a.status === b.status });
  private readonly endedAt: Signal<Date | null> = computed(() => {
    const { decision, status } = this.request();
    if (status === PermissionStatus.Withdrawn)
      return this.withdrawnAt();
    return Object.isNull(decision) || status !== PermissionStatus.Decided ? null : decision.decidedAt;
  });
  private readonly hasEndedToday: Signal<boolean> = computed(() => {
    const endedAt = this.endedAt();
    this.midnight.today();
    return !Object.isNull(endedAt) && MidnightTicker.dayOf(endedAt.getTime()) === MidnightTicker.dayOf(this.timeSource.now());
  });
  private readonly confirming: WritableSignal<string | null> = signal(null);
  private readonly isAnswered: WritableSignal<boolean> = signal(false);
  private readonly isWrapped: WritableSignal<boolean> = signal(false);

  protected readonly partResources: typeof PermissionCardResources = PermissionCardResources;
  protected readonly statuses: typeof PermissionStatus = PermissionStatus;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly id: string = `${PermissionCardResources.permissionCardIdPrefix}${PermissionCardComponent.count++}`;
  protected readonly isSending: Signal<boolean> = computed(() => this.request().status === PermissionStatus.Sending);
  protected readonly isOpen: Signal<boolean> = computed(() => this.request().status === PermissionStatus.Pending || this.isSending());
  protected readonly isLocked: Signal<boolean> = computed(() => this.isSending() || this.isAnswered());
  protected readonly confirmOption: Signal<PermissionOption | null> = computed(() =>
    this.request().status === PermissionStatus.Pending ? this.request().options.find(t => t.id === this.confirming()) ?? null : null);
  protected readonly defaultIndex: Signal<number> = computed(() => {
    const { defaultOption, options } = this.request();
    return Object.isNull(defaultOption) ? 0 : options.indexOf(defaultOption);
  });
  protected readonly riskClass: Signal<string | null> = computed(() => {
    const risk = this.request().risk;
    return Object.isNull(risk) ? null : PermissionCardResources.permissionRiskClasses[risk];
  });
  protected readonly requesterText: Signal<string> = computed(() => {
    const { name, kind } = this.request().requester;
    return PermissionCardResources.formatPermissionRequester(name, kind);
  });
  protected readonly describedBy: Signal<string> = computed(() => {
    const { description, kind, risk } = this.request();
    return [Object.isNull(risk) ? null : `${this.id}-risk`, `${this.id}-requester`, Object.isNull(kind) ? null : `${this.id}-kind`,
      Object.isNull(description) ? null : `${this.id}-description`].filter(t => !Object.isNull(t)).join(" ");
  });
  protected readonly expiryText: Signal<string | null> = computed(() => {
    const expiresAt = this.expiresAt();
    if (Object.isNull(expiresAt))
      return null;
    const minutes = Math.max(1, Math.ceil((expiresAt - this.clock.now()) / PermissionCardResources.permissionMinute));
    return PermissionCardResources.formatPermissionExpiry(this.minutes.format(minutes));
  });
  protected readonly outcomeText: Signal<string | null> = computed(() => {
    const endedAt = this.endedAt();
    if (Object.isNull(endedAt))
      return null;
    const { clock, full } = this.formats();
    const time = this.hasEndedToday() ? clock?.(endedAt) ?? this.times.format(endedAt) : full?.(endedAt) ?? this.dates.format(endedAt);
    const decision = this.request().decision;
    return Object.isNull(decision) ? time : PermissionCardResources.formatPermissionDecidedBy(decision.decidedBy, time);
  });
  protected readonly template: Signal<TemplateRef<unknown> | null> = computed(() => this.ownDetails()?.template ?? null);
  protected readonly lines: Signal<readonly string[]> = computed(() => Object.isNull(this.template()) ? this.request().details?.split(Resources.permissionLineBreak) ?? [] : []);
  protected readonly hasDetails: Signal<boolean> = computed(() => !Object.isNull(this.template()) || this.lines().length > 0);
  protected readonly hasMoreLines: Signal<boolean> = computed(() => this.lines().length > this.detailLines());
  protected readonly isCut: Signal<boolean> = computed(() => this.hasMoreLines() || this.isWrapped() && this.hasDetails());
  protected readonly scrollLines: Signal<number> = computed(() => Math.max(PermissionCardResources.permissionScrollLines, this.detailLines()));
  // Each line but the last keeps its line break, so the lines' elements hold the exact text to select and copy.
  protected readonly shownLines: Signal<readonly string[]> = computed(() => {
    const shown = this.hasMoreLines() && !this.detailsExpanded() ? this.lines().slice(0, this.detailLines()) : this.lines();
    return shown.map((t, i) => i < shown.length - 1 ? `${t}${Resources.permissionLineBreak}` : t);
  });

  public readonly request = input.required<PermissionRequest>();
  public readonly withdrawnAt = input<Date | null>(null);
  public readonly detailsExpanded = model<boolean>(false);
  public readonly detailLines = input<number, number>(PermissionCardResources.permissionDetailsLines, { transform: PermissionCardResources.toPermissionDetailsLines });
  public readonly decide = output<string>();

  public constructor() {
    effect(() => {
      this.phase();
      this.confirming.set(null);
      this.isAnswered.set(false);
    });
    effect(onCleanup => {
      if (Object.isNull(this.pendingId()))
        return;
      const request = untracked(() => this.request());
      const requester = untracked(() => this.requesterText());
      const politeness = this.pending.count === 0 ? AnnouncementPoliteness.Assertive : AnnouncementPoliteness.Polite;
      this.announcer.announce(PermissionCardResources.formatPermissionAnnouncement(requester, request.heading), politeness,
        { key: `${PermissionCardResources.permissionAnnouncementKeyPrefix}${request.id}` });
      onCleanup(this.pending.add());
    });
    effect(onCleanup => {
      if (!Object.isNull(this.expiresAt()))
        onCleanup(this.clock.watch());
    });
    effect(onCleanup => {
      if (this.hasEndedToday())
        onCleanup(this.midnight.watch());
    });
    // On any new phase, a new request's id too, as the confirming question it clears may have held the focus.
    effect(() => {
      this.phase();
      if (!this.hasFocus())
        return;
      afterNextRender(() => {
        if (!this.hasFocus())
          this.host.focus();
      }, { injector: this.injector });
    });
    // The button goes once the text fits, as in a wider card, so the details take its focus and the keyboard keeps its place.
    effect(() => {
      const more = untracked(() => this.moreButton())?.nativeElement;
      if (this.isCut() || Object.isUndefined(more) || more !== this.host.ownerDocument.activeElement)
        return;
      afterNextRender(() => {
        if (!this.hasFocus())
          (this.code()?.nativeElement ?? this.host).focus({ preventScroll: true });
      }, { injector: this.injector });
    });
    // A virtual list measures a row as soon as it has drawn it, so it learns first whether the details take the button's line.
    effect(() => {
      this.shownLines();
      this.template();
      this.detailLines();
      this.drawnMeasures?.add(() => {
        const text = this.detailsText()?.nativeElement;
        if (Object.isUndefined(text) || text.getClientRects().length === 0)
          return null;
        const isWrapped = this.readWrapped(text);
        return () => this.showWrapped(isWrapped);
      });
    });
    afterRenderEffect(onCleanup => {
      const text = this.detailsText()?.nativeElement;
      this.shownLines();
      if (Object.isUndefined(text))
        return;
      const observer = this.observers.create(() => this.measureDetails(text));
      observer.observe(text);
      onCleanup(() => observer.disconnect());
      this.measureDetails(text);
    });
  }

  public focus(): void {
    const { defaultOption, status } = this.request();
    const target = status === PermissionStatus.Pending && !Object.isNull(defaultOption) ? this.optionButton(defaultOption) : null;
    (target ?? this.host).focus();
  }

  protected choose(option: PermissionOption): void {
    if (this.request().status !== PermissionStatus.Pending || this.isAnswered())
      return;
    if (!this.needsConfirmation(option)) {
      this.answer(option);
      return;
    }
    this.confirming.set(option.id);
    if (this.hasFocus())
      afterNextRender(() => this.cancelButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected confirm(option: PermissionOption, event: MouseEvent): void {
    if (this.isAnswered() || event.detail > 1)
      return;
    this.leaveConfirmation(option);
    this.answer(option);
  }

  protected leaveConfirmation(option: PermissionOption): void {
    this.confirming.set(null);
    if (this.hasFocus())
      afterNextRender(() => this.optionButton(option)?.focus(), { injector: this.injector });
  }

  protected retry(option: PermissionOption): void {
    if (!this.isAnswered())
      this.answer(option);
  }

  protected confirmQuestion(option: PermissionOption): string {
    return PermissionCardResources.formatPermissionConfirmQuestion(option.scope, this.request().risk === PermissionRisk.High);
  }

  protected confirmToolbarLabel(option: PermissionOption): string {
    return Object.isNull(option.scope) ? PermissionCardResources.permissionConfirmUnscopedToolbarLabel : PermissionCardResources.permissionConfirmToolbarLabels[option.scope];
  }

  protected decidedLabel(option: PermissionOption): string {
    return Object.isNull(option.scope) ? option.label : PermissionCardResources.permissionDecidedLabels[option.effect][option.scope];
  }

  // Opened details push the options down, so the card moves only as far as it must to stay in view, and then its options, when the card is higher than the space.
  protected toggleDetails(): void {
    this.detailsExpanded.update(t => !t);
    if (this.detailsExpanded())
      afterNextRender(() => {
        for (const part of [this.host, ...this.host.querySelectorAll(".nol-permission-card-answer")])
          part.scrollIntoView({ block: DomResources.nearestEdge });
      }, { injector: this.injector });
  }

  // A fold hides what it cuts, so focus that lands there, as on a link of the app's own details, opens them.
  protected showFocused(block: HTMLElement): void {
    const end = block.getBoundingClientRect().bottom;
    const hidden = [...block.querySelectorAll<HTMLElement>(":focus")].find(t => t.getBoundingClientRect().bottom > end);
    if (this.detailsExpanded() || Object.isUndefined(hidden))
      return;
    this.detailsExpanded.set(true);
    afterNextRender(() => hidden.scrollIntoView({ block: DomResources.nearestEdge }), { injector: this.injector });
  }

  // The text keeps its whole height inside the block that cuts it, so the cut and its button never change what is measured.
  private measureDetails(text: HTMLElement): void {
    this.showWrapped(this.readWrapped(text));
  }

  private readWrapped(text: HTMLElement): boolean {
    if (text.getClientRects().length === 0)
      return untracked(this.isWrapped);
    // An app's own details needn't end at a whole line, so any part past the fold counts, but not the half pixel offsetHeight may round up by.
    const line = Number.parseFloat(getComputedStyle(text).lineHeight);
    return Object.isNull(this.template()) ? Math.round(text.offsetHeight / line) > this.detailLines() : text.offsetHeight - this.detailLines() * line > 0.5;
  }

  private showWrapped(isWrapped: boolean): boolean {
    const isChanged = isWrapped !== untracked(this.isWrapped);
    this.isWrapped.set(isWrapped);
    return isChanged;
  }

  private answer(option: PermissionOption): void {
    this.isAnswered.set(true);
    this.decide.emit(option.id);
  }

  private needsConfirmation(option: PermissionOption): boolean {
    const request = this.request();
    return request.isGuarded && option.isAllow && (option.mayLast || request.options.every(t => t.isAllow));
  }

  private hasFocus(): boolean {
    return this.host.contains(this.host.ownerDocument.activeElement);
  }

  private optionButton(option: PermissionOption): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(`[data-nol-option="${CSS.escape(option.id)}"]`);
  }
}
