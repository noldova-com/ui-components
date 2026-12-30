/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet } from "@angular/common";
import { Component, DestroyRef, ElementRef, ErrorHandler, LOCALE_ID, type OutputRef, type Signal, type TemplateRef, ViewEncapsulation,
  type WritableSignal, afterEveryRender, afterNextRender, afterRenderEffect, computed, contentChild, contentChildren, effect, inject, input, linkedSignal, output, untracked, viewChild } from "@angular/core";
import { outputFromObservable } from "@angular/core/rxjs-interop";

import "@noldova/context.core";

import { AnnouncementPoliteness } from "../../enums/announcement-politeness.js";
import { AvatarSize } from "../../enums/avatar-size.js";
import { ButtonVariant } from "../../enums/button-variant.js";
import { CopyState } from "../../enums/copy-state.js";
import { MessageAuthorKind } from "../../enums/message-author-kind.js";
import { MessageBlockKind } from "../../enums/message-block-kind.js";
import { MessageFooterPlacement } from "../../enums/message-footer-placement.js";
import { MessageLayout } from "../../enums/message-layout.js";
import { MessageSelectionLook } from "../../enums/message-selection-look.js";
import { MessageStatus } from "../../enums/message-status.js";
import { MessageTimeFormat } from "../../enums/message-time-format.js";
import type { ShellRunState } from "../../enums/shell-run-state.js";
import type { ILinkReferenceSource } from "../../interfaces/i-link-reference-source.js";
import type { IMessagePartSettings } from "../../interfaces/i-message-part-settings.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import { DomType } from "../../models/dom-type.js";
import type { DrawnMeasures } from "../../models/drawn-measures.js";
import type { IconName } from "../../models/icon-name.js";
import type { LinkMenuEvent } from "../../models/link-menu-event.js";
import type { LinkOpenEvent } from "../../models/link-open-event.js";
import { ListenedEvents } from "../../models/listened-events.js";
import { MarkdownFilePaths } from "../../models/markdown-file-paths.js";
import { MarkdownImages } from "../../models/markdown-images.js";
import { MarkdownViewTokens } from "../../models/markdown-view-tokens.js";
import { MarkdownLinkSchemes } from "../../models/markdown-link-schemes.js";
import type { MentionCandidate } from "../../models/mention-candidate.js";
import { OverlaySide } from "../../models/overlay-side.js";
import type { ShellRun } from "../../models/shell-run.js";
import { ShellRunBlocks } from "../../models/shell-run-blocks.js";
import type { MessageAuthor } from "../../models/message-author.js";
import type { MessageBlock } from "../../models/message-block.js";
import { MessageHolder } from "../../models/message-holder.js";
import { MessageMenuRequest } from "../../models/message-menu-request.js";
import { MessagePart } from "../../models/message-part.js";
import { MessagePartChanges } from "../../models/message-part-changes.js";
import { MessagePartState } from "../../models/message-part-state.js";
import { MessageShownPart } from "../../models/message-shown-part.js";
import { MessageSlot } from "../../models/message-slot.js";
import { MessageText } from "../../models/message-text.js";
import { MessageTime } from "../../models/message-time.js";
import { TimeFormatTokens } from "../../models/time-format-tokens.js";
import type { TimeFormats } from "../../models/time-formats.js";
import { VirtualListTokens } from "../../models/virtual-list-tokens.js";
import { Announcer } from "../../services/announcer.js";
import { ClipboardWriter } from "../../services/clipboard-writer.js";
import type { ClockTicker } from "../../services/clock-ticker.js";
import { MessageActionsWait } from "../../services/message-actions-wait.js";
import { SharedClock } from "../../services/shared-clock.js";
import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";
import { CopyResources } from "../../../copy-resources.js";
import { AvatarComponent } from "../avatar/avatar.component.js";
import { ButtonComponent } from "../button/button.component.js";
import { ShellRunOutputDirective } from "../code-block/shell-run-output.directive.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { MessageResources } from "./message.resources.js";
import { SpinnerComponent } from "../spinner/spinner.component.js";
import { ToolbarItemDirective } from "../toolbar/toolbar-item.directive.js";
import { ToolbarDirective } from "../toolbar/toolbar.directive.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { MessageActionDirective } from "./message-action.directive.js";
import { MessageFooterEndDirective } from "./message-footer-end.directive.js";
import { MessageImageDirective } from "./message-image.directive.js";
import { MessagePartComponent } from "./message-part.component.js";
import { MessageSlotDirective } from "./message-slot.directive.js";

@Component({
  selector: "nol-message",
  imports: [AvatarComponent, ButtonComponent, IconButtonComponent, MessagePartComponent, NgTemplateOutlet, SpinnerComponent, ToolbarDirective, ToolbarItemDirective, TooltipDirective],
  templateUrl: "./message.component.html",
  styleUrl: "./message.component.css",
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: MarkdownViewTokens.images, useFactory: (): MarkdownImages => new MarkdownImages() }],
  viewProviders: [{ provide: MarkdownFilePaths, useFactory: (): MarkdownFilePaths => new MarkdownFilePaths() },
    { provide: MarkdownViewTokens.filePaths, useExisting: MarkdownFilePaths }, { provide: ShellRunBlocks, useFactory: (): ShellRunBlocks => new ShellRunBlocks() }],
  host: {
    "class": "nol-message",
    "[class.nol-message-bubble]": "isBubble()",
    "[class.nol-message-column]": "isColumn()",
    "[class.nol-message-unpadded]": "isRow() && !padded()",
    "[class.nol-message-guttered]": "isGutter()",
    "[class.nol-message-hanging]": "isGutter() && hanging()",
    "[class.nol-message-headless]": "isHeadless()",
    "[class.nol-message-continuation]": "continuation()",
    "[class.nol-message-follows-text]": "continuation() && followsText()",
    "[class.nol-message-followed]": "followed() && !hasFooter()",
    "[class.nol-message-selected]": "selected()",
    "[class.nol-message-raised-selection]": "isRaisedSelection()",
    "[class.nol-message-flashing]": "flashStart() !== null",
    "[class.nol-message-with-tools]": "isRow() && hasFooterEnd()",
    "[class.nol-message-cornered]": "isCornered()",
    "[class.nol-message-system]": "author().kind === authorKinds.System",
    "[style.--nol-message-collapsed-height]": "collapsedLength()",
    "[style.--nol-message-action-count]": "actionItems().length + (copyable() ? 1 : 0)",
    "[style.--nol-message-actions-top]": "actionsTop()",
    "[style.--nol-message-actions-end]": "actionsEnd()",
    "[class.nol-message-actions-shown]": "actionsShown()",
    "(keydown.escape)": "leave($event)",
    "(keydown)": "requestMenuFromKeyboard($event)",
    "(keyup)": "releaseMenuKey($event)",
    "(contextmenu)": "requestMenu($event)",
    "(animationstart)": "continueFlash($event)"
  }
})
export class MessageComponent implements IMessagePartSettings {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locale: string = inject(LOCALE_ID);
  private readonly times: Signal<MessageTime> = computed(() => MessageTime.of(this.locale, this.twentyFourHour()));
  private readonly formats: Signal<TimeFormats> = inject(TimeFormatTokens.formats);
  private readonly clipboard: ClipboardWriter = inject(ClipboardWriter);
  private readonly announcer: Announcer = inject(Announcer);
  private readonly errors: ErrorHandler = inject(ErrorHandler);
  private readonly clock: ClockTicker = inject(SharedClock).every(Resources.messageClockInterval);
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly drawnMeasures: DrawnMeasures | null = inject(VirtualListTokens.drawnMeasures, { optional: true });
  private readonly slots: Signal<readonly MessageSlotDirective[]> = contentChildren(MessageSlotDirective);
  private readonly slotTemplates: Signal<ReadonlyMap<string, TemplateRef<unknown>>> = computed(() =>
    new Map([...this.slots()].reverse().map(t => [t.id(), t.template])));
  private readonly lineSlots: Signal<ReadonlySet<string>> = computed(() => new Set(this.slots().filter(t => t.isLine()).map(t => t.id())));
  private readonly slotKinds: Signal<ReadonlyMap<string, string | null>> = computed(() => new Map([...this.slots()].reverse().map(t => [t.id(), t.kind()])));
  private readonly attachedGaps: Signal<ReadonlyMap<string, string | null>> = computed(() =>
    new Map([...this.slots()].filter(t => t.isAttached()).reverse().map(t => [t.id(), t.attachedGap()])));
  private readonly actions: Signal<readonly MessageActionDirective[]> = contentChildren(MessageActionDirective);
  private readonly footerEnds: Signal<readonly MessageFooterEndDirective[]> = contentChildren(MessageFooterEndDirective);
  private readonly tools: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("tools");
  private readonly content: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("content");
  private readonly image: Signal<MessageImageDirective | undefined> = contentChild(MessageImageDirective, { descendants: false });
  private readonly shellRunOutput: Signal<ShellRunOutputDirective | undefined> = contentChild(ShellRunOutputDirective, { descendants: false });
  // Both start again with another message in the same place, so it never shows the one before's Copy.
  private readonly copyState: WritableSignal<CopyState> = linkedSignal({ source: () => this.key(), computation: () => CopyState.Ready });
  private readonly isCopyWaitingSignal: WritableSignal<boolean> = linkedSignal({ source: () => this.key(), computation: () => false });
  private cancelCopy: (() => void) | null = null;
  private copies: number = 0;
  // Which message is in this place: another one with each change of the key, also when a key comes back.
  private readonly occupant: Signal<object> = computed(() => ({ key: this.key() }));
  private isMarkingDue: boolean = false;
  private isDestroyed: boolean = false;
  private shownStatus: MessageStatus | null = null;
  private isMenuKeyed: boolean = false;
  private keyedLinkMenu: MouseEvent | null = null;
  private readonly flashAnimations: Set<CSSAnimation> = new Set();
  private flashDelay: number | null = null;
  private firstTextCount: number = Number.POSITIVE_INFINITY;
  private partChanges: MessagePartChanges | null = null;
  private holder: MessageHolder | null = null;

  protected readonly partResources: typeof MessageResources = MessageResources;
  protected readonly statuses: typeof MessageStatus = MessageStatus;
  protected readonly authorKinds: typeof MessageAuthorKind = MessageAuthorKind;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly avatarSizes: typeof AvatarSize = AvatarSize;
  protected readonly isStreaming: Signal<boolean> = computed(() => this.status() === MessageStatus.Streaming);
  protected readonly parts: Signal<readonly MessagePart[]> = linkedSignal<readonly MessageBlock[], readonly MessagePart[]>({
    source: () => this.blocks(), computation: (blocks, previous) => MessagePart.partsOf(blocks, previous?.value ?? [])
  });
  protected readonly entering: Signal<ReadonlySet<MessageBlock>> = computed(() => new Set(this.parts().flatMap(t => t.blocks).filter(t => t instanceof MessageText).slice(this.firstTextCount)
    .filter(t => !t.shown)));
  protected readonly isEmpty: Signal<boolean> = computed(() => this.blocks().every(t => t.kind === MessageBlockKind.Text && String.isNullOrWhitespace(t.text)));
  protected readonly isBubble: Signal<boolean> = computed(() => this.layout() === MessageLayout.Bubble || (this.isColumn() && this.author().kind === MessageAuthorKind.Person));
  protected readonly isGutter: Signal<boolean> = computed(() => this.layout() === MessageLayout.Gutter);
  protected readonly isColumn: Signal<boolean> = computed(() => this.layout() === MessageLayout.Column);
  protected readonly canCollapse: Signal<boolean> = computed(() => !this.isColumn() && !this.isGutter());
  protected readonly isFromEnd: Signal<boolean> = computed(() => this.fromEnd() && !this.isBubble() && !this.canCollapse());
  // Stays set once the message was asked to start from its end, so a text that is partly drawn goes on a piece at a time.
  protected readonly hasBegunFromEnd: Signal<boolean> = linkedSignal<boolean, boolean>({
    source: () => this.fromEnd(),
    computation: (isAsked, previous) => isAsked || (previous?.value ?? false)
  });
  protected readonly isGradual: Signal<boolean> = computed(() => this.hasBegunFromEnd() && !this.isBubble() && !this.canCollapse());
  protected readonly partState: MessagePartState = new MessagePartState(this.isStreaming, this.isGradual, this.isFromEnd, this.canCollapse, this.entering, this.slotTemplates);
  protected readonly isInlineGutter: Signal<boolean> = computed(() => this.isGutter() && !this.hanging());
  protected readonly isRow: Signal<boolean> = computed(() => this.layout() === MessageLayout.Row);
  protected readonly footerTooltipSide: Signal<OverlaySide> = computed(() => this.isRow() ? OverlaySide.above : OverlaySide.below);
  protected readonly isRaisedSelection: Signal<boolean> = computed(() => this.selectionLook() === MessageSelectionLook.Raised);
  protected readonly hasFooter: Signal<boolean> = computed(() => this.footer() || (!this.isColumn() && !this.isGutter()));
  protected readonly isHeadless: Signal<boolean> = computed(() => (this.isColumn() || this.isGutter()) && (!this.header() || this.continuation()));
  protected readonly isCopied: Signal<boolean> = computed(() => this.copyState() === CopyState.Copied);
  protected readonly actionItems: Signal<readonly ToolbarItemDirective[]> = computed(() => this.actions().map(t => t.item));
  protected readonly hasFooterEnd: Signal<boolean> = computed(() => this.footerEnds().length > 0);
  protected readonly isRowContinuation: Signal<boolean> = computed(() => this.isRow() && this.continuation());
  // An item at the footer's end always shows, and the actions beside it stay where it is.
  protected readonly isCornered: Signal<boolean> = computed(() =>
    this.isRowContinuation() && (this.actionsShown() || this.footerEnds().some(t => t.placement() === MessageFooterPlacement.End)));
  protected readonly shownTime: Signal<string> = computed(() =>
    this.timeFormat() === MessageTimeFormat.Clock ? this.formats().clock?.(this.time()) ?? this.times().clockOf(this.time()) : this.times().relativeOf(this.time(), this.clock.now()));
  protected readonly gutterTime: Signal<string> = computed(() =>
    this.timeFormat() === MessageTimeFormat.Clock && Object.isNull(this.formats().clock) ? this.times().shortClockOf(this.time()) : this.shownTime());
  protected readonly absoluteTime: Signal<string> = computed(() => this.formats().full?.(this.time()) ?? this.times().absoluteOf(this.time()));
  protected readonly isoTime: Signal<string> = computed(() => this.time().toISOString());
  protected readonly label: Signal<string> = computed(() => MessageResources.formatMessageLabel(this.author().name, this.absoluteTime(), this.selected()));
  protected readonly errorText: Signal<string> = computed(() => this.error() ?? MessageResources.messageDefaultError);
  protected readonly retries: ListenedEvents<void> = new ListenedEvents<void>();
  protected readonly isCopyWaiting: Signal<boolean> = this.isCopyWaitingSignal.asReadonly();
  protected readonly copyGlyph: Signal<IconName> = computed(() => this.isCopyWaiting() ? MessageResources.messageCopyingGlyph : CopyResources.copyGlyphs[this.copyState()]);
  protected readonly copyLabel: Signal<string> = computed(() => this.isCopyWaiting() ? MessageResources.messageCopyingLabel
    : MessageResources.messageCopyLabels[this.copyState()]);
  protected readonly collapsedLength: Signal<string | null> = computed(() => {
    const height = this.collapsedHeight();
    return Object.isNull(height) ? null : MessageResources.formatMessageCollapsedHeight(height);
  });

  public readonly author = input.required<MessageAuthor>();
  public readonly authorDescription = input<string | null>(null);
  public readonly time = input.required<Date>();
  public readonly blocks = input.required<readonly MessageBlock[]>();
  public readonly status = input<MessageStatus>(MessageStatus.Complete);
  public readonly error = input<string | null>(null);
  public readonly key = input<string | null>(null);
  public readonly continuation = input<boolean>(false);
  public readonly followsText = input<boolean>(false);
  public readonly followed = input<boolean>(false);
  public readonly selected = input<boolean>(false);
  public readonly selectionLook = input<MessageSelectionLook>(MessageSelectionLook.Bar);
  public readonly header = input<boolean>(true);
  public readonly footer = input<boolean>(true);
  public readonly actionsTop = input<string | null>(null);
  public readonly actionsEnd = input<string | null>(null);
  public readonly actionsShown = input<boolean>(false);
  public readonly flashStart = input<Date | null>(null);
  public readonly labelId = input<string | null>(null);
  public readonly collapsedHeight = input<number | null>(null);
  public readonly layout = input<MessageLayout>(MessageLayout.Row);
  public readonly padded = input<boolean>(true);
  public readonly hanging = input<boolean>(false);
  public readonly timeFormat = input<MessageTimeFormat>(MessageTimeFormat.Relative);
  public readonly twentyFourHour = input<boolean>(false);
  public readonly timeTooltipSide = input<OverlaySide>(OverlaySide.above);
  public readonly mentions = input<readonly MentionCandidate[]>([]);
  public readonly mentionNames = input<boolean>(true);
  public readonly fileLinks = input<boolean>(false);
  public readonly linkSchemes = input<MarkdownLinkSchemes>(MarkdownLinkSchemes.none);
  public readonly copyText = input<string | null>(null);
  public readonly copyable = input<boolean>(true);
  public readonly copySource = input<(() => Promise<string | null>) | null>(null);
  public readonly copied = output<string>();
  public readonly retry: OutputRef<void> = outputFromObservable(this.retries.events);
  public readonly attachmentOpen = output<string>();
  public readonly linkActivate = output<string>();
  public readonly linkOpen = output<LinkOpenEvent>();
  public readonly linkMenu = output<LinkMenuEvent>();
  public readonly fileActivate = output<string>();
  public readonly folderLinks = input<ReadonlySet<string>>(new Set());
  public readonly references = input<ILinkReferenceSource | null>(null);
  public readonly filePathsChange = output<readonly string[]>();
  public readonly shellRuns = input<boolean>(false);
  public readonly shellRun = output<ShellRun>();
  public readonly shellRunStates = input<ReadonlyMap<number, ShellRunState>>(new Map());
  public readonly shellRunOutputs = input<ReadonlySet<number>>(new Set());
  public readonly math = input<boolean>(true);
  public readonly revealBurst = input<number>(0);
  public readonly fromEnd = input<boolean>(false);
  public readonly contextMenuRequest = output<MessageMenuRequest>();

  public constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(this.clock.watch());
    destroyRef.onDestroy(() => {
      this.isDestroyed = true;
      this.partChanges?.stop();
      this.holder?.leave();
      this.clearCopyTimer();
    });
    inject(MarkdownViewTokens.images, { self: true }).take(computed(() => this.image()?.template ?? null));
    inject(ShellRunBlocks).take(this.shellRunStates, this.shellRunOutputs, computed(() => this.shellRunOutput()?.template ?? null));
    const filePaths = inject(MarkdownFilePaths);
    let emitted: readonly string[] = [];
    effect(() => {
      const paths = filePaths.paths();
      untracked(() => {
        if (!MarkdownFilePaths.isSame(paths, emitted)) {
          emitted = paths;
          this.filePathsChange.emit(paths);
        }
      });
    });
    const actionsWait = inject(MessageActionsWait);
    effect(onCleanup => {
      if (this.isRowContinuation() && !this.isCornered())
        onCleanup(actionsWait.watch(this.host));
    });
    afterRenderEffect(() => this.announce(this.status()));
    afterRenderEffect(() => this.showFlash(this.flashStart()));
    afterRenderEffect(onCleanup => this.measureTools(onCleanup));
    afterEveryRender({ write: () => this.holdFlashDelay() });
    afterEveryRender({ write: () => this.markShownNeighbours() });
    afterNextRender(() => {
      this.hold();
      this.firstTextCount = this.blocks().filter(t => t instanceof MessageText).length;
    });
    const swallowKeyedMenuBeforeLinks = (event: MouseEvent): void => this.swallowKeyedMenu(event);
    this.host.addEventListener(MessageResources.contextMenuEvent, swallowKeyedMenuBeforeLinks, { capture: true });
    destroyRef.onDestroy(() => this.host.removeEventListener(MessageResources.contextMenuEvent, swallowKeyedMenuBeforeLinks, { capture: true }));
  }

  // A virtual list draws rows, measures them and shows them before any work after the render, so it asks for the marks first: a style that reads
  // them would otherwise give the row another height for a frame. The slots have their settings by now, which an effect may still miss.
  protected ngAfterContentChecked(): void {
    if (Object.isNull(this.drawnMeasures) || this.isMarkingDue)
      return;
    this.isMarkingDue = true;
    this.drawnMeasures.addWrite(() => this.markDrawn());
  }

  protected isLine(part: MessagePart): boolean {
    const block = part.blocks.at(0);
    return block instanceof MessageSlot && this.lineSlots().has(block.id);
  }

  protected isAttached(part: MessagePart): boolean {
    const block = part.blocks.at(0);
    return block instanceof MessageSlot && this.attachedGaps().has(block.id);
  }

  protected attachedGapOf(part: MessagePart): string | null {
    const block = part.blocks.at(0);
    if (!(block instanceof MessageSlot))
      return null;
    const gap = this.attachedGaps().get(block.id);
    return Object.isUndefined(gap) ? null : gap;
  }

  protected copy(): void {
    const source = this.copySource();
    if (!Object.isNull(source) && this.isCopyWaitingSignal())
      return;
    const copy = ++this.copies;
    const occupant = this.occupant();
    const isHere = (): boolean => !this.isDestroyed && occupant === untracked(this.occupant);
    // The newest copy alone shows how it went, and a text that comes after a newer one started would replace what that one wrote.
    const isNewest = (): boolean => isHere() && copy === this.copies;
    this.isCopyWaitingSignal.set(false);
    if (Object.isNull(source)) {
      this.write(this.copyText() ?? this.blocks().filter(t => !(t instanceof MessageText && t.interim)).map(t => t.text).filter(t => !String.isNullOrEmpty(t))
        .join(MessageResources.messageBlockSeparator), isHere, isNewest);
      return;
    }
    this.clearCopyTimer();
    this.copyState.set(CopyState.Ready);
    this.isCopyWaitingSignal.set(true);
    this.announcer.announce(MessageResources.messageCopyingLabel, AnnouncementPoliteness.Polite);
    source().then(
      text => {
        if (!isNewest())
          return;
        this.isCopyWaitingSignal.set(false);
        if (Object.isNull(text))
          this.showCopy(CopyState.Failed);
        else
          this.write(text, isHere, isNewest);
      },
      (error: unknown) => {
        if (isNewest()) {
          this.isCopyWaitingSignal.set(false);
          this.showCopy(CopyState.Failed);
        }
        this.errors.handleError(error);
      });
  }

  protected leave(event: Event): void {
    const article = this.host.closest<HTMLElement>(MessageResources.messageArticleSelector);
    if (event.defaultPrevented || Object.isNull(article))
      return;
    event.preventDefault();
    (article.closest<HTMLElement>(MessageResources.messageFeedSelector) ?? article).focus();
  }

  protected requestMenu(event: MouseEvent): void {
    event.stopPropagation();
    if (event === this.keyedLinkMenu)
      return;
    this.isMenuKeyed = false;
    if (event.defaultPrevented)
      return;
    event.preventDefault();
    const origin = event.button === Resources.secondaryButton ? Resources.mouseFocusOrigin : DomResources.keyboardFocusOrigin;
    this.contextMenuRequest.emit(new MessageMenuRequest(new DOMRect(event.clientX, event.clientY, 0, 0), origin, this.focusedPart(), event, this.attachmentOf(event)));
  }

  protected requestMenuFromKeyboard(event: KeyboardEvent): void {
    if (event.key !== Resources.contextMenuKey && !(event.key === Resources.menuKey && event.shiftKey))
      return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat)
      return;
    this.isMenuKeyed = true;
    const target = event.target as HTMLElement;
    const bounds = target.getBoundingClientRect();
    if (target.matches(MessageResources.markdownLinkSelector) && !this.openLinkMenuAheadOfKeysOwn(target, bounds))
      return;
    this.contextMenuRequest.emit(new MessageMenuRequest(new DOMRect(bounds.left, bounds.bottom, 0, 0), DomResources.keyboardFocusOrigin, target, event, this.attachmentOf(event)));
  }

  protected releaseMenuKey(event: KeyboardEvent): void {
    if (this.isMenuKeyed && (event.key === Resources.contextMenuKey || event.key === Resources.menuKey))
      this.timeSource.after(() => {
        this.isMenuKeyed = false;
      }, MessageResources.menuKeyReleaseDelay);
  }

  protected continueFlash(event: AnimationEvent): void {
    if (MessageResources.messageFlashAnimations.includes(event.animationName))
      this.showFlash(this.flashStart());
  }

  private openLinkMenuAheadOfKeysOwn(link: HTMLElement, bounds: DOMRect): boolean {
    const menu = new MouseEvent(MessageResources.contextMenuEvent, { bubbles: true, cancelable: true, clientX: bounds.left, clientY: bounds.bottom });
    this.keyedLinkMenu = menu;
    const isLeft = link.dispatchEvent(menu);
    this.keyedLinkMenu = null;
    return isLeft;
  }

  private swallowKeyedMenu(event: MouseEvent): void {
    if (!this.isMenuKeyed || event.button === Resources.secondaryButton || event === this.keyedLinkMenu)
      return;
    this.isMenuKeyed = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  private showFlash(start: Date | null): void {
    if (Object.isNull(start)) {
      this.flashAnimations.clear();
      return;
    }
    for (const animation of this.host.getAnimations({ subtree: true }))
      if (DomType.is(animation, CSSAnimation) && MessageResources.messageFlashAnimations.includes(animation.animationName))
        this.flashAnimations.add(animation);
    for (const animation of this.flashAnimations)
      if (animation.playState === MessageResources.messageFlashCancelledState)
        this.flashAnimations.delete(animation);
      else
        animation.currentTime = this.timeSource.now() - start.getTime() + Number((animation.effect as AnimationEffect).getTiming().delay);
  }

  private measureTools(onCleanup: (cleanup: () => void) => void): void {
    const tools = this.tools()?.nativeElement;
    if (Object.isUndefined(tools))
      return;
    const observer = new ResizeObserver(() => this.host.style.setProperty(MessageResources.messageToolsWidthProperty, `${tools.getBoundingClientRect().width}px`));
    observer.observe(tools);
    onCleanup(() => {
      observer.disconnect();
      this.host.style.removeProperty(MessageResources.messageToolsWidthProperty);
    });
  }

  private startsInProse({ part, edges }: MessageShownPart): boolean {
    return part.isRun ? !part.blocks.slice(0, 1).some(t => t.kind === MessageBlockKind.Code) && !edges.startsInCode : this.isLine(part) && !this.isAttached(part);
  }

  private endsInProse({ part, edges }: MessageShownPart): boolean {
    return part.isRun ? !part.blocks.slice(-1).some(t => t.kind === MessageBlockKind.Code) && !edges.endsInCode : this.isLine(part);
  }

  private kindOf(part: MessagePart): string {
    if (part.isRun)
      return MessageResources.messageTextPartKind;
    const block = part.blocks.at(0);
    if (!(block instanceof MessageSlot))
      return MessageResources.messageAttachmentPartKind;
    return this.slotKinds().get(block.id) ?? (this.isLine(part) ? MessageResources.messageLinePartKind : MessageResources.messageSlotPartKind);
  }

  private meetsInProse(before: MessageShownPart, after: MessageShownPart): boolean {
    return (this.isLine(before.part) || this.isLine(after.part) || after.afterLine) && this.endsInProse(before) && this.startsInProse(after);
  }

  private markDrawn(): boolean {
    this.isMarkingDue = false;
    if (this.isDestroyed)
      return false;
    this.hold();
    this.markShownNeighbours();
    return false;
  }

  private hold(): void {
    this.holder ??= new MessageHolder(this.host);
  }

  private markShownNeighbours(): void {
    if (!this.isGutter()) {
      this.clearShownNeighbours();
      return;
    }
    const parts = this.parts();
    const content = this.content().nativeElement;
    const changes = this.partChanges ??= new MessagePartChanges(content);
    if (!changes.isChanged([parts, this.lineSlots(), this.slotKinds(), this.attachedGaps()]))
      return;
    const elements = [...content.children].filter(t => t.classList.contains(MessageResources.messagePartClass));
    const shown: MessageShownPart[] = [];
    let afterLine = false;
    parts.forEach((part, index) => elements.slice(index, index + 1).forEach(element => {
      const edges = changes.edgesOf(element);
      if (edges.isShown) {
        shown.push(new MessageShownPart(element, part, edges, afterLine));
        afterLine = false;
        return;
      }
      afterLine = this.isLine(part);
      MessageComponent.clear(element);
    }));
    let before = false;
    let previousKind: string | null = null;
    shown.forEach((current, index) => {
      const next = shown[index + 1];
      const after = !Object.isUndefined(next) && this.meetsInProse(current, next);
      MessageComponent.mark(current.element, before, after, Object.isUndefined(next));
      const kind = this.kindOf(current.part);
      MessageComponent.writeKinds(current.element, kind, previousKind, Object.isUndefined(next) ? null : this.kindOf(next.part));
      previousKind = kind;
      current.element.classList.toggle(MessageResources.messagePartPicturedEndClass, current.part.isRun && current.edges.endsInPicture);
      before = after;
    });
    content.classList.toggle(MessageResources.messageSeveralPartsClass, shown.length > 1);
    content.classList.toggle(MessageResources.messageEndsInLineClass, shown.slice(-1).some(t => this.isLine(t.part)));
    MessageComponent.writeAttribute(content, MessageResources.messagePartsEndAttribute, previousKind);
  }

  // Another layout has none of these marks, so they go with the gutter, and are all written again when it comes back.
  private clearShownNeighbours(): void {
    if (Object.isNull(this.partChanges))
      return;
    this.partChanges.stop();
    this.partChanges = null;
    const content = this.content().nativeElement;
    for (const element of content.children)
      MessageComponent.clear(element);
    content.classList.remove(MessageResources.messageSeveralPartsClass, MessageResources.messageEndsInLineClass);
    MessageComponent.writeAttribute(content, MessageResources.messagePartsEndAttribute, null);
  }

  private holdFlashDelay(): void {
    const start = this.flashStart();
    const delay = Object.isNull(start) ? null : -Math.min(this.timeSource.now() - start.getTime(), MessageResources.messageFlashDuration);
    if (delay === this.flashDelay)
      return;
    this.flashDelay = delay;
    if (Object.isNull(delay))
      this.host.style.removeProperty(MessageResources.messageFlashDelayProperty);
    else
      this.host.style.setProperty(MessageResources.messageFlashDelayProperty, `${delay}ms`);
    this.showFlash(start);
  }

  private attachmentOf(event: Event): string | null {
    const attachment = DomType.is(event.target, Element) ? event.target.closest(MessageResources.messageAttachmentSelector) : null;
    return Object.isNull(attachment) ? null : attachment.getAttribute(MessageResources.messageAttachmentAttribute);
  }

  private focusedPart(): HTMLElement {
    const active = this.host.ownerDocument.activeElement;
    return DomType.is(active, HTMLElement) && this.host.contains(active) ? active : this.host.closest<HTMLElement>(MessageResources.messageArticleSelector) ?? this.host;
  }

  private announce(status: MessageStatus): void {
    const shown = this.shownStatus;
    this.shownStatus = status;
    if (shown !== MessageStatus.Streaming || (status !== MessageStatus.Complete && status !== MessageStatus.Error))
      return;
    const text = status === MessageStatus.Error ? MessageResources.formatMessageFailure(this.errorText()) : Resources.messageCompleteText;
    const key = this.key();
    this.announcer.announce(MessageResources.formatMessageAnnouncement(this.author().name, text), AnnouncementPoliteness.Polite,
      Object.isNull(key) ? undefined : { key: MessageResources.formatMessageAnnouncementKey(key, status) });
  }

  // A write that ends once the message is gone, or another one is in its place, shows and announces nothing, and sets no timer.
  private write(text: string, isHere: () => boolean, isNewest: () => boolean): void {
    this.clipboard.writeTextAsync(text).then(
      isWritten => {
        if (isNewest())
          this.showCopy(isWritten ? CopyState.Copied : CopyState.Failed);
        if (isWritten && isHere())
          this.copied.emit(text);
      },
      (error: unknown) => {
        if (isNewest())
          this.showCopy(CopyState.Failed);
        this.errors.handleError(error);
      });
  }

  private showCopy(state: CopyState): void {
    this.clearCopyTimer();
    this.copyState.set(state);
    this.announcer.announce(MessageResources.messageCopyLabels[state], AnnouncementPoliteness.Polite);
    this.cancelCopy = this.timeSource.after(() => {
      this.cancelCopy = null;
      this.copyState.set(CopyState.Ready);
    }, CopyResources.copyFeedbackDuration);
  }

  private clearCopyTimer(): void {
    this.cancelCopy?.();
    this.cancelCopy = null;
  }

  private static mark(element: Element, proseBefore: boolean, proseAfter: boolean, lastShown: boolean): void {
    element.classList.toggle(MessageResources.messagePartProseBeforeClass, proseBefore);
    element.classList.toggle(MessageResources.messagePartProseAfterClass, proseAfter);
    element.classList.toggle(MessageResources.messagePartLastShownClass, lastShown);
  }

  private static clear(element: Element): void {
    MessageComponent.mark(element, false, false, false);
    MessageComponent.writeKinds(element, null, null, null);
    element.classList.remove(MessageResources.messagePartPicturedEndClass);
  }

  private static writeKinds(element: Element, kind: string | null, previous: string | null, next: string | null): void {
    MessageComponent.writeAttribute(element, MessageResources.messagePartKindAttribute, kind);
    MessageComponent.writeAttribute(element, MessageResources.messagePartPreviousAttribute, previous);
    MessageComponent.writeAttribute(element, MessageResources.messagePartNextAttribute, next);
  }

  private static writeAttribute(element: Element, attribute: string, value: string | null): void {
    if (Object.isNull(value))
      element.removeAttribute(attribute);
    else if (element.getAttribute(attribute) !== value)
      element.setAttribute(attribute, value);
  }
}
