/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet, isPlatformBrowser } from "@angular/common";
import { Component, DestroyRef, ElementRef, ErrorHandler, Injector, PLATFORM_ID, type Signal, type TemplateRef, ViewEncapsulation, type WritableSignal,
  afterNextRender, afterRenderEffect, computed, contentChild, effect, inject, input, model, output, signal, untracked, viewChild, viewChildren } from "@angular/core";

import "@noldova/context.core";

import { Resources } from "../../../resources.js";
import { DomResources } from "../../../dom-resources.js";
import { CopyResources } from "../../../copy-resources.js";
import { AnnouncementPoliteness } from "../../enums/announcement-politeness.js";
import { CopyState } from "../../enums/copy-state.js";
import { ToolCallKind } from "../../enums/tool-call-kind.js";
import { ToolCallOutputState } from "../../enums/tool-call-output-state.js";
import { ToolCallStatus } from "../../enums/tool-call-status.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import type { IToolCallOutputContext } from "../../interfaces/i-tool-call-output-context.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import type { DrawnMeasures } from "../../models/drawn-measures.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { RowAnswer } from "../../models/row-answer.js";
import { ScrollEndFollower } from "../../models/scroll-end-follower.js";
import { TerminalOutputFeed } from "../../models/terminal-output-feed.js";
import type { TerminalOutputLine } from "../../models/terminal-output-line.js";
import { TerminalOutputPalette } from "../../models/terminal-output-palette.js";
import { TerminalOutputSegment } from "../../models/terminal-output-segment.js";
import { TextCut } from "../../models/text-cut.js";
import { ThemeChangeWatch } from "../../models/theme-change-watch.js";
import { ToolCallFit } from "../../models/tool-call-fit.js";
import type { ToolCall } from "../../models/tool-call.js";
import { ToolCallViews } from "../../models/tool-call-views.js";
import { VirtualListTokens } from "../../models/virtual-list-tokens.js";
import { Announcer } from "../../services/announcer.js";
import { ClipboardWriter } from "../../services/clipboard-writer.js";
import type { ClockTicker } from "../../services/clock-ticker.js";
import { DurationFormatter } from "../../services/duration-formatter.js";
import { SharedClock } from "../../services/shared-clock.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { SpinnerComponent } from "../spinner/spinner.component.js";
import { StepRowComponent } from "../step-row/step-row.component.js";
import { ToolCallComponentResources } from "./tool-call-component.resources.js";
import { TemplateViewDirective } from "../template-view/template-view.directive.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { ToolCallCodeDirective } from "./tool-call-code.directive.js";
import { ToolCallOutputDirective } from "./tool-call-output.directive.js";

@Component({
  selector: "nol-tool-call",
  imports: [IconButtonComponent, NgTemplateOutlet, SpinnerComponent, StepRowComponent, TemplateViewDirective, ToolCallCodeDirective, TooltipDirective],
  templateUrl: "./tool-call.component.html",
  styleUrl: "./tool-call.component.css",
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-tool-call",
    "[class.nol-tool-call-expanded]": "isExpanded() && !isStatic()",
    "[class.nol-tool-call-static]": "isStatic()",
    "[class.nol-tool-call-fold-extras]": "fit() >= 1",
    "[class.nol-tool-call-fold-status]": "fit() >= 2",
    "[class.nol-tool-call-fold-kind]": "fit() >= 3",
    "[class.nol-tool-call-unindented]": "isCapped()",
    "[class.nol-tool-call-compact]": "compact() && !plain() && !quiet() && !stateAfterTitle()",
    "[class.nol-tool-call-names-state]": "namesState()",
    "[class.nol-tool-call-plain]": "plain()",
    "[class.nol-tool-call-quiet]": "isQuiet()",
    "(keydown.escape)": "leave($event)"
  }
})
export class ToolCallComponent {
  private static count: number = 0;

  private readonly parent: ToolCallComponent | null = inject(ToolCallComponent, { optional: true, skipSelf: true });
  private readonly injector: Injector = inject(Injector);
  private readonly clipboard: ClipboardWriter = inject(ClipboardWriter);
  private readonly announcer: Announcer = inject(Announcer);
  private readonly errors: ErrorHandler = inject(ErrorHandler);
  private readonly clock: ClockTicker = inject(SharedClock).every(Resources.runningClockInterval);
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly durations: DurationFormatter = inject(DurationFormatter);
  private readonly ownOutput: Signal<ToolCallOutputDirective | undefined> = contentChild(ToolCallOutputDirective);
  private readonly outputArea: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("output");
  private readonly retryButton: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("retryButton");
  private readonly childList: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("children");
  private readonly titleText: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("title");
  private readonly header: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("header");
  private readonly inputArea: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("inputArea");
  private readonly nestedCards: Signal<readonly ToolCallComponent[]> = viewChildren(ToolCallComponent);
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly drawnMeasures: DrawnMeasures | null = inject(VirtualListTokens.drawnMeasures, { optional: true });
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private isFitQueued: boolean = false;
  private readonly foldedNeed: WritableSignal<number> = signal(0);
  private readonly headerRoom: WritableSignal<number> = signal(Number.POSITIVE_INFINITY);
  private readonly levelInset: WritableSignal<number> = signal(0);
  private readonly indentedRoom: Signal<number> = computed(() => Object.isNull(this.parent) ? this.headerRoom() : this.parent.indentedRoom() - this.levelInset());
  private readonly treeNeed: Signal<number> = computed(() => Math.max(this.foldedNeed(), ...this.nestedCards().map(t => t.treeNeed())));
  private readonly isTitleCut: WritableSignal<boolean> = signal(false);
  private readonly startedAt: Signal<number | null> = computed(() => this.call().status === ToolCallStatus.Running ? this.call().startedAt?.getTime() ?? null : null);
  private readonly heldOutput: Signal<string | null> = computed(() => this.call().output);
  private readonly copyTimers: Map<WritableSignal<CopyState>, () => void> = new Map();
  private isDestroyed: boolean = false;
  private lastCall: ToolCall | null = null;
  private lastOutput: string | null = null;
  private isRetryingFromFocus: boolean = false;
  private readonly answer: RowAnswer = new RowAnswer(this.host, this.injector);
  private isRetryLoading: boolean = false;
  private follower: ScrollEndFollower = new ScrollEndFollower(ToolCallComponentResources.toolCallFollowDistance);
  private readonly feed: TerminalOutputFeed = new TerminalOutputFeed();
  private readonly palette: WritableSignal<TerminalOutputPalette | null> = signal(null, { equal: TerminalOutputPalette.same });
  private themes: ThemeChangeWatch | null = null;
  private paletteBackground: string = String.empty;
  private followedArea: HTMLElement | null = null;
  private startedArea: HTMLElement | null = null;

  protected readonly resources: typeof Resources = Resources;
  protected readonly copyResources: typeof CopyResources = CopyResources;
  protected readonly isInBrowser: boolean = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly partResources: typeof ToolCallComponentResources = ToolCallComponentResources;
  protected readonly states: typeof ToolCallOutputState = ToolCallOutputState;
  protected readonly copyStates: typeof CopyState = CopyState;
  protected readonly id: string = `${ToolCallComponentResources.toolCallIdPrefix}${ToolCallComponent.count++}`;
  protected readonly depth: number = Object.isNull(this.parent) ? 0 : this.parent.depth + 1;
  protected readonly isCapped: Signal<boolean> = computed(() => !Object.isNull(this.parent) && !this.parent.isFlat() && this.indentedRoom() < this.treeNeed());
  protected readonly showsDepth: Signal<boolean> = computed(() => this.parent?.isFlat() === true || this.isCapped());
  protected readonly isFlat: Signal<boolean> = computed(() => this.depth >= (this.plain() ? ToolCallComponentResources.toolCallPlainIndentDepth : ToolCallComponentResources.toolCallIndentDepth) || this.showsDepth());
  protected readonly inputCopy: WritableSignal<CopyState> = signal(CopyState.Ready);
  protected readonly outputCopy: WritableSignal<CopyState> = signal(CopyState.Ready);
  protected readonly outputTemplate: Signal<TemplateRef<IToolCallOutputContext> | null> = computed(() => this.ownOutput()?.template ?? this.parent?.outputTemplate() ?? null);
  protected readonly control: Signal<TemplateRef<IToolCallOutputContext> | null> = computed(() => this.call().hasOutputControl ? this.outputTemplate() : null);
  protected readonly isExpanded: Signal<boolean> = computed(() => this.views().isExpanded(this.call()));
  protected readonly toggleResizesRow: Signal<string> = computed(() => !this.isExpanded() && this.lacksOutput(this.call()) ? Resources.resizesRowLater : String.empty);
  protected readonly isQuiet: Signal<boolean> = computed(() => this.quiet() && !this.plain());
  protected readonly namesState: Signal<boolean> = computed(() => this.stateAfterTitle() && !this.plain() && !this.quiet());
  protected readonly isRunning: Signal<boolean> = computed(() => this.call().status === ToolCallStatus.Running);
  protected readonly target: Signal<TextCut | null> = computed(() => {
    const target = this.call().target;
    return Object.isNull(target) ? null : TextCut.atLastSeparator(target);
  });
  protected readonly durationText: Signal<string | null> = computed(() => {
    const startedAt = this.startedAt();
    const duration = Object.isNull(startedAt) ? this.call().duration : this.clock.now() - startedAt;
    return Object.isNull(duration) ? null : this.compact() || this.isQuiet() ? this.durations.formatShort(duration) : this.durations.format(duration);
  });
  protected readonly fit: WritableSignal<number> = signal(0);
  protected readonly hasDuration: Signal<boolean> = computed(() => !Object.isNull(this.durationText()));
  protected readonly terminalLines: Signal<readonly TerminalOutputLine[] | null> = computed(() => {
    const call = this.call();
    return Object.isNull(call.outputLanguage) ? this.feed.linesOf(call.output ?? String.empty) : null;
  });
  protected readonly copiedOutput: Signal<string | null> = computed(() => this.terminalLines()?.map(t => t.text).join(Resources.toolCallLineBreak) ?? null);
  protected readonly lines: Signal<readonly string[]> = computed(() => {
    const terminal = this.terminalLines();
    if (!Object.isNull(terminal))
      return (terminal.length > 1 && terminal.at(-1)?.text === String.empty ? terminal.slice(0, -1) : terminal).map(t => t.text);
    const output = this.call().output ?? String.empty;
    if (output === String.empty)
      return [];
    return (output.endsWith(Resources.toolCallLineBreak) ? output.slice(0, -1) : output).split(Resources.toolCallLineBreak);
  });
  protected readonly hasScrollAreas: Signal<boolean> = computed(() => this.plain() || this.isQuiet());
  protected readonly isScrolling: Signal<boolean> = computed(() => this.hasScrollAreas() || this.views().showsAllLines(this.call()));
  protected readonly inputOverflows: WritableSignal<boolean> = signal(false);
  protected readonly outputOverflows: WritableSignal<boolean> = signal(false);
  protected readonly isOutputFocusable: Signal<boolean> = computed(() => this.hasScrollAreas() ? this.outputOverflows() : this.isScrolling());
  protected readonly isCut: Signal<boolean> = computed(() => !this.isScrolling() && this.lines().length > this.outputLines());
  protected readonly lacksRest: Signal<boolean> = computed(() => this.call().hasMoreOutput || this.lines().length === 0);
  protected readonly isRestLoading: Signal<boolean> = computed(() => this.call().hasMoreOutput && this.call().outputState === ToolCallOutputState.Loading);
  protected readonly isRestLate: WritableSignal<boolean> = signal(false);
  protected readonly fullResizesRow: Signal<string> = computed(() => this.isCut() ? String.empty : Resources.resizesRowLater);
  protected readonly copyOutputLabels: Signal<Readonly<Record<CopyState, string>>> = computed(() =>
    this.call().hasMoreOutput ? ToolCallComponentResources.toolCallCopyPartLabels : ToolCallComponentResources.toolCallCopyOutputLabels);
  protected readonly shownOutput: Signal<string> = computed(() => (this.isCut() ? this.lines().slice(0, this.outputLines()) : this.lines()).join(Resources.toolCallLineBreak));
  protected readonly segments: Signal<readonly TerminalOutputSegment[] | null> = computed(() => {
    const terminal = this.terminalLines();
    return Object.isNull(terminal) ? null : TerminalOutputSegment.of(terminal.slice(0, this.lines().length).slice(0, this.isCut() ? this.outputLines() : undefined), this.palette());
  });
  protected readonly outputCode: Signal<string | null> = computed(() => Object.isNull(this.call().outputLanguage) ? null : this.shownOutput());
  protected readonly hasOutput: Signal<boolean> = computed(() => !Object.isNull(this.control()) || this.lines().length > 0 || this.call().hasMoreOutput || ToolCallComponent.isPending(this.call().outputState));
  protected readonly isBare: Signal<boolean> = computed(() => {
    const call = this.call();
    return call.outputState === ToolCallOutputState.None && Object.isNull(this.bodyError()) && Object.isNull(call.input) && !this.hasOutput() && call.children.length === 0;
  });
  protected readonly isStatic: Signal<boolean> = computed(() => this.isBare() && !this.isTitleCut());
  protected readonly hasBody: Signal<boolean> = computed(() => {
    const call = this.call();
    return !Object.isNull(this.bodyError()) || !Object.isNull(call.input) || this.hasOutput() || call.children.length > 0;
  });
  protected readonly shownChildren: Signal<readonly ToolCall[]> = computed(() => this.shownChildrenOf(this.call()));
  protected readonly moreChildren: Signal<number> = computed(() => Math.min(this.childrenStep(), this.call().children.length - this.shownChildren().length));
  protected readonly shownTitle: Signal<string> = computed(() => this.shownTitles().get(this.call().id) ?? this.call().title);
  protected readonly stateText: Signal<string> = computed(() =>
    ToolCallComponentResources.formatToolCallCompactState(this.shownStatusLabel(), this.call().error));
  protected readonly showsStateGlyph: Signal<boolean> = computed(() => this.compact() && this.call().showsState && !this.namesState());
  protected readonly stateId: Signal<string | null> = computed(() => this.call().showsState ? `${this.id}${ToolCallComponentResources.toolCallStateIdSuffix}` : null);
  protected readonly isLive: Signal<boolean> = computed(() => this.dots() && this.call().showsState && this.isRunning() && !this.leavesDot(this.call()));
  protected readonly plainError: Signal<string | null> = computed(() => {
    const error = this.call().error;
    return !(this.plain() || this.namesState()) || !this.call().showsState || !ToolCallComponentResources.toolCallPlainNamedStatuses.has(this.call().status) || Object.isNull(error) || error.length > ToolCallComponentResources.toolCallPlainErrorLength || error.includes(Resources.toolCallLineBreak) ? null : error;
  });
  protected readonly bodyError: Signal<string | null> = computed(() => Object.isNull(this.plainError()) ? this.call().error : null);
  protected readonly plainLabel: Signal<string> = computed(() => ToolCallComponentResources.formatToolCallTitleNote(this.shownTitle(), this.call().note));
  protected readonly plainState: Signal<string | null> = computed(() => this.call().showsState && ToolCallComponentResources.toolCallPlainNamedStatuses.has(this.call().status)
    ? ToolCallComponentResources.formatToolCallCompactState(this.shownStatusLabel(), this.plainError()) : null);
  protected readonly ending: Signal<string | null> = computed(() => this.namesState() && this.call().showsState && this.call().status !== ToolCallStatus.Succeeded
    ? `${ToolCallComponentResources.toolCallNoteSeparator}${ToolCallComponentResources.formatToolCallEnding(this.shownStatusLabel(), this.plainError())}` : null);
  protected readonly stateDescription: Signal<string> = computed(() => [this.isQuiet() ? this.stateText() : this.plainState() ?? this.shownStatusLabel(),
    ...(this.showsDepth() ? [ToolCallComponentResources.formatToolCallDepth(this.depth)] : []),
    ...(this.call().children.length > 0 ? [ToolCallComponentResources.formatToolCallNested(this.call().children.length)] : [])].join(ToolCallComponentResources.toolCallStateSeparator));
  private readonly showsCommand: Signal<boolean> = computed(() => this.isQuiet() && this.call().kind === ToolCallKind.RunCommand);
  protected readonly inputLabel: Signal<string> = computed(() => this.showsCommand() ? ToolCallComponentResources.toolCallCommandLabel : ToolCallComponentResources.toolCallInputLabel);
  protected readonly copyInputLabels: Signal<Readonly<Record<CopyState, string>>> = computed(() =>
    this.showsCommand() ? ToolCallComponentResources.toolCallCopyCommandLabels : ToolCallComponentResources.toolCallCopyInputLabels);
  protected readonly titleTip: Signal<string> = computed(() => ToolCallComponentResources.formatToolCallTitleNote(this.call().title, this.call().note));
  protected readonly titleSide: Signal<OverlaySide> = computed(() => this.titleTooltip() ?? OverlaySide.above);
  protected readonly titleBeside: Signal<string | null> = computed(() => (this.titleTooltip()?.isVertical === false ? ToolCallComponentResources.toolCallHeaderSelector : null));

  public readonly call = input.required<ToolCall>();
  public readonly views = model<ToolCallViews>(ToolCallViews.empty);
  public readonly outputLines = input<number>(ToolCallComponentResources.toolCallOutputLines);
  public readonly inputLines = input<number | null>(null);
  public readonly childrenStep = input<number>(ToolCallComponentResources.toolCallChildrenStep);
  public readonly titleTooltip = input<OverlaySide | null>(OverlaySide.above);
  public readonly cancelLabel = input<string>(ToolCallComponentResources.toolCallCancelLabel);
  public readonly shownTitles = input<ReadonlyMap<string, string>>(new Map());
  public readonly compact = input<boolean>(false);
  public readonly plain = input<boolean>(false);
  public readonly quiet = input<boolean>(false);
  public readonly stateAfterTitle = input<boolean>(false);
  public readonly dots = input<boolean>(true);
  public readonly smallCode = input<boolean>(false);
  public readonly cancel = output<ToolCall>();
  public readonly openTarget = output<ToolCall>();
  public readonly outputRequest = output<ToolCall>();

  public constructor() {
    const titles = new ResizeObserver(() => this.measureTitle());
    inject(DestroyRef).onDestroy(() => titles.disconnect());
    afterRenderEffect(() => {
      const title = this.titleText()?.nativeElement;
      this.call();
      this.shownTitle();
      titles.disconnect();
      if (!this.isBare() || Object.isUndefined(title))
        return;
      titles.observe(title);
      this.measureTitle();
    });
    // A virtual list measures a row as soon as it has drawn it, so the header folds its parts first: in a narrow row its title would else wrap in the
    // little room they leave and make the row too high.
    effect(() => {
      this.watchHeader();
      this.plain();
      this.quiet();
      this.queueFit();
    });
    afterRenderEffect(onCleanup => {
      const header = this.header()?.nativeElement;
      if (Object.isUndefined(header))
        return;
      this.watchHeader();
      const fits = new ResizeObserver(() => this.fitHeader(header));
      onCleanup(() => fits.disconnect());
      for (const part of [header, ...header.querySelectorAll(ToolCallComponentResources.toolCallFitParts)])
        fits.observe(part);
    });
    inject(DestroyRef).onDestroy(() => {
      this.isDestroyed = true;
      for (const cancel of this.copyTimers.values())
        cancel();
    });
    effect(onCleanup => {
      if (!Object.isNull(this.startedAt()))
        onCleanup(this.clock.watch());
    });
    // Each part that comes in time starts the wait for the next one anew; once the spinner shows, it stays until the rest has ended.
    effect(onCleanup => {
      this.heldOutput();
      if (!this.isRestLoading())
        this.isRestLate.set(false);
      else if (!untracked(this.isRestLate))
        onCleanup(this.timeSource.after(() => this.isRestLate.set(true), ToolCallComponentResources.toolCallFullOutputSpinnerDelay));
    });
    effect(() => {
      const call = this.call();
      const last = this.lastCall;
      this.lastCall = call;
      if (call.showsState && call.hasEnded && last?.id === call.id && !last.hasEnded)
        this.announcer.announce(ToolCallComponentResources.formatToolCallEnded(call.title, this.shownStatusLabel()), AnnouncementPoliteness.Polite,
          { key: ToolCallComponentResources.formatToolCallEndedKey(call.id, call.status) });
    });
    // A call that only says its output loads isn't the answer to a request yet: the part that comes with it or after it, the whole or the failure is.
    effect(() => {
      const { output, outputState } = this.call();
      const isNew = output !== this.lastOutput;
      this.lastOutput = output;
      if (isNew || outputState !== ToolCallOutputState.Loading)
        untracked(() => this.answer.arrive());
    });
    afterNextRender(() => {
      const call = this.call();
      if (this.isExpanded() && this.lacksOutput(call))
        this.outputRequest.emit(call);
    });
    afterRenderEffect(() => {
      const area = this.outputArea()?.nativeElement;
      if (!this.hasScrollAreas() && this.lines().length > 0 && this.isRunning() && this.isScrolling() && !Object.isUndefined(area))
        this.follower.follow(area);
    });
    const areas = new ResizeObserver(() => {
      if (this.isQuiet())
        this.followArea(this.outputArea()?.nativeElement ?? null);
      this.measureAreas();
    });
    inject(DestroyRef).onDestroy(() => areas.disconnect());
    afterRenderEffect({
      read: () => {
        const shown = [this.inputArea()?.nativeElement, this.outputArea()?.nativeElement];
        this.call();
        this.outputLines();
        this.isExpanded();
        this.inputLines();
        areas.disconnect();
        if (!this.hasScrollAreas()) {
          this.inputOverflows.set(false);
          this.outputOverflows.set(false);
          return;
        }
        for (const area of shown)
          if (!Object.isUndefined(area))
            areas.observe(area);
        this.followArea(this.outputArea()?.nativeElement ?? null);
        this.measureAreas();
      }
    });
    afterRenderEffect(() => this.keepFocusAfterRetry(this.call()));
    afterRenderEffect(() => {
      const background = this.isQuiet() ? Resources.toolCallQuietOutputBackground : Resources.toolCallOutputBackground;
      if (Object.isNull(this.terminalLines()) || background === this.paletteBackground)
        return;
      this.paletteBackground = background;
      const forced = matchMedia(DomResources.forcedColorsQuery);
      const repaint = (): void => this.palette.set(forced.matches ? null : TerminalOutputPalette.read(this.host, this.paletteBackground));
      if (!Object.isNull(this.themes)) {
        repaint();
        return;
      }
      this.themes = new ThemeChangeWatch(this.host, repaint);
      this.themes.start();
      forced.addEventListener(Resources.changeEvent, repaint);
      this.destroyRef.onDestroy(() => {
        this.themes?.stop();
        forced.removeEventListener(Resources.changeEvent, repaint);
      });
      repaint();
    });
  }

  protected toggle(): void {
    const call = this.call();
    const isExpanding = !this.isExpanded();
    this.views.update(t => t.withExpanded(call, isExpanding));
    if (isExpanding && this.lacksOutput(call)) {
      this.answer.await();
      this.outputRequest.emit(call);
    }
  }

  protected press(): void {
    if (!this.isStatic())
      this.toggle();
  }

  protected leave(event: Event): void {
    if (!this.isQuiet() || !this.isExpanded() || this.isStatic() || event.defaultPrevented)
      return;
    event.preventDefault();
    event.stopPropagation();
    this.toggle();
    const toggle = this.toggleButton();
    toggle.focus({ preventScroll: true });
    // Only the closed call's place says whether its row is still in view.
    afterNextRender(() => toggle.scrollIntoView({ block: "nearest", inline: "nearest" }), { injector: this.injector });
  }

  protected retry(button: HTMLElement): void {
    if (button.ownerDocument.activeElement === button) {
      this.toggleButton().focus({ preventScroll: true });
      this.isRetryingFromFocus = true;
    }
    if (this.call().hasMoreOutput)
      this.views.update(t => t.withAllLines(this.call()));
    this.answer.await();
    this.outputRequest.emit(this.call());
  }

  protected showFullOutput(button: HTMLElement): void {
    const call = this.call();
    if (button.ownerDocument.activeElement === button)
      this.toggleButton().focus({ preventScroll: true });
    if (!this.isCut())
      this.answer.await();
    this.views.update(t => t.withAllLines(call));
    this.outputRequest.emit(call);
    afterNextRender(() => {
      const area = this.outputArea()?.nativeElement;
      if (area?.tabIndex === 0)
        area.focus({ preventScroll: true });
    }, { injector: this.injector });
  }

  protected showAllLines(): void {
    this.views.update(t => t.withAllLines(this.call()));
    afterNextRender(() => this.outputArea()?.nativeElement.focus({ preventScroll: true }), { injector: this.injector });
  }

  protected showMore(): void {
    const shown = this.shownChildren().length;
    this.views.update(t => t.withShownChildren(this.call(), shown + this.moreChildren()));
    afterNextRender(() => this.childList()?.nativeElement.children.item(shown)?.querySelector<HTMLElement>(ToolCallComponentResources.toolCallToggleSelector)?.focus({ preventScroll: true }), { injector: this.injector });
  }

  protected copy(text: string, state: WritableSignal<CopyState>): void {
    this.clipboard.writeTextAsync(text).then(
      t => this.showCopy(state, t ? CopyState.Copied : CopyState.Failed),
      (error: unknown) => {
        this.showCopy(state, CopyState.Failed);
        this.errors.handleError(error);
      });
  }

  protected follow(area: HTMLElement): void {
    this.follower.see(area);
  }

  protected keepKey(event: KeyboardEvent): void {
    if (ToolCallComponentResources.toolCallOutputKeys.has(event.key))
      event.stopPropagation();
  }

  private measureTitle(): void {
    const title = this.titleText()?.nativeElement;
    this.isTitleCut.set(!Object.isUndefined(title)
      && (title.scrollWidth > title.clientWidth || title.clientHeight > Math.round(Number.parseFloat(getComputedStyle(title).lineHeight))));
  }

  private measureAreas(): void {
    const overflows = (area: ElementRef<HTMLElement> | undefined): boolean => !Object.isUndefined(area) && area.nativeElement.scrollHeight > area.nativeElement.clientHeight;
    this.inputOverflows.set(overflows(this.inputArea()));
    this.outputOverflows.set(overflows(this.outputArea()));
  }

  // Each opening draws a new output, which starts at its end while the call runs, once it failed or in the quiet look, and else at its start. The
  // end of an ended call's preview isn't the output's end, so it starts at its start and keeps its place as the rest comes.
  private followArea(area: HTMLElement | null): void {
    if (area !== this.followedArea) {
      this.followedArea = area;
      this.follower = new ScrollEndFollower(ToolCallComponentResources.toolCallFollowDistance);
    }
    if (this.call().hasMoreOutput && this.call().hasEnded)
      this.startedArea = area;
    if (!Object.isNull(area) && (this.isRunning() || (area !== this.startedArea && (this.isQuiet() || this.call().status === ToolCallStatus.Failed))))
      this.follower.follow(area);
  }

  private shownStatusLabel(): string {
    const status = this.call().status;
    if (this.isQuiet())
      return ToolCallComponentResources.toolCallQuietStatusLabels[status];
    return this.plain() && status === ToolCallStatus.Cancelled ? ToolCallComponentResources.toolCallPlainCancelledLabel : ToolCallComponentResources.toolCallStatusLabels[status];
  }

  // What changes which parts the header shows and how wide they are.
  private watchHeader(): void {
    this.call();
    this.shownTitle();
    this.isExpanded();
    this.hasDuration();
    this.showsDepth();
    this.compact();
    this.namesState();
  }

  private fitHeader(header: HTMLElement): void {
    const fit = this.readFit(header);
    if (!Object.isNull(fit))
      this.showFit(fit);
  }

  private queueFit(): void {
    if (this.isFitQueued)
      return;
    this.isFitQueued = true;
    this.drawnMeasures?.add(() => {
      this.isFitQueued = false;
      const header = this.header()?.nativeElement;
      const fit = Object.isUndefined(header) ? null : this.readFit(header);
      return Object.isNull(fit) ? null : () => this.showDrawnFit(fit);
    });
  }

  // The parts a header still shows can hold it wider than its row, and the calls around it and in it with it, so once one folds they are all measured
  // again.
  private showDrawnFit(fit: ToolCallFit): boolean {
    const isRedrawDue = this.showFit(fit);
    if (isRedrawDue)
      this.queueTree();
    return isRedrawDue;
  }

  private queueTree(): void {
    if (Object.isNull(this.parent))
      this.queueFits();
    else
      this.parent.queueTree();
  }

  private queueFits(): void {
    this.queueFit();
    for (const card of this.nestedCards())
      card.queueFits();
  }

  // A hidden header has no width to fit, so it keeps its last fit until it is shown and its observer reports it.
  private readFit(header: HTMLElement): ToolCallFit | null {
    if (header.getClientRects().length === 0)
      return null;
    const title = header.querySelector(ToolCallComponentResources.toolCallTitleSelector) as HTMLElement;
    const width = (element: Element | null): number => Object.isNull(element) ? 0 : element.getBoundingClientRect().width;
    const insets = (element: Element | null): number => {
      if (Object.isNull(element))
        return 0;
      const style = getComputedStyle(element);
      return Number.parseFloat(style.paddingInlineStart) + Number.parseFloat(style.paddingInlineEnd);
    };
    const gap = (element: Element): number => Number.parseFloat(getComputedStyle(element).columnGap);
    const toggle = header.querySelector(ToolCallComponentResources.toolCallToggleSelector) as HTMLElement;
    const state = header.querySelector(ToolCallComponentResources.toolCallStateSelector) as HTMLElement;
    const target = header.querySelector(ToolCallComponentResources.toolCallTargetSelector);
    const cancel = header.querySelector(ToolCallComponentResources.toolCallCancelSelector);
    const projected = header.querySelector(ToolCallComponentResources.toolCallActionsSelector);
    const actions = Object.isNull(projected) || projected.childElementCount === 0 ? null : projected;
    const ending = toggle.querySelector(ToolCallComponentResources.toolCallEndingSelector);
    const compact = this.showsStateGlyph();
    const glyph = state.querySelector(ToolCallComponentResources.toolCallStatusGlyphPartSelector);
    const statusText = state.querySelector(ToolCallComponentResources.toolCallStatusPartSelector);
    const status = compact || this.isRunning() ? null : statusText;
    const extras = [...state.children].filter(t => t !== glyph && t !== statusText);
    const words = (shown: readonly (Element | null)[]): number => shown.reduce((sum, t) => sum + (Object.isNull(t) ? 0 : width(t) + gap(state)), 0);
    const lead = width(header.querySelector(compact ? ToolCallComponentResources.toolCallStateGlyphSelector : ToolCallComponentResources.toolCallKindSelector)) + gap(toggle);
    const kind = compact ? 0 : lead;
    const floor = ToolCallComponentResources.toolCallTitleFloor * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const titleNeed = getComputedStyle(title).whiteSpace === ToolCallComponentResources.toolCallTitleNoWrap ? Math.min(floor, title.scrollWidth) : floor;
    const parts = 2 + (Object.isNull(target) ? 0 : 1) + (Object.isNull(actions) ? 0 : 1) + (Object.isNull(cancel) ? 0 : 1);
    const actionsNeed = Object.isNull(actions) ? 0 : width(actions) + Number.parseFloat(getComputedStyle(state).marginInlineStart);
    const fixed = insets(header) + (parts - 1) * gap(header) + insets(toggle) + width(header.querySelector(ToolCallComponentResources.toolCallTwistieSelector)) + gap(toggle) + titleNeed
      + insets(target) + width(glyph) + width(cancel) + actionsNeed + (compact ? lead : 0) + width(ending);
    const needs = [fixed + kind + words([status, ...extras]), fixed + kind + words([status]), fixed + kind];
    const room = header.getBoundingClientRect().width;
    const style = getComputedStyle(this.host);
    const borders = Number.parseFloat(style.borderInlineStartWidth) + Number.parseFloat(style.borderInlineEndWidth);
    const inset = Object.isNull(this.parent) ? 0 : insets((this.host.parentElement as HTMLElement).parentElement) + borders;
    const folds = needs.findIndex(t => t <= room);
    return new ToolCallFit(folds < 0 ? needs.length : folds, fixed - titleNeed, room, inset);
  }

  private showFit(fit: ToolCallFit): boolean {
    const isChanged = fit.folds !== this.fit();
    this.foldedNeed.set(fit.foldedNeed);
    this.headerRoom.set(fit.room);
    this.levelInset.set(fit.inset);
    this.fit.set(fit.folds);
    return isChanged;
  }

  private shownChildrenOf(call: ToolCall): readonly ToolCall[] {
    return call.children.slice(0, this.views().shownChildrenOf(call, this.childrenStep()));
  }

  private leavesDot(call: ToolCall): boolean {
    return this.views().isExpanded(call) && this.shownChildrenOf(call).some(t => t.status === ToolCallStatus.Running && (t.showsState || this.leavesDot(t)));
  }

  private lacksOutput(call: ToolCall): boolean {
    return Object.isNull(call.output) && call.outputState === ToolCallOutputState.Idle;
  }

  private toggleButton(): HTMLElement {
    return this.host.querySelector(ToolCallComponentResources.toolCallToggleSelector) as HTMLElement;
  }

  private keepFocusAfterRetry(call: ToolCall): void {
    if (!this.isRetryingFromFocus)
      return;
    if (call.outputState === ToolCallOutputState.Loading) {
      this.isRetryLoading = true;
      return;
    }
    const isAnswer = this.isRetryLoading;
    this.isRetryingFromFocus = false;
    this.isRetryLoading = false;
    const toggle = this.toggleButton();
    const next = (call.outputState === ToolCallOutputState.Failed ? this.retryButton() : this.outputArea())?.nativeElement;
    if (isAnswer && toggle.ownerDocument.activeElement === toggle && next?.tabIndex === 0)
      next.focus({ preventScroll: true });
  }

  // A copy that settles once the call is gone shows and announces nothing, and sets no timer.
  private showCopy(state: WritableSignal<CopyState>, value: CopyState): void {
    if (this.isDestroyed)
      return;
    this.copyTimers.get(state)?.();
    state.set(value);
    this.announcer.announce(CopyResources.copyLabels[value], AnnouncementPoliteness.Polite);
    this.copyTimers.set(state, this.timeSource.after(() => {
      this.copyTimers.delete(state);
      state.set(CopyState.Ready);
    }, CopyResources.copyFeedbackDuration));
  }

  private static isPending(state: ToolCallOutputState): boolean {
    return state === ToolCallOutputState.Loading || state === ToolCallOutputState.Failed;
  }
}
