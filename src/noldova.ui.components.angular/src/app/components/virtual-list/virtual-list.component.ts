/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  ChangeDetectorRef, Component, DOCUMENT, DestroyRef, ElementRef, Injector, type Signal, type WritableSignal, afterEveryRender, afterNextRender, computed, contentChild, effect, inject, input, output,
  signal, untracked, viewChild, viewChildren
} from "@angular/core";

import "@noldova/context.core";

import { Resources } from "../../../resources.js";
import { AnnouncementPoliteness } from "../../enums/announcement-politeness.js";
import { ButtonVariant } from "../../enums/button-variant.js";
import { FieldMessageKind } from "../../enums/field-message-kind.js";
import { VirtualListAlign } from "../../enums/virtual-list-align.js";
import { VirtualListEdge } from "../../enums/virtual-list-edge.js";
import { VirtualListKind } from "../../enums/virtual-list-kind.js";
import type { IImageLoads } from "../../interfaces/i-image-loads.js";
import type { IMeasuredBox } from "../../interfaces/i-measured-box.js";
import type { IResizeObservers } from "../../interfaces/i-resize-observers.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import type { IVirtualCopiedRows } from "../../interfaces/i-virtual-copied-rows.js";
import type { IVirtualListObserver } from "../../interfaces/i-virtual-list-observer.js";
import type { IVirtualRowContext } from "../../interfaces/i-virtual-row-context.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import { DocumentTokens } from "../../models/document-tokens.js";
import { DomType } from "../../models/dom-type.js";
import { DrawnMeasures } from "../../models/drawn-measures.js";
import { ElementVisibility } from "../../models/element-visibility.js";
import { ElementZoom } from "../../models/element-zoom.js";
import { HeightLedger } from "../../models/height-ledger.js";
import { ResizeTokens } from "../../models/resize-tokens.js";
import { VirtualCopyMessages } from "../../models/virtual-copy-messages.js";
import { VirtualLightPress } from "../../models/virtual-light-press.js";
import { VirtualLightRows } from "../../models/virtual-light-rows.js";
import { VirtualListAnchor } from "../../models/virtual-list-anchor.js";
import { VirtualListChoice } from "../../models/virtual-list-choice.js";
import { VirtualListDrag } from "../../models/virtual-list-drag.js";
import { VirtualListDragRow } from "../../models/virtual-list-drag-row.js";
import { VirtualListFocusPlace } from "../../models/virtual-list-focus-place.js";
import { VirtualListGap } from "../../models/virtual-list-gap.js";
import { VirtualListPace } from "../../models/virtual-list-pace.js";
import { VirtualListJump } from "../../models/virtual-list-jump.js";
import { VirtualListPosition } from "../../models/virtual-list-position.js";
import { VirtualListReadAhead } from "../../models/virtual-list-read-ahead.js";
import { VirtualListRest } from "../../models/virtual-list-rest.js";
import { VirtualListReturn } from "../../models/virtual-list-return.js";
import { VirtualListRow } from "../../models/virtual-list-row.js";
import type { VirtualListSource } from "../../models/virtual-list-source.js";
import { VirtualListState } from "../../models/virtual-list-state.js";
import { VirtualListThumb } from "../../models/virtual-list-thumb.js";
import { VirtualListTokens } from "../../models/virtual-list-tokens.js";
import { VirtualOpeningMargin } from "../../models/virtual-opening-margin.js";
import type { VirtualRowLight } from "../../models/virtual-row-light.js";
import { VirtualRowEnd } from "../../models/virtual-row-end.js";
import { VirtualRowEnds } from "../../models/virtual-row-ends.js";
import type { VirtualRange } from "../../models/virtual-range.js";
import { Announcer } from "../../services/announcer.js";
import { VirtualListSelection } from "../../services/virtual-list-selection.js";
import { VirtualListSelectionResources } from "../../services/virtual-list-selection.resources.js";
import { ButtonComponent } from "../button/button.component.js";
import { FieldMessageComponent } from "../field-message/field-message.component.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { SpinnerComponent } from "../spinner/spinner.component.js";
import { TemplateViewDirective } from "../template-view/template-view.directive.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { VirtualListResources } from "./virtual-list.resources.js";
import { VirtualRowDirective } from "./virtual-row.directive.js";
import { VirtualRowLightViewDirective } from "./virtual-row-light-view.directive.js";

@Component({
  selector: "nol-virtual-list",
  imports: [ButtonComponent, FieldMessageComponent, IconButtonComponent, SpinnerComponent, TemplateViewDirective, TooltipDirective, VirtualRowLightViewDirective],
  templateUrl: "./virtual-list.component.html",
  styleUrl: "./virtual-list.component.css"
})
export class VirtualListComponent<T> {
  private static count: number = 0;

  private readonly id: string = `${VirtualListResources.virtualListIdPrefix}${VirtualListComponent.count++}`;
  private readonly document: Document = inject(DOCUMENT);
  private readonly injector: Injector = inject(Injector);
  private readonly changeDetector: ChangeDetectorRef = inject(ChangeDetectorRef);
  // Retry was chosen with the focus, which went into the list: Retry takes it back when the read fails again, until the items show.
  private isRetryHeld: boolean = false;
  private readonly announcer: Announcer = inject(Announcer);
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly observers: IResizeObservers = inject(ResizeTokens.observers);
  private readonly imageLoads: IImageLoads = inject(DocumentTokens.imageLoads);
  private readonly element: ElementRef<HTMLElement> = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewport: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("viewport");
  private readonly list: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("list");
  private readonly slots: Signal<readonly ElementRef<HTMLElement>[]> = viewChildren<ElementRef<HTMLElement>>("slot");
  private readonly jumpButton: Signal<ElementRef<HTMLElement> | undefined> = viewChild("jumpButton", { read: ElementRef });
  private readonly retryButton: Signal<ElementRef<HTMLElement> | undefined> = viewChild("retryButton", { read: ElementRef });
  private readonly observer: ResizeObserver = this.observers.create(t => this.measure(t));
  private readonly checker: ResizeObserver = this.observers.create(() => this.checkClamp(this.viewport().nativeElement));
  // Created after the measuring observer, so in a frame's sizes it hears of the rows' box after that observer has measured what came in the frame.
  private readonly settler: ResizeObserver = this.observers.create(() => this.checkSettled());
  private readonly observed: Set<Element> = new Set();
  private readonly reserved: WeakSet<HTMLElement> = new WeakSet();
  private readonly follower: IVirtualListObserver = {
    onInserted: (at, count) => this.inserted(at, count),
    onRemoved: (at, count) => this.removed(at, count),
    onUpdated: (at, count) => this.updated(at, count),
    onSwapped: at => this.selection.updated(at, 1)
  };
  private readonly layout: WritableSignal<number> = signal(0);
  private readonly scrollTop: WritableSignal<number> = signal(0);
  private readonly viewHeight: WritableSignal<number> = signal(0);
  private readonly focusIndex: WritableSignal<number | null> = signal(null);
  private readonly partIndex: WritableSignal<number | null> = signal(null);
  private readonly isFocused: WritableSignal<boolean> = signal(false);
  // Content moving under a still pointer is not the person pointing at it: rows show no hover until the pointer moves again.
  protected readonly isScrolling: WritableSignal<boolean> = signal(false);
  private readonly isFailing: Signal<boolean> = computed(() => this.gap()?.isFailed === true);
  private readonly isFocusWaiting: Signal<boolean> = computed(() => {
    const { cache } = this.state();
    cache.revision();
    const focus = this.focusIndex();
    return this.isFocused() && !Object.isNull(focus) && Object.isUndefined(cache.itemAt(focus)) && cache.isSlow(focus);
  });
  private readonly hides: Signal<(item: T) => boolean> = computed(() => this.isFeed() ? this.rowTemplate().hidden() : () => false);
  private anchor: VirtualListAnchor = new VirtualListAnchor(0, 0);
  private clicked: VirtualListAnchor | null = null;
  private pressed: Element | null = null;
  private pressedTop: number = 0;
  private isClickStopped: boolean = false;
  private endClickHold: (() => void) | null = null;
  // What focus landed on outside the view, until the frame after, by which the scroll that brings it into view has told of itself. Its place is taken
  // with the focus, since a row above that a render makes taller moves it before the list hears of that scroll.
  private focused: VirtualListFocusPlace | null = null;
  private endFocusHold: (() => void) | null = null;
  private isPlaced: boolean = false;
  // Whether the place asked for may still be a feed's end, which the feed then follows: until the place's own row is measured, or can't be, and then only
  // while the place stays within the follow's reach of that end. The rows beside it never count, read or not. From then on a held row is let go by the
  // reader's scroll, Jump to latest or a later placement, never by a change of layout.
  private isPlacing: boolean = false;
  // Whether a row was measured, with its item, since the list's source was last set: the first measure that does tells its place.
  private isOpenTold: boolean = false;
  // Whether the browser moved the scroll, with no input from the person, before that measure, which then tells it.
  private isOpenMoved: boolean = false;
  // Whether the current measure measured a row with its item.
  private isRowMeasured: boolean = false;
  // Whether rows the opening let through are being drawn.
  private isGrowing: boolean = false;
  // Whether a pass of the current measure clamped the scroll, which the measure tells once after its last pass.
  private isClampToTell: boolean = false;
  // Whether a render within a measure stopped the clamp checker observing the view, which the next render observes again.
  private isCheckerReleased: boolean = false;
  private latestDistance: number = 0;
  private pendingTop: number | null = null;
  private part: number | Element | null = null;
  private partGap: number = 0;
  private align: VirtualListAlign | null = null;
  private domTop: number = 0;
  // Where the list's own scroll left the view it marked as scrolling, until the browser tells of that scroll.
  private markedTop: number | null = null;
  // A clamp taken while following a feed's end, which the checker looks at again once the frame is laid out.
  private isClampFollowed: boolean = false;
  // A clamp of the view or of the list's own write while following no end, until the list has put the row it holds back where it was: the measure of the
  // rows that made the content shorter does, or else the checker once the frame is laid out, as when the content grew back. The clamp's scroll event,
  // which can come first, moves nothing.
  private isClampHeld: boolean = false;
  // The place the list set its scroll to while following, where the browser clamped that write, until the checker has set it again.
  private clampedTop: number | null = null;
  private toldFollowing: boolean = false;
  private arrived: number = 0;
  private isFocusPending: boolean = false;
  // What held the focus when a row's focus was asked for, which it may still hold when the row comes.
  private focusFrom: Element | null = null;
  private isPointing: boolean = false;
  private isJumped: boolean = false;
  private heldJump: VirtualListJump | null = null;
  private pressing: AbortController = new AbortController();
  private readonly inputs: AbortController = new AbortController();
  // Whether text in the list's rows is selected.
  private isTextSelected: boolean = false;
  private readonly copiedRows: IVirtualCopiedRows<T> = {
    host: () => this.element.nativeElement,
    list: () => this.selectableList(),
    slots: () => this.slots().map(t => t.nativeElement),
    isDrawn: index => !Object.isUndefined(this.state().cache.itemAt(index)) && this.places().some(t => t.index === index),
    isLeftOut: index => this.undrawn().some(t => t.index === index),
    isHidden: item => this.hides()(item),
    itemAt: index => this.state().cache.freshAt(index),
    source: () => this.source(),
    copied: () => this.rowTemplate().copied(),
    messages: () => this.copyMessages(),
    announce: message => this.announcer.announce(message, AnnouncementPoliteness.Polite),
    report: error => this.failed.emit(error)
  };
  protected readonly selection: VirtualListSelection<T> = new VirtualListSelection<T>(this.copiedRows, this.timeSource);
  private hasPersonInput: boolean = false;
  // The last reveal or row focus asked for, until the next render: a source set in the same task is applied only then, and its reset asks again.
  private asked: (() => void) | null = null;
  private isGestureMoving: boolean = false;
  // Whether a change of the rows' layout waits for the next render.
  private isRenderDue: boolean = true;
  private decoding: number = 0;
  private readonly settled: WritableSignal<boolean> = signal(false);

  protected readonly partResources: typeof VirtualListResources = VirtualListResources;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly messageKinds: typeof FieldMessageKind = FieldMessageKind;
  protected readonly isFollowing: WritableSignal<boolean> = signal(false);
  protected readonly isJumpHeld: WritableSignal<boolean> = signal(false);
  protected readonly heldHeight: WritableSignal<number | null> = signal(null);
  // Whether the rows were laid out inside the held height, from the thumb's first scroll or the rows' first change, never from the press itself: after a
  // move the browser lost, a page changed at the next press can make it lose that press too, however far the thumb is then dragged.
  private readonly isHeldLaid: WritableSignal<boolean> = signal(false);
  protected readonly laidHeight: Signal<number | null> = computed(() => this.isHeldLaid() ? this.heldHeight() : null);
  protected readonly shift: WritableSignal<number> = signal(0);
  private thumb: VirtualListThumb = new VirtualListThumb(0, 0, 0, 0);
  // The thumb's middle from a drag's first step until the thumb is released and the rows in view are drawn, and null at any other time, when nothing
  // below is worked out.
  private readonly thumbAt: WritableSignal<number | null> = signal(null);
  // Whether the scrollbar was pressed on its thumb. The browser scrolls a dragged list before the page draws its rows, so what lies under them has to be
  // there from the press: at the first step it would come too late. Showing it lays nothing out anew, and no press was lost by it. It stays set a few
  // frames after the release, since the browser can give the page the drag's last step only then.
  private readonly isThumbPressed: WritableSignal<boolean> = signal(false);
  private endRelease: (() => void) | null = null;
  protected readonly isUnderShown: Signal<boolean> = computed(() => this.isThumbPressed() || !Object.isNull(this.thumbAt()));
  protected readonly overhang: WritableSignal<number> = signal(0);
  protected readonly isPointerFocused: WritableSignal<boolean> = signal(false);
  protected readonly rowTemplate: Signal<VirtualRowDirective<T>> = contentChild.required<VirtualRowDirective<T>>(VirtualRowDirective);
  protected readonly isFeed: Signal<boolean> = computed(() => this.kind() === VirtualListKind.Feed);
  protected readonly isLatestAtStart: Signal<boolean> = computed(() => this.isFeed() && this.latest() === VirtualListEdge.Start);
  protected readonly state: Signal<VirtualListState<T>> = computed(() => {
    const source = this.source();
    return untracked(() => new VirtualListState(source, t => this.failed.emit(t), this.timeSource));
  });
  private readonly rowEnds: VirtualRowEnds = new VirtualRowEnds();
  private readonly lightRows: VirtualLightRows = new VirtualLightRows(this.timeSource, t => this.nearestFirst(t), () => this.isMovedOn());
  private readonly drawnMeasures: DrawnMeasures = new DrawnMeasures();
  private readonly remeasured: WritableSignal<ReadonlySet<number>> = signal(new Set<number>());
  private rowInjectors: ReadonlyMap<string, Injector> = new Map<string, Injector>();
  private readonly overscanBefore: WritableSignal<number> = signal(VirtualListResources.virtualListOverscan);
  private readonly overscanAfter: WritableSignal<number> = signal(VirtualListResources.virtualListOverscan);
  private readonly opening: VirtualOpeningMargin = new VirtualOpeningMargin(this.timeSource, () => this.viewFirst(), () => this.relayout(), () => this.drawGrown());
  private readonly pace: VirtualListPace = new VirtualListPace();
  private readonly ahead: VirtualListReadAhead = new VirtualListReadAhead();
  private readonly readDistance: Signal<number> = computed(() => this.ahead.distance(this.readAhead(), this.readAheadMost()));
  private readonly rest: VirtualListRest = new VirtualListRest(this.timeSource, VirtualListResources.virtualListAheadRestMilliseconds,
    () => this.isMovedOn(), () => this.restAhead());
  protected readonly range: Signal<VirtualRange> = computed(() => this.renderRange(this.marginBefore(), this.opening.of(this.overscanAfter(), !this.isLatestAtStart())),
    { equal: (a, b) => a.equals(b) });
  // A held drag's rows' offset below the whole pixels of their padding.
  protected readonly heldTop: Signal<number | null> = computed(() => {
    if (Object.isNull(this.laidHeight()))
      return null;
    const top = this.range().top - this.shift();
    return top - VirtualListComponent.wholePixelsOf(top);
  });
  // The space below the range, as whole pixels of padding and the part of a pixel left, which the rows' end takes, as the space above them does.
  protected readonly bottomPadding: Signal<number> = computed(() => Object.isNull(this.laidHeight()) ? VirtualListComponent.wholePixelsOf(this.range().bottom) : 0);
  protected readonly endPart: Signal<number> = computed(() => Object.isNull(this.laidHeight()) ? this.range().bottom - this.bottomPadding() : 0);
  protected readonly stop: Signal<number | null> = computed(() => {
    const count = this.state().source.length();
    const focus = this.focusIndex();
    if (count === 0 || this.isFeed() && Object.isNull(focus))
      return null;
    return Math.min(focus ?? this.restingStop(count), count - 1);
  });
  // The rows of the range and those kept outside it, the hidden ones too.
  private readonly places: Signal<readonly VirtualListRow<T>[]> = computed(() => {
    const { source, ledger, cache } = this.state();
    cache.revision();
    this.layout();
    this.lightRows.revision();
    const range = this.range();
    const stop = this.stop();
    const selected = this.selected();
    const hides = this.hides();
    const indexes = Array.from({ length: range.end - range.start }, (_, t) => range.start + t);
    if (!Object.isNull(stop) && (stop < range.start || stop >= range.end))
      indexes.push(stop);
    const part = this.partIndex();
    if (!Object.isNull(part) && part !== stop && (part < range.start || part >= range.end))
      indexes.push(part);
    this.rowEnds.revision();
    indexes.push(...[...this.remeasured(), ...this.selection.ends()].filter((t, at, all) => !indexes.includes(t) && all.indexOf(t) === at));
    // In the order of their places, so that no row moves on the page as it enters or leaves the range, which would end a selection in it.
    indexes.sort((a, b) => a - b);
    const injectors = new Map<string, Injector>();
    const rows = indexes.map(index => {
      const item = cache.itemAt(index);
      const key = Object.isUndefined(item) ? undefined : source.keyOf(item);
      const top = index < range.start || index >= range.end ? ledger.offsetOf(index) : null;
      const injector = Object.isUndefined(key) ? null : this.rowInjectors.get(key) ?? this.rowInjectorOf(key);
      if (!Object.isUndefined(key) && !Object.isNull(injector))
        injectors.set(key, injector);
      const isHidden = !Object.isUndefined(item) && hides(item);
      return new VirtualListRow(this.id, index, item, key, top, ledger.heightOf(index), index === stop, index === selected, isHidden,
        isHidden ? null : this.endBefore(index), injector, t => this.drawLight(t, key, index === stop || index === part || index === selected));
    });
    this.rowInjectors = injectors;
    this.lightRows.keep(new Set<string>(injectors.keys()));
    this.rowEnds.render(new Set<string>(injectors.keys()));
    return rows;
  });
  // A hidden row takes no space, so the page needs no element for it. One the list acts on by its element keeps it: the row that holds the focus or a
  // revealed part, and an end of the selection.
  protected readonly rows: Signal<readonly VirtualListRow<T>[]> = computed(() => {
    const kept = [this.partIndex(), ...this.selection.ends()];
    return this.places().filter(t => !t.isHidden || t.isStop || kept.includes(t.index));
  });
  private readonly undrawn: Signal<readonly VirtualListRow<T>[]> = computed(() => {
    const drawn = new Set(this.rows());
    return this.places().filter(t => !drawn.has(t));
  });
  protected readonly gap: Signal<VirtualListGap | null> = computed(() => {
    const { cache } = this.state();
    cache.revision();
    const visible = this.rangeFor(0);
    let first: number | null = null;
    let isFailed = false;
    let isSlow = false;
    for (let index = visible.start; index < visible.end; index++)
      if (Object.isUndefined(cache.itemAt(index))) {
        first ??= index;
        isFailed ||= cache.isFailed(index);
        isSlow ||= cache.isSlow(index);
      }
    return Object.isNull(first) ? null : new VirtualListGap(isFailed, first === visible.start, isSlow);
  });
  protected readonly isBusy: Signal<boolean> = computed(() => this.busy() || this.gap()?.isFailed === false);

  public readonly source = input.required<VirtualListSource<T>>();
  public readonly label = input.required<string>();
  public readonly kind = input<VirtualListKind>(VirtualListKind.Options);
  public readonly selected = input<number | null>(null);
  public readonly position = input<VirtualListPosition | null>(null);
  public readonly busy = input<boolean>(false);
  public readonly readAhead = input<number>(VirtualListResources.virtualListReadAhead);
  public readonly readAheadMost = input<number>(0);
  public readonly viewFirst = input<boolean>(false);
  public readonly latest = input<VirtualListEdge>(VirtualListEdge.End);
  public readonly jumpGap = input<string | null>(null);
  public readonly isInset = input<boolean>(false);
  public readonly copyMessages = input<VirtualCopyMessages>(new VirtualCopyMessages());
  public readonly activated = output<VirtualListChoice<T>>();
  public readonly positionChange = output<VirtualListPosition>();
  public readonly jumped = output<VirtualListJump>();
  public readonly failed = output<unknown>();
  public readonly isSettled: Signal<boolean> = this.settled.asReadonly();
  public readonly scrollbarDrag: Signal<VirtualListDrag | null> = computed(() => {
    const thumb = this.thumbAt();
    return Object.isNull(thumb) ? null : new VirtualListDrag(this.dragRows(), thumb, !Object.isNull(this.heldHeight()));
  });

  public constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.observer.disconnect();
      this.checker.disconnect();
      this.settler.disconnect();
      this.pressing.abort();
      this.inputs.abort();
      this.endClickHold?.();
      this.endFocusHold?.();
      this.rest.end();
      this.endRelease?.();
      this.opening.end();
      this.lightRows.end();
      this.selection.end();
    });
    afterNextRender(() => {
      this.document.addEventListener(Resources.selectionChangeEvent, () => this.fillSelected(), { signal: this.inputs.signal });
      for (const type of VirtualListResources.virtualListInputEvents)
        this.viewport().nativeElement.addEventListener(type, () => {
          this.drawOpening();
          this.opening.fill();
          this.hasPersonInput = true;
          if (Object.isNull(this.heldHeight())) {
            this.finishRelease();
            this.thumbAt.set(null);
          }
        }, { capture: true, passive: true, signal: this.inputs.signal });
      // On the view first, before what is around the list answers, and on the page for a selection that starts outside the list.
      this.viewport().nativeElement.addEventListener(VirtualListResources.virtualListCopyEvent, event => this.selection.copy(event, this.document.getSelection()),
        { signal: this.inputs.signal });
      this.document.addEventListener(VirtualListResources.virtualListCopyEvent, event => this.selection.copy(event, this.document.getSelection()),
        { signal: this.inputs.signal });
      this.viewport().nativeElement.addEventListener(Resources.rowAnsweredEvent, event => this.answered(event), { signal: this.inputs.signal });
      VirtualListReturn.define(customElements);
      const marker = this.document.createElement(VirtualListResources.virtualListReturnTag);
      marker.hidden = true;
      marker.addEventListener(VirtualListResources.virtualListReturnEvent, () => this.keepPlaceOnReturn(), { signal: this.inputs.signal });
      this.viewport().nativeElement.prepend(marker);
    });
    effect(onCleanup => {
      const state = this.state();
      state.cache.attach();
      state.source.observe(this.follower);
      this.rowEnds.renew();
      this.remeasured.set(new Set<number>());
      untracked(() => this.reset());
      onCleanup(() => {
        state.cache.dispose();
        state.source.unobserve(this.follower);
      });
    });
    effect(() => this.requestRows());
    effect(() => {
      this.rowEnds.revision();
      untracked(() => this.remeasureAfter(this.rowEnds.takeChanged()));
    });
    effect(() => {
      if (this.isFollowing() !== this.toldFollowing)
        untracked(() => this.tell());
    });
    effect(() => {
      this.latest();
      untracked(() => {
        if (!this.isFollowing()) {
          this.follow(this.scrollTop());
          return;
        }
        this.latestDistance = 0;
        this.correct();
      });
    });
    effect(() => {
      this.state().cache.revision();
      untracked(() => {
        this.unsettle();
        this.resolve();
        if (!this.isFollowing())
          this.follow(this.scrollTop());
      });
    });
    effect(() => {
      const jump = this.jumpButton()?.nativeElement;
      if (!this.isFollowing() && !this.isJumpHeld() || Object.isUndefined(jump) || this.focusedElement() !== jump)
        return;
      this.viewport().nativeElement.focus({ preventScroll: true });
    });
    effect(() => {
      const button = this.retryButton()?.nativeElement;
      if (Object.isUndefined(button) || !this.isRetryHeld)
        return;
      this.isRetryHeld = false;
      afterNextRender(() => {
        if (this.isFocusOnPage() || this.viewport().nativeElement.contains(this.focusedElement()))
          button.focus();
      }, { injector: this.injector });
    });
    effect(() => {
      if (Object.isNull(this.gap()))
        this.isRetryHeld = false;
    });
    effect(() => {
      const drag = this.scrollbarDrag();
      if (drag?.isHeld === false && drag.isDrawn)
        this.thumbAt.set(null);
    });
    effect(() => {
      if (this.isFailing())
        this.announcer.announce(VirtualListResources.virtualListFailed, AnnouncementPoliteness.Assertive);
    });
    effect(() => {
      if (this.isFocusWaiting())
        this.announcer.announce(VirtualListResources.virtualListLoading, AnnouncementPoliteness.Polite);
    });
    afterEveryRender({ write: () => {
      this.selection.rendered();
      this.settle();
    } });
  }

  public focus(): void {
    if (this.isFeed()) {
      this.viewport().nativeElement.focus({ preventScroll: true });
      return;
    }
    const stop = this.stop();
    if (!Object.isNull(stop))
      this.moveTo(stop);
  }

  public focusRow(index: number): void {
    this.drawOpening();
    this.ask(() => this.focusRow(index));
    const count = this.state().source.length();
    if (count === 0)
      return;
    this.moveTo(this.shownNear(Math.min(Math.max(0, index), count - 1), count));
  }

  public reveal(index: number, align: VirtualListAlign, part: number | Element | null = null): void {
    this.drawOpening();
    this.ask(() => this.reveal(index, align, part));
    const count = this.state().source.length();
    if (count === 0)
      return;
    const at = this.shownNear(Math.min(Math.max(0, index), count - 1), count);
    if (Object.isNull(part))
      this.show(at, align);
    else
      this.showPart(at, align, part);
  }

  // Whether the list still keeps a revealed row at its alignment as the rows around it are measured: from the reveal until the reader moves the view,
  // resizes a row by a click or clicks in the revealed row while it is still filling in, or a hold or a later placement takes its place.
  public isAligning(): boolean {
    return !Object.isNull(this.align) && this.isPlaced;
  }

  public hold(index: number, part: Element): void {
    const count = this.state().source.length();
    if (count === 0 || this.isFollowing() || !Object.isNull(this.heldJump) || !Object.isNull(this.asked))
      return;
    const at = Math.min(Math.max(0, index), count - 1);
    const box = this.partBox(at, part);
    if (Object.isNull(box))
      return;
    const top = this.scrollTop();
    const rowTop = this.state().ledger.offsetOf(at);
    this.align = null;
    this.isPlaced = true;
    this.isPlacing = false;
    this.part = part;
    this.partGap = top - rowTop - box[0];
    this.partIndex.set(at);
    this.anchor = new VirtualListAnchor(at, top - rowTop);
  }

  protected onScroll(): void {
    const viewport = this.viewport().nativeElement;
    if (viewport.scrollTop !== this.markedTop)
      this.isScrolling.set(true);
    this.markedTop = null;
    const previous = this.domTop;
    this.keepClamp(viewport);
    if (this.domTop < previous && viewport.clientHeight > Math.round(this.viewHeight()))
      this.viewHeight.set(VirtualListComponent.heightOf(viewport));
    const top = viewport.scrollTop;
    const moved = top - this.domTop;
    this.domTop = top;
    if (this.isClampHeld && moved === 0) {
      this.checker.unobserve(viewport);
      this.checker.observe(viewport);
      return;
    }
    this.isClampHeld = false;
    // Rows just drawn above the view of a list that follows its end, laid out shorter than their estimates: their measure, in this frame, puts the view
    // back at the end, so the place the browser cut the scroll to is none its reader was at.
    if (this.isClampFollowed && moved === 0 && this.isMeasureDue())
      return;
    if (this.isUnprompted(moved)) {
      this.correct();
      return;
    }
    if (moved !== 0) {
      this.opening.fill();
      this.takeMove();
    }
    const held = this.heldHeight();
    if (!Object.isNull(held)) {
      if (moved !== 0)
        this.drag(top, moved, held);
      return;
    }
    if (moved !== 0 && this.isThumbPressed())
      this.thumbAt.set(new VirtualListThumb(viewport.clientHeight, viewport.scrollHeight, top, 0).middleAt(top));
    if (moved !== 0 && this.isGestureMoving) {
      this.drawAhead(moved);
      this.paceLight(moved);
    }
    if (!Object.isNull(this.pendingTop)) {
      if (moved !== 0) {
        const target = this.endReached(viewport, this.pendingTop + this.shift() + moved);
        this.follow(target);
        this.scrollTo(target);
        this.tellScrolled();
      }
      return;
    }
    // A move to an end that no gesture made, as an app's script does, has no end of a scroll to put the rows there.
    if (moved !== 0 && !this.isGestureMoving && this.shift() !== 0 && this.isAtEnds(viewport)) {
      const end = this.endReached(viewport, top);
      this.shift.set(0);
      this.padRows();
      this.writeScroll(viewport, end);
    }
    const at = this.domTop + this.shift();
    if (Math.abs(at - this.scrollTop()) < 1)
      return;
    if (moved !== 0)
      this.follow(at, true);
    this.anchor = this.anchorAt(at);
    this.keepDistance(at);
    if (this.isGestureMoving)
      this.holdRowsHeight();
    if (Object.isNull(this.pace.speed))
      this.leaveAhead(at);
    this.scrollTop.set(at);
    this.tellScrolled();
  }

  protected endScroll(): void {
    if (!this.isGestureMoving)
      return;
    this.isGestureMoving = false;
    this.hasPersonInput = false;
    this.rest.wait();
    this.releaseRowsHeight();
    if (Object.isNull(this.heldHeight()) && this.shift() !== 0)
      this.scrollTo(this.endReached(this.viewport().nativeElement, this.scrollTop()));
  }

  protected enter(index: number): void {
    this.focusIndex.set(index);
    this.isFocused.set(true);
  }

  protected movePointer(event: PointerEvent): void {
    if (event.movementX !== 0 || event.movementY !== 0)
      this.isScrolling.set(false);
  }

  protected point(event: PointerEvent): void {
    this.isPointing = true;
    this.pressing.abort();
    const pressing = new AbortController();
    this.fillPressed(event, pressing.signal);
    const release = (): void => {
      this.isPointing = false;
      pressing.abort();
      if (!Object.isNull(this.heldHeight()))
        this.drop();
    };
    for (const type of VirtualListResources.virtualListPressEnds)
      this.element.nativeElement.ownerDocument.addEventListener(type, release, { capture: true, signal: pressing.signal });
    window.addEventListener(Resources.blurEvent, release, { signal: pressing.signal });
    this.pressing = pressing;
    const viewport = this.viewport().nativeElement;
    const box = viewport.getBoundingClientRect();
    const zoom = ElementZoom.of(viewport);
    const x = (event.clientX - box.left) / zoom - viewport.clientLeft;
    if (event.target !== viewport || x >= 0 && x < viewport.clientWidth)
      return;
    this.pendingTop = null;
    this.clampedTop = null;
    this.domTop = viewport.scrollTop;
    this.shift.set(this.scrollTop() - this.domTop);
    this.isHeldLaid.set(false);
    this.heldHeight.set(viewport.scrollHeight);
    this.thumb = new VirtualListThumb(viewport.clientHeight, viewport.scrollHeight, this.domTop, (event.clientY - box.top) / zoom - viewport.clientTop,
      event.button === 0 && event.pointerType !== VirtualListResources.virtualListTouchPointerType);
    this.isThumbPressed.set(this.thumb.isTaken);
    this.lightRows.startDrag();
  }

  protected enterFeed(event: FocusEvent): void {
    if (event.target === event.currentTarget) {
      this.focusIndex.set(null);
      this.isPointerFocused.set(this.isPointing);
    }
    this.isPointing = false;
    if (this.isFollowing() && DomType.is(event.target, Element) && this.list().nativeElement.contains(event.target))
      this.holdFocused(event.target);
  }

  protected leave(event: FocusEvent): void {
    const { relatedTarget, target } = event;
    if (DomType.is(relatedTarget, Node) && this.list().nativeElement.contains(relatedTarget))
      return;
    if (DomType.is(relatedTarget, Node) && relatedTarget.isConnected) {
      this.isFocused.set(false);
      return;
    }
    queueMicrotask(() => {
      this.isFocused.set(DomType.is(target, Node) && !target.isConnected);
    });
  }

  protected press(event: KeyboardEvent, index: number): void {
    if (this.isFeed())
      return;
    const from = this.focusIndex() ?? index;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    if (event.key === Resources.enterKey || event.key === Resources.spaceKey) {
      event.preventDefault();
      this.choose(from);
      return;
    }
    this.go(event, this.targetOf(event.key, from));
  }

  protected choose(index: number, target: EventTarget | null = null): void {
    const { ledger, cache } = this.state();
    const item = cache.itemAt(index);
    if (this.isFeed()) {
      this.takePlaceAt(index);
      if (DomType.is(target, Element) && this.takePress(index, target)) {
        this.clicked = new VirtualListAnchor(index, this.scrollTop() - ledger.offsetOf(index));
        this.holdClick(!Object.isNull(target.closest(VirtualListResources.virtualListResizesRowLaterSelector)));
      }
    } else if (!Object.isUndefined(item))
      this.activated.emit(new VirtualListChoice(index, item));
  }

  protected retry(event: MouseEvent): void {
    const isFromKeys = event.detail === 0 && event.currentTarget === this.focusedElement();
    this.state().cache.retry();
    if (!isFromKeys)
      return;
    this.isRetryHeld = true;
    afterNextRender(() => {
      if (this.isFocusOnPage())
        this.focusInView();
    }, { injector: this.injector });
  }

  protected jump(event: MouseEvent): void {
    const jump = new VirtualListJump(() => this.releaseJump(jump));
    this.jumped.emit(jump);
    this.latestDistance = 0;
    this.release();
    this.isJumped = true;
    this.focusIndex.set(null);
    this.viewport().nativeElement.focus({ preventScroll: true });
    this.isPointerFocused.set(event.detail > 0);
    if (jump.isHeld) {
      this.heldJump = jump;
      this.isJumpHeld.set(true);
      return;
    }
    this.isFollowing.set(true);
    this.scrollTo(this.targetTop());
  }

  protected pressInFeed(event: KeyboardEvent): void {
    if (!this.isFeed() || event.defaultPrevented || event.altKey || event.metaKey || event.shiftKey)
      return;
    if (event.ctrlKey) {
      if (event.key === Resources.homeKey || event.key === Resources.endKey) {
        event.preventDefault();
        this.focusBeside(event.key === Resources.endKey);
      }
      return;
    }
    const isPage = event.key === Resources.pageDownKey || event.key === Resources.pageUpKey;
    const { target } = event;
    const isOnList = target === event.currentTarget || (target as Element).matches(VirtualListResources.virtualListRowSelector);
    const top = isPage || isOnList ? this.scrollTargetOf(event.key) : null;
    if (Object.isNull(top))
      return;
    event.preventDefault();
    const clamped = Math.min(Math.max(0, top), this.endTop());
    if (Math.abs(clamped - this.scrollTop()) < 1)
      return;
    this.release();
    this.follow(clamped);
    this.scrollTo(clamped);
    this.tell();
  }

  private rowInjectorOf(key: string): Injector {
    return Injector.create({
      providers: [
        { provide: VirtualListTokens.rowEnd, useValue: new VirtualRowEnd(key, this.rowEnds) },
        { provide: VirtualListTokens.drawnMeasures, useValue: this.drawnMeasures }
      ],
      parent: this.injector
    });
  }

  // The end of the row shown before a row. The rows hidden between them take no space, so the two stand right under each other.
  private endBefore(index: number): string | null {
    const { source, cache } = this.state();
    const item = cache.itemAt(this.seenFrom(index - 1, -1));
    if (Object.isUndefined(item))
      return null;
    const key = source.keyOf(item);
    const light = this.lightRows.endOf(key);
    return Object.isNull(light) ? this.rowEnds.of(key) : light.end;
  }

  // A row the list has to act on is always full: one that holds the focus or the Tab stop, a revealed part or the selection. So is every row while text
  // of the list is selected, since a selection ends where the row it ends in is replaced.
  private drawLight(context: IVirtualRowContext<T>, key: string | undefined, isFull: boolean): VirtualRowLight | null {
    const light = this.rowTemplate().light();
    if (Object.isUndefined(key) || Object.isNull(light))
      return null;
    if (isFull || this.isTextSelected) {
      this.lightRows.drop(key);
      return null;
    }
    return this.lightRows.draw(key, context.index, context.previousEnd, !this.rowInjectors.has(key), () => untracked(() => light(context)));
  }

  private paceLight(moved: number): void {
    if (Object.isNull(this.rowTemplate().light()))
      return;
    if (Object.isNull(this.heldHeight()))
      this.lightRows.scroll(moved);
    else
      this.lightRows.drag(moved);
  }

  private lightKeys(isWanted: (row: VirtualListRow<T>) => boolean): readonly string[] {
    return VirtualListComponent.keysOf(untracked(() => this.rows()).filter(t => !Object.isNull(t.light) && isWanted(t)));
  }

  private nearestFirst(keys: readonly string[]): readonly string[] {
    const nearest = VirtualListComponent.keysOf(this.rows().toSorted((left, right) => this.awayFromView(left) - this.awayFromView(right)));
    return [...new Set<string>([...nearest, ...keys])].filter(t => keys.includes(t));
  }

  private awayFromView(row: VirtualListRow<T>): number {
    const { ledger } = this.state();
    const start = ledger.offsetOf(row.index);
    const top = this.scrollTop();
    return Math.max(0, start - top - this.viewHeight(), top - start - ledger.heightOf(row.index));
  }

  private static keysOf<T>(rows: readonly VirtualListRow<T>[]): readonly string[] {
    return rows.map(t => t.track).filter(t => Object.isString(t));
  }

  // The full rows take the light ones' place within the event, before the browser acts on it.
  private fillNow(keys: readonly string[]): boolean {
    if (!this.lightRows.fill(keys))
      return false;
    this.changeDetector.detectChanges();
    return true;
  }

  // Asks for the rows drawn and those near them. The effect that asks runs only when the page renders, so a measure that moves the range asks before it
  // draws: a row the source knows has its item in that draw, while one without an item can't be measured, and the view would keep its room empty.
  private requestRows(): void {
    const read = this.readDistance();
    const wanted = this.renderRange(this.overscanBefore() + read, this.overscanAfter() + read);
    const drawn = this.range();
    const focus = this.focusIndex();
    const part = this.partIndex();
    const remeasured = this.remeasured();
    const ends = this.selection.ends();
    untracked(() => {
      const { cache } = this.state();
      cache.keep(focus, part, ...remeasured, ...ends);
      cache.request(wanted.start, wanted.end, drawn.start, drawn.end);
      if (!Object.isNull(focus) && Object.isUndefined(cache.itemAt(focus)))
        this.unsettle();
    });
  }

  // What a person or the app does while a list that opened with its view still draws the rows outside it finds them all there, drawn and measured within
  // the event, before the browser acts on it, as in a list that drew them at once. Before the first measure no place depends on them yet.
  // An app may ask within a ResizeObserver's callback, as once a row it reveals has its size: the browser reports a loop error for each box as deep as
  // the one that has it, or less deep, that is watched anew there or changed its size. So nothing is watched until the next render watches it again.
  private drawOpening(): void {
    untracked(() => {
      if (this.opening.isWhole || !this.isOpenTold)
        return;
      this.opening.fill();
      this.drawGrown();
      this.unobserveRendered(true);
      this.settler.unobserve(this.list().nativeElement);
      this.relayout();
    });
  }

  // The rows the opening lets through are drawn, measured and placed at once: with the space above them laid out for rows not drawn yet, the rows in view
  // would move until those are there.
  private drawGrown(): void {
    this.isGrowing = true;
    this.changeDetector.detectChanges();
    this.settle();
    this.measure(this.slotBoxes());
    this.settle();
    this.isGrowing = false;
  }

  private isMeasureDue(): boolean {
    const { cache, ledger } = this.state();
    return this.places().some(t => !Object.isUndefined(cache.itemAt(t.index)) && !ledger.isMeasured(t.index, t.index + 1));
  }

  // A place the list opens at counts from its row's top, and a row taller than its estimate can seem to end above the view until it's measured. It's drawn
  // with the first rows, since the rows in view would move once it came.
  private marginBefore(): number {
    this.layout();
    const margin = this.opening.of(this.overscanBefore(), this.isLatestAtStart());
    return this.opening.isWhole || this.isFollowing() ? margin : Math.max(margin, this.scrollTop() - this.state().ledger.offsetOf(this.anchor.index));
  }

  // The source has changed already, so the rows it changed and the rest of the opening are drawn in one render.
  private fillOpened(): void {
    if (this.isOpenTold)
      this.opening.fill();
  }

  private fillPressed(event: PointerEvent, signal: AbortSignal): void {
    const { target } = event;
    const isOnLight = DomType.is(target, Element) && this.rows().some(t => t.light?.element.contains(target));
    const { ledger } = this.state();
    const top = this.scrollTop();
    const isFilled = this.fillNow(this.lightKeys(t => ledger.offsetOf(t.index) + t.height > top && ledger.offsetOf(t.index) < top + this.viewHeight()));
    this.lightRows.slow();
    if (isFilled && isOnLight && (event.button === Resources.primaryButton || event.button === Resources.middleButton) && event.pointerType === VirtualListResources.virtualListMouse)
      new VirtualLightPress(this.element.nativeElement.ownerDocument, event, signal);
  }

  private fillSelected(): void {
    const selection = this.document.getSelection();
    this.isTextSelected = !Object.isNull(selection) && !selection.isCollapsed && selection.containsNode(this.list().nativeElement, true);
    if (this.isTextSelected)
      this.fillNow(this.lightRows.keys);
    this.selection.follow(selection);
  }

  // The rows' element, unless it isn't drawn or its text can't be selected, so that a selection around it holds none of it.
  private selectableList(): HTMLElement | null {
    const list = this.list().nativeElement;
    return ElementVisibility.isDrawn(list, true) && getComputedStyle(list).userSelect !== VirtualListSelectionResources.unselectable ? list : null;
  }

  // A view out of the document reads 0 for as long as it is out, while the list keeps its place, which is no move.
  private isMovedOn(): boolean {
    const viewport = this.viewport().nativeElement;
    return viewport.getClientRects().length > 0 && Math.abs(viewport.scrollTop - this.domTop) >= 1;
  }

  // A row whose end changed tells the row after it, which renders with its new gap; when that row is outside the rendered rows and the ledger
  // holds a height it measured with the old gap, the list keeps its item, reading it again if it was dropped, and renders it where the ledger
  // puts it until it is measured again. A row never measured keeps the estimate, which no gap made, so a first mark reads nothing more.
  private remeasureAfter(changed: readonly string[]): void {
    const rows = untracked(() => this.places());
    const { source, ledger } = this.state();
    const count = source.length();
    const shown = new Set<number>(rows.map(t => t.index));
    const next = rows.filter(t => changed.some(u => u === t.track)).map(t => untracked(() => this.seenFrom(t.index + 1, 1)))
      .filter(t => !shown.has(t) && t < count && ledger.isMeasured(t, t + 1));
    if (next.length > 0)
      this.remeasured.update(t => new Set<number>([...t, ...next]));
  }

  private endRemeasure(index: number): void {
    if (this.remeasured().has(index))
      this.remeasured.update(t => new Set<number>([...t].filter(u => u !== index)));
  }

  private releaseJump(jump: VirtualListJump): void {
    if (jump !== this.heldJump)
      return;
    this.release();
    this.isFollowing.set(true);
    this.scrollTo(this.targetTop());
  }

  private scrollTargetOf(key: string): number | null {
    const top = this.scrollTop();
    const page = this.viewHeight() * VirtualListResources.virtualListPageFraction;
    switch (key) {
      case Resources.arrowDownKey:
        return top + VirtualListResources.virtualListLineStep;
      case Resources.arrowUpKey:
        return top - VirtualListResources.virtualListLineStep;
      case Resources.pageDownKey:
        return top + page;
      case Resources.pageUpKey:
        return top - page;
      case Resources.homeKey:
        return 0;
      case Resources.endKey:
        return this.state().ledger.total;
      default:
        return null;
    }
  }

  private go(event: KeyboardEvent, to: number | null): void {
    if (Object.isNull(to))
      return;
    event.preventDefault();
    this.moveTo(Math.min(Math.max(0, to), this.state().source.length() - 1));
  }

  private focusBeside(isAfter: boolean): void {
    const feed = this.viewport().nativeElement;
    const tabbable = [...this.document.querySelectorAll<HTMLElement>(Resources.focusableSelector)]
      .filter(t => t.tabIndex >= 0 && !feed.contains(t) && !t.matches(":disabled") && ElementVisibility.isDrawn(t, true));
    const target = isAfter
      ? tabbable.find(t => (feed.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
      : tabbable.findLast(t => (feed.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_PRECEDING) !== 0);
    target?.focus();
  }

  private inserted(at: number, count: number): void {
    const { ledger } = this.state();
    this.fillOpened();
    ledger.insert(at, count);
    this.selection.inserted(at, count);
    this.remeasured.set(new Set<number>());
    const isAtLatest = at === (this.isLatestAtStart() ? 0 : ledger.count - count);
    this.anchor = this.anchor.afterInsert(at, count);
    this.clicked = this.clicked?.afterInsert(at, count) ?? null;
    if (!Object.isNull(this.partIndex()))
      this.partIndex.set(this.anchor.index);
    const focus = this.focusIndex();
    if (!Object.isNull(focus) && focus >= at)
      this.focusIndex.set(focus + count);
    if (!Object.isNull(this.heldHeight()) && this.isFollowing() && isAtLatest)
      this.arrived += count;
    if (isAtLatest)
      this.reachLatest();
    this.correct();
  }

  private updated(at: number, count: number): void {
    this.selection.updated(at, count);
    this.lightRows.fill(this.lightKeys(t => t.index >= at && t.index < at + count));
    if (this.reachLatest())
      this.correct();
  }

  private reachLatest(): boolean {
    if (!this.isFollowing() || this.isGestureMoving || !Object.isNull(this.heldHeight()))
      return false;
    this.latestDistance = 0;
    return true;
  }

  private removed(at: number, count: number): void {
    const { source, ledger } = this.state();
    this.fillOpened();
    ledger.remove(at, count);
    this.selection.removed(at, count);
    this.remeasured.set(new Set<number>());
    const isAtLatest = at === (this.isLatestAtStart() ? 0 : ledger.count);
    const first = this.arrivedFirst(ledger.count + count);
    this.arrived -= Math.max(0, Math.min(at + count, first + this.arrived) - Math.max(at, first));
    const isRevealedRemoved = !Object.isNull(this.align) && this.anchor.index >= at && this.anchor.index < at + count;
    this.anchor = this.anchor.afterRemove(at, count);
    if (isRevealedRemoved) {
      this.align = null;
      this.anchor = new VirtualListAnchor(this.anchor.index, 0);
    }
    this.clicked = this.clicked?.afterRemove(at, count) ?? null;
    const part = this.partIndex();
    if (!Object.isNull(part) && part >= at && part < at + count) {
      this.part = null;
      this.partIndex.set(null);
    } else if (!Object.isNull(part))
      this.partIndex.set(this.anchor.index);
    const focus = this.focusIndex();
    const length = source.length();
    if (!Object.isNull(focus) && focus >= at)
      this.focusIndex.set(length === 0 ? null : Math.min(Math.max(at, focus - count), length - 1));
    if (isAtLatest)
      this.reachLatest();
    this.correct();
  }

  private reset(): void {
    const { source, ledger } = this.state();
    this.selection.end();
    this.lightRows.end();
    this.thumbAt.set(null);
    this.opening.restart();
    this.ahead.restart();
    const position = this.isFeed() ? this.position() : null;
    const anchor = Object.isNull(position)
      ? new VirtualListAnchor(0, 0)
      : new VirtualListAnchor(Math.min(Math.max(0, position.index), Math.max(0, source.length() - 1)), position.distance, position.key);
    const isJumped = this.isJumped;
    this.isFollowing.set(this.isFeed() && (Object.isNull(position) || position.isFollowing || isJumped));
    this.toldFollowing = this.isFollowing();
    this.release();
    this.isPlaced = !Object.isNull(position) && !this.isFollowing();
    this.isPlacing = this.isPlaced;
    this.isOpenTold = false;
    this.isOpenMoved = false;
    this.latestDistance = 0;
    this.arrived = 0;
    this.focusIndex.set(null);
    this.countHidden(this.isFollowing() ? this.isLatestAtStart() ? 0 : source.length() : anchor.index);
    this.scrollTo(this.isFollowing() ? this.targetTop() : ledger.topOf(anchor));
    this.anchor = anchor;
    this.relayout();
    if (isJumped)
      this.tell();
    const asked = this.asked;
    this.asked = null;
    asked?.();
  }

  private ask(call: () => void): void {
    this.asked = call;
    afterNextRender(() => {
      if (this.asked === call)
        this.asked = null;
    }, { injector: this.injector });
  }

  private resolve(): void {
    const { source, cache } = this.state();
    const resolved = this.anchor.resolve(t => cache.findIndex(item => source.keyOf(item) === t));
    if (resolved === this.anchor)
      return;
    const isMoved = resolved.index !== this.anchor.index;
    this.anchor = new VirtualListAnchor(resolved.index, resolved.distance);
    if (isMoved)
      this.correct();
  }

  // Every way a feed starts to follow its end comes through here, so none starts from an estimated height: one refused here is asked again by the
  // measure of those rows. Rows that all fit the view leave nowhere to jump to, so a feed follows then, also when it holds a row it was asked to show.
  private follow(top: number, isOwn: boolean = false): void {
    if (!this.isFeed())
      return;
    const { source, cache } = this.state();
    const distance = this.distanceOf(this.reachable(top));
    const isNear = this.isClickStopped ? distance < 1 : distance <= VirtualListResources.virtualListFollowDistance;
    if (this.isFollowing() && !isNear)
      this.isFollowing.set(false);
    else if (!this.isFollowing() && isNear && (!this.isPlaced || this.isPlacing || this.isWholeInView()) && this.isDistanceKnown(top)
      && !Object.isUndefined(cache.itemAt(this.isLatestAtStart() ? 0 : source.length() - 1))) {
      this.isFollowing.set(true);
      this.isClickStopped = false;
      this.isPlaced = false;
      this.isPlacing = false;
    } else if (this.isPlacing)
      this.isPlacing = this.canBeEnd(top);
    if (this.isFollowing())
      this.latestDistance = isOwn ? distance : Math.max(0, distance);
  }

  // Before the list's rows are first measured, a scroll the browser makes tells nothing yet: the open's measure tells the place it settles at.
  private tellScrolled(): void {
    if (this.isOpenTold || this.hasPersonInput)
      this.tell();
    else
      this.isOpenMoved = true;
  }

  private tell(): void {
    const { source, cache } = this.state();
    const told = this.toldAnchor();
    const item = cache.itemAt(told.index);
    this.toldFollowing = this.isFollowing();
    this.positionChange.emit(new VirtualListPosition(told.index, Object.isUndefined(item) ? null : source.keyOf(item), told.distance, this.isFollowing()));
  }

  private focusInView(): void {
    const stop = this.stop();
    const visible = this.rangeFor(0);
    if (this.isFeed() || Object.isNull(stop) || stop >= visible.start && stop < visible.end) {
      this.focus();
      return;
    }
    this.focusIndex.set(visible.start);
    this.pendFocus();
  }

  private renderRange(before: number, after: number): VirtualRange {
    this.layout();
    const { cache, ledger } = this.state();
    const hides = this.hides();
    return ledger.renderRangeFor(this.scrollTop(), this.viewHeight(), before, after, index => {
      const item = cache.itemAt(index);
      return Object.isUndefined(item) ? null : hides(item);
    }, this.isAtUnmeasuredEnd());
  }

  // A step faster than the overscan would show rows not drawn yet for a frame, so the list draws as far as the next step can reach. As the scroll slows,
  // the rows already drawn ahead stay until the view reaches them, so none is drawn twice, and the ones left when it rests go soon after.
  private drawAhead(moved: number): void {
    const step = Math.abs(moved);
    const reach = this.pace.take(moved, this.timeSource.elapsed());
    this.ahead.take(this.pace.speed);
    this.rest.wait();
    this.overscanBefore.update(t => moved < 0 ? Math.max(VirtualListResources.virtualListOverscan, reach, t - step) : VirtualListResources.virtualListOverscan);
    this.overscanAfter.update(t => moved > 0 ? Math.max(VirtualListResources.virtualListOverscan, reach, t - step) : VirtualListResources.virtualListOverscan);
  }

  // A place further off than the list reads is reached by a jump, whose reader scrolls no further there, so the last scroll's distance ends with it.
  private leaveAhead(top: number): void {
    if (Math.abs(top - this.scrollTop()) > this.readDistance())
      this.ahead.restart();
  }

  // A gesture that pauses keeps the rows ahead for its next step; they go once it has ended and rested.
  private restAhead(): void {
    this.pace.rest();
    if (this.isGestureMoving)
      return;
    this.overscanBefore.set(VirtualListResources.virtualListOverscan);
    this.overscanAfter.set(VirtualListResources.virtualListOverscan);
  }

  private rangeFor(margin: number): VirtualRange {
    this.layout();
    return this.state().ledger.rangeFor(this.scrollTop(), this.viewHeight(), margin);
  }

  private targetOf(key: string, from: number): number | null {
    const { source, ledger } = this.state();
    switch (key) {
      case Resources.arrowDownKey:
        return from + 1;
      case Resources.arrowUpKey:
        return from - 1;
      case Resources.homeKey:
        return 0;
      case Resources.endKey:
        return source.length() - 1;
      case Resources.pageDownKey:
        return ledger.indexAt(ledger.offsetOf(from) + this.viewHeight());
      case Resources.pageUpKey:
        return ledger.indexAt(Math.max(0, ledger.offsetOf(from) - this.viewHeight()));
      default:
        return null;
    }
  }

  // The rows the source has at hand and knows to be hidden take no space from the start, on both sides of the place the list opens at, as far as the view
  // and its margin reach. Counted with the estimate until the first measure, they would take the place of the rows in view, which would then be drawn a
  // few at a time.
  private countHidden(from: number): void {
    const { source, ledger, cache } = this.state();
    const hides = this.hides();
    const reach = this.viewHeight() + VirtualListResources.virtualListOverscan;
    for (const step of [-1, 1]) {
      let room = reach;
      for (let index = step < 0 ? from - 1 : from; index >= 0 && index < source.length() && room > 0; index += step) {
        if (!ledger.isMeasured(index, index + 1)) {
          const item = cache.itemAt(index) ?? source.knownAt(index);
          if (Object.isUndefined(item))
            break;
          if (hides(item))
            ledger.measure(index, 0);
        }
        room -= ledger.expectedOf(index);
      }
    }
  }

  private targetTop(): number {
    const { ledger } = this.state();
    let top = ledger.topOf(this.anchor);
    if (this.isFeed() && this.isFollowing())
      top = this.isLatestAtStart() ? this.arrivedHeight() + this.latestDistance : this.latestEndTop() - this.latestDistance;
    return top >= ledger.total - this.viewHeight() ? Math.max(top, this.endTop()) : Math.max(0, top);
  }

  private distanceOf(top: number): number {
    return this.isLatestAtStart() ? top - this.arrivedHeight() : this.latestEndTop() - top;
  }

  // The browser's end is the rows' height and the view's, each rounded to the nearer whole pixel, apart, and it keeps a scroll there through later
  // layouts, at any device pixel ratio, so the list takes that end, also for a place at or past the end before either is rounded: one rounded down,
  // or from the view's own height, can leave up to a pixel of the last row out of the view.
  private endTop(): number {
    return Math.max(0, Math.round(this.state().ledger.total) - Math.round(this.viewHeight()));
  }

  private latestEndTop(): number {
    return Math.round(this.state().ledger.total - this.arrivedHeight()) - Math.round(this.viewHeight());
  }

  // A distance within the follow's reach counts once the rows up to the end are measured: one told from estimates would stay once they shrink, and leave
  // a feed that follows short of its end. So does a place held in a row that is still filling in. A reader at the very end is there whatever the rows measure.
  private isDistanceKnown(top: number): boolean {
    if (!this.isPlaced && this.distanceOf(top) < 1)
      return true;
    const { ledger } = this.state();
    const index = ledger.indexAt(top);
    const held = this.isPlaced ? this.anchor.index : index;
    if (this.isPlaced && this.isFillingAt(held))
      return false;
    return this.isLatestAtStart() ? ledger.isMeasured(0, Math.max(index, held)) : ledger.isMeasured(Math.min(index, held), ledger.count);
  }

  // Whether every row is measured and the view has room for them all.
  private isWholeInView(): boolean {
    const { ledger } = this.state();
    return this.endTop() === 0 && ledger.isMeasured(0, ledger.count);
  }

  // A view with room for every row stands at its start, wherever a row or part it was asked to show would put it.
  private reachable(top: number): number {
    return this.isWholeInView() ? 0 : top;
  }

  private isEndNear(top: number): boolean {
    return this.distanceOf(top) <= VirtualListResources.virtualListFollowDistance;
  }

  // Whether a place asked for is within the follow's reach of a feed's end, or its own row is still to be measured. A row whose read failed won't be.
  private canBeEnd(top: number): boolean {
    const { ledger, cache } = this.state();
    const { index } = this.anchor;
    const isMeasured = ledger.isMeasured(index, index + 1);
    return this.isEndNear(top) || !isMeasured && !(Object.isUndefined(cache.itemAt(index)) && cache.isFailed(index));
  }

  private alignedTop(index: number, align: VirtualListAlign, scrollTop: number = this.scrollTop()): number {
    return Math.min(Math.max(0, this.wantedTop(index, align, scrollTop)), this.endTop());
  }

  private wantedTop(index: number, align: VirtualListAlign, scrollTop: number = this.scrollTop()): number {
    const { ledger } = this.state();
    const top = ledger.offsetOf(index);
    return this.alignTop(top, top + ledger.heightOf(index), align, scrollTop);
  }

  private alignTop(top: number, bottom: number, align: VirtualListAlign, scrollTop: number = this.scrollTop()): number {
    const view = this.viewHeight();
    switch (align) {
      case VirtualListAlign.Start:
        return top;
      case VirtualListAlign.Center:
        return (top + bottom - view) / 2;
      case VirtualListAlign.End:
        return bottom - view;
      default:
        return top < scrollTop ? top : Math.max(scrollTop, Math.min(top, bottom - view));
    }
  }

  // Each way to show a row takes a clamp first, so one whose scroll event is still to come isn't a move away from the row, also when the rows have grown
  // again by then.
  private show(index: number, align: VirtualListAlign): void {
    this.keepClamp(this.viewport().nativeElement);
    this.lightRows.slow();
    const { ledger } = this.state();
    const top = this.alignedTop(index, align);
    const held = this.heldAlign(index, align);
    this.release();
    this.follow(top);
    this.isPlaced = !this.isFollowing();
    this.align = held;
    this.anchor = new VirtualListAnchor(index, top - ledger.offsetOf(index));
    this.isPlacing = this.isPlaced && this.canBeEnd(top);
    this.scrollTo(top);
  }

  private heldAlign(index: number, align: VirtualListAlign): VirtualListAlign {
    if (align !== VirtualListAlign.Nearest)
      return align;
    const top = this.wantedTop(index, align);
    if (Math.abs(top - this.scrollTop()) < 1)
      return VirtualListAlign.Nearest;
    return top === this.state().ledger.offsetOf(index) ? VirtualListAlign.Start : VirtualListAlign.End;
  }

  // A revealed row keeps its alignment as its rows are measured. One revealed by Nearest stays where it is unless its measured height leaves part of it
  // outside the view, when it moves the least that shows it whole again.
  private keepAlign(): void {
    if (Object.isNull(this.align) || !this.isPlaced)
      return;
    const { ledger } = this.state();
    const { index } = this.anchor;
    this.anchor = new VirtualListAnchor(index, this.alignedTop(index, this.align, ledger.topOf(this.anchor)) - ledger.offsetOf(index));
  }

  private showPart(index: number, align: VirtualListAlign, part: number | Element): void {
    this.lightRows.slow();
    this.measureSlot(index);
    const box = this.partBox(index, part);
    if (Object.isNull(box)) {
      this.show(index, align);
      return;
    }
    const { ledger } = this.state();
    const rowTop = ledger.offsetOf(index);
    const top = Math.max(0, this.alignTop(rowTop + box[0], rowTop + box[1], align));
    this.keepClamp(this.viewport().nativeElement);
    this.release();
    this.follow(top);
    this.isPlaced = !this.isFollowing();
    if (this.isPlaced) {
      this.part = part;
      this.partGap = top - rowTop - box[0];
      this.partIndex.set(index);
    }
    this.anchor = new VirtualListAnchor(index, top - rowTop);
    this.isPlacing = this.isPlaced && this.canBeEnd(top);
    this.scrollTo(Math.min(top, this.endTop()));
  }

  private measureSlot(index: number): void {
    const slot = this.slotOf(index);
    if (!Object.isUndefined(slot) && this.state().ledger.measure(index, VirtualListComponent.heightOf(slot)))
      this.relayout();
  }

  private slotOf(index: number): HTMLElement | undefined {
    return this.slots().find(t => t.nativeElement.getAttribute(Resources.virtualListRowAttribute) === String(index))?.nativeElement;
  }

  private isFillingAt(index: number): boolean {
    const slot = this.slotOf(index);
    return !Object.isUndefined(slot) && VirtualListComponent.isFilling(slot);
  }

  // Whether the press is on a control that resizes its row, whose place in the row is kept to tell what comes in above it.
  private takePress(index: number, target: Element): boolean {
    const control = target.closest(VirtualListResources.virtualListResizesRowSelector);
    if (Object.isNull(control))
      return false;
    this.pressed = control;
    this.pressedTop = this.topInRow(index, control, 0);
    return true;
  }

  // A press in a row that is still filling in tells the reader is there, so a place the list was given in it, as a saved one, gives way to what is in
  // view. A held part keeps its own place.
  private takePlaceAt(index: number): void {
    if (!this.isPlaced || !Object.isNull(this.part) || !this.isFillingAt(index))
      return;
    this.isPlaced = false;
    this.isPlacing = false;
    this.anchor = this.anchorAt(this.scrollTop());
  }

  private topInRow(index: number, part: Element, goneTop: number): number {
    const box = this.partBox(index, part);
    return Object.isNull(box) ? goneTop : box[0];
  }

  private static isFilling(row: Element): boolean {
    return !Object.isNull(row.querySelector(VirtualListResources.virtualListFillsAboveSelector));
  }

  private partBox(index: number, part: number | Element): readonly [number, number] | null {
    if (Object.isNumber(part))
      return [part, part];
    const slot = this.slotOf(index);
    if (Object.isUndefined(slot) || !slot.contains(part))
      return null;
    const box = part.getBoundingClientRect();
    const zoom = ElementZoom.of(slot);
    const top = (box.top - slot.getBoundingClientRect().top) / zoom;
    return [top, top + box.height / zoom];
  }

  // An element's height in its own pixels, as the scroll position, the view's size and every length the list sets.
  private static heightOf(element: Element): number {
    return element.getBoundingClientRect().height / ElementZoom.of(element);
  }

  private keepPart(): readonly [number, number] | null {
    if (Object.isNull(this.part) || !this.isPlaced)
      return null;
    const box = this.partBox(this.anchor.index, this.part);
    if (!Object.isNull(box))
      this.anchor = new VirtualListAnchor(this.anchor.index, box[0] + this.partGap);
    return box;
  }

  private holdPartAt(top: number, box: readonly [number, number]): void {
    const { index } = this.anchor;
    const rowTop = this.state().ledger.offsetOf(index);
    this.partGap = top - rowTop - box[0];
    this.anchor = new VirtualListAnchor(index, top - rowTop);
  }

  private moveTo(index: number): void {
    this.show(index, VirtualListAlign.Nearest);
    this.focusIndex.set(index);
    this.pendFocus();
  }

  private pendFocus(): void {
    this.isFocusPending = true;
    this.focusFrom = this.focusedElement();
  }

  private drag(top: number, moved: number, held: number): void {
    const arrived = this.arrivedHeight();
    const start = this.isLatestAtStart() ? arrived : 0;
    const end = Math.max(start, this.isLatestAtStart() ? this.endTop() : this.latestEndTop());
    const from = Math.min(Math.max(this.scrollTop(), start), end);
    const was = top - moved;
    const step = moved > 0 ? moved * (end - from) / Math.max(held - this.viewHeight() - was, moved) : moved * (from - start) / Math.max(was, -moved);
    const target = Math.min(Math.max(start, from + step), end);
    this.paceLight(target - from);
    this.ahead.restart();
    this.follow(target);
    this.scrollTo(target);
    if (this.thumb.move(moved))
      this.thumbAt.set(this.thumb.middleAt(top));
    this.tell();
  }

  // The rows in view and whether each is there: its item read, and then also drawn and measured, or its read failed, which the list says in its place.
  private dragRows(): readonly VirtualListDragRow[] {
    const { cache, ledger } = this.state();
    cache.revision();
    this.layout();
    const top = this.scrollTop();
    const rows: VirtualListDragRow[] = [];
    for (let index = ledger.indexAt(top); index < ledger.count && ledger.offsetOf(index) < top + this.viewHeight(); index++) {
      const height = ledger.heightOf(index);
      const isMissing = Object.isUndefined(cache.itemAt(index));
      const isRead = !isMissing || cache.isFailed(index);
      if (height > 0)
        rows.push(new VirtualListDragRow(index, ledger.offsetOf(index) - top, height, isRead, isRead && (isMissing || ledger.isMeasured(index, index + 1))));
    }
    return rows;
  }

  private drop(): void {
    this.heldHeight.set(null);
    this.isThumbPressed.set(this.thumb.isTaken);
    this.waitForLastStep(VirtualListResources.virtualListReleaseFrames);
    this.shift.set(0);
    this.arrived = 0;
    this.correct();
  }

  private waitForLastStep(framesLeft: number): void {
    this.endRelease = this.timeSource.frame(() => framesLeft === 1 ? this.finishRelease() : this.waitForLastStep(framesLeft - 1));
  }

  private finishRelease(): void {
    this.endRelease?.();
    this.endRelease = null;
    this.isThumbPressed.set(false);
  }

  private arrivedHeight(): number {
    const { ledger } = this.state();
    const first = this.arrivedFirst(ledger.count);
    let height = 0;
    for (let index = first; index < first + this.arrived; index++)
      height += ledger.heightOf(index);
    return height;
  }

  private arrivedFirst(count: number): number {
    return this.isLatestAtStart() ? 0 : count - this.arrived;
  }

  private scrollTo(top: number): void {
    if (Object.isNull(this.heldHeight())) {
      this.pendingTop = top;
      this.shift.set(0);
    } else {
      this.isHeldLaid.set(true);
      this.shift.set(top - this.domTop);
    }
    if (!this.isPlaced)
      this.anchor = this.anchorAt(top);
    this.leaveAhead(top);
    this.scrollTop.set(top);
    this.rebaseClick(top);
  }

  private rebaseClick(top: number): void {
    if (!Object.isNull(this.clicked))
      this.clicked = new VirtualListAnchor(this.clicked.index, top - this.state().ledger.offsetOf(this.clicked.index));
  }

  // A view moved since the list last saw it, by a gesture or by a script or the browser bringing an element into view before the scroll's event
  // comes, is where the reader is; a measure that lands first keeps that place rather than the list's own. While a place the list set waits to be
  // written again, as between the passes of one measure, the browser clamped the list's own scroll, as rows shorter than their estimates rendered, and
  // the list keeps the row it holds.
  private isMovedOutside(moved: number): boolean {
    return Object.isNull(this.pendingTop) && Object.isNull(this.heldHeight()) && Math.abs(moved) >= 1 && !this.isUnprompted(moved);
  }

  private isUnprompted(moved: number): boolean {
    return !this.hasPersonInput && (this.isLatestAtStart() ? moved > 0 : moved < 0) && this.isFeed() && this.isFollowing() && Object.isNull(this.heldHeight())
      && !this.isFocusedShown();
  }

  // Whether the view moved to show what focus just landed on, as when a screen reader or an app focuses a control in a row outside the view: that move
  // is made for the reader, so a feed that follows its end keeps it.
  private isFocusedShown(): boolean {
    if (Object.isNull(this.focused))
      return false;
    const viewport = this.viewport().nativeElement;
    return this.focused.isShown(viewport.scrollTop, viewport.clientHeight);
  }

  // What is whole in view where the list last saw the view needs no move to show, so a move that comes with its focus is the browser's, as a clamp is.
  private holdFocused(target: Element): void {
    this.endFocusHold?.();
    this.endFocusHold = null;
    this.focused = null;
    const viewport = this.viewport().nativeElement;
    const zoom = ElementZoom.of(viewport);
    const box = target.getBoundingClientRect();
    const top = (box.top - viewport.getBoundingClientRect().top) / zoom + viewport.scrollTop;
    const place = new VirtualListFocusPlace(top, top + box.height / zoom);
    if (place.isWhole(this.domTop, viewport.clientHeight))
      return;
    this.focused = place;
    this.endFocusHold = this.timeSource.frame(() => {
      this.endFocusHold = null;
      this.focused = null;
    });
  }

  private answered(event: Event): void {
    const row = event.composedPath().find(t => DomType.is(t, Element) && t.hasAttribute(Resources.virtualListRowAttribute));
    if (DomType.is(row, Element) && this.clicked?.index === Number(row.getAttribute(Resources.virtualListRowAttribute)))
      this.holdClick(false);
  }

  private holdClick(isLater: boolean): void {
    this.endClickHold?.();
    this.endClickHold = null;
    if (isLater)
      return;
    this.endClickHold = this.timeSource.frame(() => {
      this.endClickHold = this.timeSource.frame(() => {
        this.endClickHold = null;
        this.clicked = null;
      });
    });
  }

  // A move of the view, whether a scroll's event or a measure landing before it sees it first: the person's input that started it counts from here until
  // the scroll ends.
  private takeMove(): void {
    this.clampedTop = null;
    this.isGestureMoving = this.hasPersonInput;
    if (this.hasPersonInput)
      this.asked = null;
    this.release();
  }

  private release(): void {
    this.clicked = null;
    this.part = null;
    this.align = null;
    this.partIndex.set(null);
    this.isClickStopped = false;
    this.isPlaced = false;
    this.isPlacing = false;
    this.isJumped = false;
    this.heldJump = null;
    this.isJumpHeld.set(false);
  }

  private shownNear(index: number, count: number): number {
    return Math.min(this.shownFrom(index, 1), count - 1);
  }

  // The first place from one on, that one included, whose row isn't hidden, going down or up. A row not loaded counts as shown, and so does the place
  // past either end of the list.
  private shownFrom(index: number, step: number): number {
    const { cache } = this.state();
    const hides = this.hides();
    let at = index;
    for (let item = cache.itemAt(at); !Object.isUndefined(item) && hides(item); item = cache.itemAt(at))
      at += step;
    return at;
  }

  // As shownFrom, but past the hidden rows the list dropped from its items too: they can't be asked, but each was measured at 0. A row that is to be
  // reached asks shownFrom instead, since a dropped row may be shown by now.
  private seenFrom(index: number, step: number): number {
    const { cache, ledger } = this.state();
    let at = this.shownFrom(index, step);
    while (at >= 0 && at < ledger.count && ledger.heightOf(at) === 0 && Object.isUndefined(cache.itemAt(at)))
      at = this.shownFrom(at + step, step);
    return at;
  }

  private restingStop(count: number): number {
    const selected = this.selected() ?? -1;
    return selected >= 0 && selected < count ? selected : 0;
  }

  private toldAnchor(): VirtualListAnchor {
    return this.isAnchorOutside() ? this.state().ledger.anchorAt(this.state().ledger.topOf(this.anchor)) : this.anchor;
  }

  private isAnchorOutside(): boolean {
    const { index, distance } = this.anchor;
    return -distance >= this.viewHeight() || distance >= this.state().ledger.heightOf(index);
  }

  private anchorAt(top: number): VirtualListAnchor {
    const { ledger, cache } = this.state();
    const anchor = ledger.anchorAt(top);
    const end = top + this.viewHeight();
    let index = anchor.index;
    let unmeasured: number | null = null;
    // A row read ahead and never drawn stands at its estimate, so a long step holds the first measured row in view, one its reader may be looking at.
    // At the start it holds the first loaded row, measured or not, since rows that grow above a lower one would move the list off its start.
    for (; index < ledger.count && ledger.offsetOf(index) < end; index++)
      if (cache.isPlaced(index)) {
        if (top < 1 || ledger.isMeasured(index, index + 1))
          return new VirtualListAnchor(index, top - ledger.offsetOf(index));
        if (Object.isNull(unmeasured))
          unmeasured = index;
      }
    if (!Object.isNull(unmeasured))
      return new VirtualListAnchor(unmeasured, top - ledger.offsetOf(unmeasured));
    // No row above the first can move it, so a jump to the start stays there while its rows come, whatever loaded rows it left far below.
    if (top < 1)
      return anchor;
    const after = cache.firstPlacedFrom(index);
    const before = cache.lastPlacedBefore(anchor.index);
    const isAfterNearer = !Object.isNull(after) && (Object.isNull(before) || ledger.offsetOf(after) - end <= top - ledger.offsetOf(before + 1));
    if (isAfterNearer)
      return new VirtualListAnchor(after, top - ledger.offsetOf(after));
    return Object.isNull(before) ? anchor : new VirtualListAnchor(before, top - ledger.offsetOf(before));
  }

  private relayout(): void {
    this.isHeldLaid.set(true);
    this.layout.update(t => t + 1);
    this.unsettle();
  }

  private unsettle(): void {
    this.isRenderDue = true;
    this.settled.set(false);
  }

  // The rows are settled once every element the list measures has had its sizes taken, none moved a row, the render they asked for has run and drawn
  // every row's item or its failed read in full, but for the row an unfocused list keeps for the Tab key, and no image is decoding. A frame's sizes come after
  // its layout, so this is known in the frame it settles. A place whose own row a settled list doesn't draw waits for no measure of it.
  // The place the list holds waits for no row drawn only for a fast scroll's next step: held by a row out of the view until those are read, the rows
  // in view would move when one of them grows.
  private checkSettled(): void {
    const { cache } = this.state();
    if (this.isRenderDue || !Object.isNull(this.pendingTop))
      return;
    const rows = this.places();
    const waiting = rows.map(t => t.index).filter(t => Object.isUndefined(cache.itemAt(t)) && !cache.isFailed(t) && !this.isUnreadStop(t));
    if (rows.length > 0 && waiting.length === 0)
      this.opening.start();
    if (this.decoding > 0 || waiting.length > 0 && !this.areOnlyAhead(waiting))
      return;
    cache.placeAll();
    const top = this.scrollTop();
    if (waiting.length === 0) {
      this.settled.set(this.lightRows.keys.length === 0);
      this.isPlacing &&= this.isEndNear(top) || this.canBeEnd(top) && !Object.isUndefined(this.slotOf(this.anchor.index));
    }
    if (!this.isPlaced)
      this.anchor = this.anchorAt(top);
  }

  private areOnlyAhead(indexes: readonly number[]): boolean {
    const drawn = this.range();
    const near = this.state().ledger.renderRangeFor(this.scrollTop(), this.viewHeight(), VirtualListResources.virtualListOverscan);
    return indexes.every(t => t >= drawn.start && t < drawn.end && (t < near.start || t >= near.end));
  }

  // A list no one has focused keeps a row for the Tab key outside the view, whose item it doesn't read until the focus comes.
  private isUnreadStop(index: number): boolean {
    const range = this.range();
    return Object.isNull(this.focusIndex()) && index === this.stop() && index !== this.partIndex() && (index < range.start || index >= range.end);
  }

  // Taking the rows' box on again makes the observer give its size once more, after the next layout.
  private armSettler(): void {
    const list = this.list().nativeElement;
    this.settler.unobserve(list);
    this.settler.observe(list);
  }

  private correct(): void {
    this.scrollTo(this.targetTop());
    this.relayout();
  }

  // A measure moves the range, whose rows Angular would render on its next tick, a frame after this one is painted, so each pass renders the range at
  // once and measures its rows within this frame, the new ones and any the render resized, until no measure moves it. When the first measure
  // of a row with its item finds the scroll moved since the source was set, by it or by the browser, the list tells its place, since a reader may load
  // more when it opens near an edge; that and a clamp in any pass make one report, after the last pass.
  private measure(entries: readonly IMeasuredBox[]): void {
    this.hearMove();
    const top = this.scrollTop();
    this.isClampToTell = false;
    this.isRowMeasured = false;
    this.renderMeasured(entries);
    const isOpening = this.isRowMeasured && !this.isOpenTold;
    this.isOpenTold ||= isOpening;
    const isOpenToTell = isOpening && (this.isOpenMoved || Math.abs(this.scrollTop() - top) >= 1);
    if (isOpenToTell && !this.isPlaced)
      this.anchor = this.anchorAt(this.scrollTop());
    if (isOpenToTell || this.isClampToTell)
      this.tell();
  }

  private renderMeasured(entries: readonly IMeasuredBox[]): void {
    let measured: readonly IMeasuredBox[] = entries;
    for (let pass = 0; pass < VirtualListResources.virtualListMeasurePasses; pass++) {
      if (pass === VirtualListResources.virtualListOpeningPasses)
        this.opening.fill();
      if (!this.applyMeasures(measured) || this.isRangeRendered()) {
        if (pass > 0 || this.isRangeRendered())
          this.writePending();
        return;
      }
      this.requestRows();
      this.changeDetector.detectChanges();
      this.padRows();
      this.settleDrawn();
      measured = this.slotBoxes();
      this.unobserveRendered(VirtualListComponent.heightOf(this.viewport().nativeElement) !== this.viewHeight());
    }
    if (this.applyMeasures(measured))
      console.warn(VirtualListResources.formatVirtualListMeasurePassesWarning(VirtualListResources.virtualListMeasurePasses));
  }

  private slotBoxes(): readonly IMeasuredBox[] {
    return this.slots().map(t => ({ target: t.nativeElement, contentRect: t.nativeElement.getBoundingClientRect() }));
  }

  // What a part's measure shows can change what the part has to measure, as a tool call's header does that takes less room once it folded its parts, so
  // the parts are drawn and measured until none has to be drawn again.
  private settleDrawn(): void {
    for (let pass = 0; pass < VirtualListResources.virtualListDrawnPasses && this.drawnMeasures.measure(); pass++)
      this.changeDetector.detectChanges();
  }

  // A place a measure wrote before the render drew the rows above it, which the browser cut short, is reached once those rows are laid out, before
  // the frame is painted, rather than at the settle a frame later. Only a page that shows the range's rows takes it, drawn before the measure or by
  // its own render: a place asked for with rows yet to draw, by a measure that moved nothing, waits for its render, since the rows drawn for the old
  // range would leave it blank.
  private writePending(): void {
    const viewport = this.viewport().nativeElement;
    if (Object.isNull(this.pendingTop) || Math.abs(viewport.scrollTop - this.pendingTop) < 1)
      return;
    const wanted = this.pendingTop;
    this.writeScroll(viewport, wanted);
    this.keepRest(viewport, wanted, this.range().top);
  }

  // The browser tells of the list's own scroll only a frame later, after the rows drawn with it are styled, so a scroll that moves the view marks it
  // here, or each of those rows would be styled a second time. That event then marks nothing, since the pointer can have moved since.
  private writeScroll(viewport: HTMLElement, top: number): void {
    const before = viewport.scrollTop;
    viewport.scrollTop = top;
    this.domTop = viewport.scrollTop;
    if (this.domTop === before)
      return;
    this.markedTop = this.domTop;
    this.isScrolling.set(true);
  }

  // The browser scrolls to whole pixels of the screen and drops the rest of the place it is given, and each write would move the rows by such a rest.
  // The shift takes it, so the rows stay at their exact place. At an end of the list nothing more can be scrolled to, and the place stays the end's.
  private keepRest(viewport: HTMLElement, wanted: number, rowsTop: number): void {
    if (this.isAtEnds(viewport))
      return;
    this.pendingTop = this.domTop;
    this.shift.set(wanted + this.shift() - this.domTop);
    this.padRows(rowsTop);
  }

  private isAtEnds(viewport: HTMLElement): boolean {
    return this.domTop < 1 || viewport.scrollHeight - viewport.clientHeight - this.domTop < 1;
  }

  // The rows end by the shift higher in the page, so the browser's end can come a pixel before the one the list computes. Whoever scrolled to it is at
  // the list's, which the browser reaches once the shift is given back.
  private endReached(viewport: HTMLElement, top: number): number {
    const end = this.endTop();
    return Math.abs(end - this.domTop - this.shift()) < 1 && viewport.scrollHeight - viewport.clientHeight - this.domTop < 1 ? end : top;
  }

  // The browser tells of a scroll only at its next frame. A person's, made after the list worked out the place it is about to write, would be lost
  // under that write, so the list takes it first, as if told, and so it does a move that shows what focus landed on. Any other move with no one's input
  // can be the browser's clamp, which the write answers.
  private hearMove(): void {
    if (!Object.isNull(this.pendingTop) && this.isMovedOn() && (this.hasPersonInput || this.isFocusedShown()))
      this.onScroll();
  }

  // Whether the view is at the list's end over rows not all measured yet. Until they are, the list keeps that end rather than a row in view, since taller
  // rows under a held one would leave the view short of it. Once they are, a last row that grows, as when it is opened, moves nothing in view.
  private isAtUnmeasuredEnd(): boolean {
    const { ledger } = this.state();
    const top = this.scrollTop();
    return !this.isPlaced && top >= 1 && this.endTop() - top < 1 && !ledger.isMeasured(ledger.indexAt(top), ledger.count);
  }

  // Whether the measures moved the rows. A row whose text is drawn from its end grows above what is read of it, so the view keeps its place from that
  // row's end, but a place the list was given, as a saved one, counts from the row's top.
  private applyMeasures(entries: readonly IMeasuredBox[]): boolean {
    const { ledger, cache } = this.state();
    const viewport = this.viewport().nativeElement;
    if (viewport.getClientRects().length === 0)
      return false;
    this.keepClamp(viewport);
    const { start } = this.range();
    let isChanged = false;
    if (this.isMovedOutside(viewport.scrollTop - this.domTop)) {
      this.domTop = viewport.scrollTop;
      const place = this.domTop + this.shift();
      const at = this.endReached(viewport, place);
      // The scroll's event finds the move taken, so the end is written here, also when no measure changes a row.
      isChanged = at !== place;
      this.takeMove();
      this.follow(at, true);
      this.anchor = this.anchorAt(at);
      this.scrollTop.set(at);
      this.tell();
    }
    const isEndHeld = this.isAtUnmeasuredEnd();
    const clicked = this.clicked;
    let hasLanded = false;
    let kept: VirtualListAnchor | null = null;
    const seenEnd = this.targetTop() + this.viewHeight();
    const endPart = (this.isGrowing || !this.isPlaced && !isEndHeld) && this.endTop() > 0 && this.endTop() - this.scrollTop() < 1 ? HeightLedger.partOf(ledger.total) : null;
    const firstSeen = ledger.indexAt(this.scrollTop());
    let isViewChanged = false;
    let filled = 0;
    for (const { target, contentRect } of entries) {
      if (target === viewport) {
        this.viewHeight.set(contentRect.height);
        isChanged = true;
        continue;
      }
      if (target === this.list().nativeElement)
        continue;
      const index = Number(target.getAttribute(Resources.virtualListRowAttribute));
      // A row drawn before its item came holds the estimate's height until the item is rendered into it, which isn't a measure of the row.
      const isItem = !Object.isUndefined(cache.itemAt(index)) && !(DomType.is(target, HTMLElement) && target.style.height !== String.empty);
      this.isRowMeasured ||= isItem;
      hasLanded ||= isItem && !cache.isPlaced(index);
      if (isItem)
        this.endRemeasure(index);
      const height = ledger.heightOf(index);
      const isSeen = index >= this.anchor.index && ledger.isMeasured(index, index + 1) && ledger.offsetOf(index) < seenEnd;
      if (isItem && ledger.measure(index, VirtualListComponent.heightOf(target))) {
        isChanged = true;
        isViewChanged ||= index >= firstSeen;
        const isFilling = VirtualListComponent.isFilling(target);
        if (isSeen && isFilling)
          filled += ledger.heightOf(index) - height;
        // What was pressed moves down in a row that fills in above it, by less than the row grew when the press grew it too.
        if (clicked?.index === index)
          kept = isFilling && !Object.isNull(this.pressed)
            ? new VirtualListAnchor(index, clicked.distance + this.topInRow(index, this.pressed, this.pressedTop) - this.pressedTop)
            : clicked;
      }
    }
    // A row known to be hidden has no element to measure. One whose item isn't here is drawn, and never counted as hidden.
    for (const { index } of this.undrawn()) {
      this.isRowMeasured = true;
      hasLanded ||= !cache.isPlaced(index);
      this.endRemeasure(index);
      if (ledger.measure(index, 0)) {
        isChanged = true;
        isViewChanged ||= index >= firstSeen;
      }
    }
    if (hasLanded)
      cache.placeAll();
    if (!isChanged)
      return false;
    // The list's end is a whole pixel, so rows with parts of one drawn above the view would move those in it by the part the total gains or loses.
    // Once a row in view changed as well, the list goes to its new end.
    if (!Object.isNull(endPart) && (this.isGrowing || !isViewChanged))
      ledger.level(start - 1, endPart);
    if (this.latestDistance < 0)
      this.latestDistance = 0;
    if (filled !== 0 && !this.isPlaced)
      this.anchor = new VirtualListAnchor(this.anchor.index, this.anchor.distance + filled, this.anchor.key);
    const part = this.keepPart();
    this.keepAlign();
    if (isEndHeld) {
      this.countHidden(ledger.count);
      this.anchor = this.anchorAt(this.endTop());
    }
    let top = this.targetTop();
    if (!Object.isNull(kept)) {
      top = Math.max(0, ledger.topOf(kept));
      if (!Object.isNull(part))
        this.holdPartAt(top, part);
      else if (this.isPlaced) {
        this.align = null;
        this.anchor = new VirtualListAnchor(this.anchor.index, top - ledger.offsetOf(this.anchor.index));
      } else
        this.anchor = this.anchorAt(top);
      this.clicked = null;
      if (this.distanceOf(this.reachable(top)) < 1)
        this.follow(top);
      else if (this.isFollowing()) {
        this.isFollowing.set(false);
        this.isClickStopped = true;
      }
    } else if (!this.isFollowing())
      this.follow(top);
    let isClamped = false;
    if (Object.isNull(this.heldHeight()) && !this.isGestureMoving) {
      this.shift.set(0);
      this.padRowsWithoutBinding(ledger.offsetOf(start));
      this.writeScroll(viewport, top);
      isClamped = Math.abs(this.domTop - top) >= 1;
      // The rows of a range a reveal just moved aren't drawn yet, so the browser can clamp this write short of a row the list was asked to show: that
      // place waits for the render, which writes it again once the rows are laid out, before the frame is painted. Only a place past the end the
      // measured rows leave can't be reached, so the list goes to that end and draws the rows there, keeping the row to come back to.
      if (isClamped && this.isPlaced)
        top = Math.min(top, this.endTop());
      else if (isClamped) {
        top = this.domTop;
        this.anchor = this.anchorAt(top);
        this.keepDistance(top);
      }
      this.pendingTop = top;
      this.keepRest(viewport, top, ledger.offsetOf(start));
    } else {
      // A place still waiting to be written is where the browser's scroll will be.
      this.shift.set(top - (Object.isNull(this.pendingTop) ? this.domTop : this.pendingTop));
      if (Object.isNull(this.heldHeight()))
        this.padRowsWithoutBinding(ledger.offsetOf(start) - this.shift());
    }
    this.scrollTop.set(top);
    this.relayout();
    this.rebaseClick(top);
    this.isClampToTell ||= isClamped;
    this.releaseRowsHeight();
    return true;
  }

  // A row a gesture brings into the range takes its estimate out of the padding above it and renders at its own height in the layout, before its
  // measure re-pads the rows above it. A shorter row shrinks the rows, and near the end of the view the browser clamps the scroll under the
  // gesture, which stops a smooth scroll. The rows keep their height, padding included, from the gesture's scroll until the measure has re-padded
  // them, or the gesture ends.
  private holdRowsHeight(): void {
    const list = this.list().nativeElement;
    if (list.style.minHeight !== String.empty)
      return;
    list.style.boxSizing = "border-box";
    list.style.minHeight = `${list.offsetHeight}px`;
  }

  private releaseRowsHeight(): void {
    const list = this.list().nativeElement;
    list.style.minHeight = String.empty;
    list.style.boxSizing = String.empty;
  }

  private settle(): void {
    for (const end of this.lightRows.takeEnds())
      this.rowEnds.keep(end);
    this.rowEnds.settle();
    const viewport = this.viewport().nativeElement;
    this.isJumped &&= this.isJumpHeld();
    // The rows drawn are padded before anything lays them out: under the padding of the rows before them the browser can cut the scroll short, which
    // would look like the person's move once they are padded. A move heard changes the shift, while the rows drawn stay those of the range before it.
    const rowsTop = this.range().top;
    this.padRows(rowsTop);
    this.hearMove();
    this.padRows(rowsTop);
    if (this.drawnMeasures.isReadDue())
      this.takeMeasuredClamp(viewport);
    // The rows an opening adds are measured within its step, before the page renders again, so what their parts' measures show is drawn first.
    if (this.drawnMeasures.measure() && this.isGrowing) {
      this.changeDetector.detectChanges();
      this.settleDrawn();
    }
    if (this.viewHeight() === 0 && viewport.clientHeight > 0) {
      this.viewHeight.set(VirtualListComponent.heightOf(viewport));
      this.correct();
    }
    // The rows' box can keep its size as a row hides, as in a held drag, so it is watched anew to have the hidden row counted within this frame.
    if (this.isHidingDue()) {
      this.observer.unobserve(this.list().nativeElement);
      this.observed.delete(this.list().nativeElement);
    }
    const isAdded = this.observe([viewport, this.list().nativeElement, ...this.slots().map(t => t.nativeElement)]);
    this.reserve();
    const isPending = !Object.isNull(this.pendingTop);
    this.isRenderDue = false;
    if (isPending || isAdded)
      this.settled.set(false);
    if (!this.settled())
      this.armSettler();
    if (!Object.isNull(this.pendingTop)) {
      const wanted = this.pendingTop;
      this.writeScroll(viewport, wanted);
      this.keepRest(viewport, wanted, rowsTop);
      this.pendingTop = null;
      const isClamped = wanted - this.domTop >= 1;
      this.clampedTop = this.isFollowing() && isClamped ? wanted : null;
      this.isClampHeld = !this.isFollowing() && isClamped;
    }
    if (!isPending || this.isCheckerReleased || this.isClampHeld || !Object.isNull(this.clampedTop)) {
      this.isCheckerReleased = false;
      this.checker.unobserve(viewport);
      this.checker.observe(viewport);
    }
    const stop = this.stop();
    if (Object.isNull(stop)) {
      if (this.isFeed() && this.isFocused() && this.isFocusOnPage()) {
        this.isFocused.set(false);
        viewport.focus({ preventScroll: true });
      }
      return;
    }
    // A row waiting for its item gives up the focus it waits for once the person, or the app, has put the focus anywhere else outside the list.
    const active = this.focusedElement();
    if (this.isFocusPending && !this.isFocusOnPage() && active !== this.focusFrom && !viewport.contains(active))
      this.isFocusPending = false;
    // A feed's row found hidden once its item came hands the focus waiting for it to the next row the feed draws.
    const item = this.state().cache.itemAt(stop);
    if (this.isFocusPending && !Object.isUndefined(item) && this.hides()(item)) {
      const shown = this.shownNear(stop, this.state().source.length());
      // A hidden last row has no row after it to take the focus, which stays where it is.
      if (shown === stop)
        this.isFocusPending = false;
      else {
        this.show(shown, VirtualListAlign.Nearest);
        this.focusIndex.set(shown);
      }
      return;
    }
    const row = viewport.querySelector<HTMLElement>(VirtualListResources.formatVirtualListRowSelector(stop));
    // A feed's row takes the focus once its item is bound, a render after the row is drawn.
    if (Object.isNull(row) || !row.hasAttribute(VirtualListResources.virtualListTabIndexAttribute) || !(this.isFocusPending || this.isFocused() && !row.contains(this.focusedElement())))
      return;
    this.isFocusPending = false;
    row.focus({ preventScroll: true });
  }

  // In the document the list stands in, which is the layer's for a list in a dialog there.
  private focusedElement(): Element | null {
    return this.element.nativeElement.ownerDocument.activeElement;
  }

  private isFocusOnPage(): boolean {
    const active = this.focusedElement();
    return Object.isNull(active) || active === active.ownerDocument.body;
  }

  // A held drag places the rows inside the held height: whole pixels of padding, and the part of a pixel left as each rendered row's own offset.
  private padRows(rowsTop: number = this.range().top): void {
    const top = rowsTop - this.shift();
    this.padRowsWithoutBinding(Object.isNull(this.laidHeight()) ? top : VirtualListComponent.wholePixelsOf(top));
  }

  // While a gesture scrolls, the shift takes on every measure, as setting the scroll position would stop a smooth scroll. Rows near the start that grow
  // can need more room above them than their padding gives: the rows then begin above the scroll's top, out of sight, until the gesture ends and the
  // list sets the scroll position, which moves nothing shown. The browser keeps a length to a float's precision, an eighth of a pixel past 2^20px, which
  // would end the rows of a long list up to a sixteenth of a pixel off their height, so its end, which the browser rounds, would no longer be the one
  // the list computes: the padding takes the whole pixels and the rows' top margin the part of a pixel, or the overhang. The rows drawn outside the range
  // are placed from the rows' top, so they take that margin back to stay in the scroll's place.
  private padRowsWithoutBinding(top: number): void {
    const list = this.list().nativeElement;
    const whole = VirtualListComponent.wholePixelsOf(top);
    list.style.paddingTop = `${whole}px`;
    list.style.marginTop = top === whole ? String.empty : `${top - whole}px`;
    this.overhang.set(whole - top);
  }

  private static wholePixelsOf(top: number): number {
    return Math.max(0, Math.floor(top));
  }

  // A view taken out of the document and put back, as an app moves a page, comes back scrolled to 0, and within one task no size change or scroll
  // event tells the list. The element it keeps in its view does, as the view goes back in, and the list scrolls back to where it was before the
  // browser paints. While a place waits to be written, that write brings the view back, and the way to 0 is no move of the person's.
  private keepPlaceOnReturn(): void {
    const viewport = this.viewport().nativeElement;
    if (this.domTop < 1 || Math.abs(viewport.scrollTop - this.domTop) < 1 || !Object.isNull(this.heldHeight()))
      return;
    if (Object.isNull(this.pendingTop))
      this.writeScroll(viewport, this.domTop);
    else
      this.domTop = viewport.scrollTop;
  }

  // A view out of the document has no height to scroll and reads as clamped at 0, which isn't a clamp: the list keeps its place to restore when it's back.
  // While a place the list set waits to be written, that write answers the clamp, whose scroll event then moves nothing: a row the list was asked to show
  // stays the one it holds. Rows that get shorter under a thumb pressed and not yet moved are clamped before they are laid out inside the held height:
  // that isn't the thumb's move either, and their measure then puts the rows back in place.
  private keepClamp(viewport: HTMLElement): void {
    const top = viewport.scrollTop;
    if (!viewport.isConnected || this.domTop - top < 1 || Math.abs(viewport.scrollHeight - viewport.clientHeight - top) >= 1)
      return;
    this.domTop = top;
    if (!Object.isNull(this.pendingTop) || !Object.isNull(this.heldHeight()))
      return;
    const isFollowing = this.isFeed() && this.isFollowing();
    this.isClampFollowed ||= isFollowing && !this.isLatestAtStart();
    this.isClampHeld ||= !isFollowing;
  }

  // A row drawn anew can stand shorter until its parts' measures are written, and reading them lets the browser cut the scroll to that shorter end.
  // The rows then have the heights the list knows, so no size change tells of it: a list that follows its end sets its place again before the paint.
  private takeMeasuredClamp(viewport: HTMLElement): void {
    const held = this.domTop;
    this.keepClamp(viewport);
    if (this.isClampFollowed && this.domTop < held)
      this.clampedTop = held;
  }

  // Content that shrinks and grows back to its old height within a frame, after the browser clamped the scroll to it, leaves no size change for the
  // list to measure; a list that took that clamp while following its end goes back to its end once the frame is laid out.
  // The list's own write is clamped the same way when a row's content gets its last height only after the write, as a part that takes its gap a
  // layout later does: the list sets that place again once the frame is laid out, before it's painted. A clamp to rows that stay short clamps again.
  // A view found elsewhere has been scrolled since, such as by a script in an animation frame, whose scroll event comes only a frame later.
  private checkClamp(viewport: HTMLElement): void {
    this.keepClamp(viewport);
    const clamped = this.clampedTop;
    this.clampedTop = null;
    if (!Object.isNull(clamped) && Object.isNull(this.pendingTop) && Math.abs(viewport.scrollTop - this.domTop) < 1) {
      this.writeScroll(viewport, clamped);
      this.restAtEnd(this.domTop + this.shift());
    }
    if (this.isClampHeld) {
      this.isClampHeld = false;
      if (Object.isNull(this.pendingTop) && Object.isNull(this.heldHeight()) && Math.abs(viewport.scrollTop - this.domTop) < 1) {
        this.writeScroll(viewport, this.scrollTop() - this.shift());
        this.restAtEnd(this.domTop + this.shift());
      }
    }
    if (!this.isClampFollowed)
      return;
    this.isClampFollowed = false;
    if (this.isFollowing() && !this.hasPersonInput && Object.isNull(this.pendingTop) && Object.isNull(this.heldHeight())
      && viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop >= 1)
      this.correct();
  }

  // A feed that follows its newest row first holds the view's distance from it, which the end its rows leave can be short of.
  private keepDistance(top: number): void {
    if (this.isFollowing() && this.isLatestAtStart())
      this.latestDistance = this.distanceOf(top);
  }

  // A place past the end its rows leave, as once rows below the view are taken out, can't be reached, so the reader is at that end from here on, as if
  // they had scrolled there: rows added later bring nothing back to the old place, and a feed whose newest row is last follows it. A row the list was
  // asked to show keeps its place to come back to. A hidden view, which has no end to reach, changes nothing.
  private restAtEnd(top: number): void {
    if (this.scrollTop() - top < 1 || this.endTop() - top >= 1)
      return;
    if (!this.isPlaced) {
      this.follow(top);
      this.anchor = this.anchorAt(top);
    }
    this.scrollTop.set(top);
    this.tellScrolled();
  }

  private reserve(): void {
    const { ledger } = this.state();
    for (const { nativeElement: slot } of this.slots()) {
      const images = [...slot.getElementsByTagName(VirtualListResources.virtualListImageTag)].filter(t => !this.imageLoads.isLoaded(t));
      if (images.length === 0 || this.reserved.has(slot))
        continue;
      this.reserved.add(slot);
      this.decoding++;
      slot.style.minHeight = `${ledger.heightOf(Number(slot.getAttribute(Resources.virtualListRowAttribute)))}px`;
      void Promise.allSettled(images.map(t => this.imageLoads.decodeAsync(t))).then(() => {
        slot.style.minHeight = String.empty;
        this.reserved.delete(slot);
        this.decoding--;
        this.settled.set(false);
        this.armSettler();
      });
    }
  }

  // Whether the page already shows the rows the range asks for, in their order and none outside it, with the range's space below them, so a render
  // would move no row. A hidden row the range just reached still counts with the estimate, so the range moves once more when it is counted at 0. A
  // render checks the rows' contents too, whose pending work, such as a message revealing its text, would then resize them within the observer's
  // callback, so the list renders there only when the range changed.
  private isRangeRendered(): boolean {
    const shown = this.slots().map(t => Number(t.nativeElement.getAttribute(Resources.virtualListRowAttribute)));
    const wanted = this.rows();
    return Object.isNull(this.heldHeight()) && !this.isHidingDue() && shown.length === wanted.length && wanted.every((t, index) => t.index === shown[index] && Object.isNull(t.top))
      && this.list().nativeElement.style.paddingBottom === `${this.bottomPadding()}px` && this.list().nativeElement.style.getPropertyValue(VirtualListResources.virtualListRowsEndProperty) === `${this.endPart()}px`;
  }

  // The browser delivers sizes in a frame's later passes only to boxes deeper than the shallowest it just delivered, and reports a ResizeObserver
  // loop error for each it leaves undelivered. A render within the observer's callback resizes the rows' box, rows of the same depth as those it
  // delivered and, where the host lets the view grow with its rows, the view, and removes rows, which are out of the page, so none of them is
  // observed until the next render observes them again; their first sizes then come in the next frame, as their changes after the render did before.
  // The measuring observer keeps the view, whose every size it takes as a change, which would measure again in each frame, unless the render resized
  // it: its new size then comes in the next frame and measures once more.
  private unobserveRendered(isViewResized: boolean): void {
    const viewport = this.viewport().nativeElement;
    for (const element of this.observed)
      if (element !== viewport || isViewResized) {
        this.observer.unobserve(element);
        this.observed.delete(element);
      }
    this.checker.unobserve(viewport);
    this.isCheckerReleased = true;
  }

  // Whether a hidden row the page has no element for still counts with a height.
  private isHidingDue(): boolean {
    const { ledger } = this.state();
    return this.undrawn().some(t => ledger.heightOf(t.index) !== 0);
  }

  // Whether it took on an element it didn't observe.
  private observe(elements: readonly Element[]): boolean {
    const wanted = new Set(elements);
    let isAdded = false;
    for (const element of this.observed)
      if (!wanted.has(element)) {
        this.observer.unobserve(element);
        this.observed.delete(element);
      }
    for (const element of wanted)
      if (!this.observed.has(element)) {
        this.observer.observe(element);
        this.observed.add(element);
        isAdded = true;
      }
    return isAdded;
  }
}
