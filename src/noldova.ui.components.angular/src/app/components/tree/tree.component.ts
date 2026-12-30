/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { CdkTree, CdkTreeNode, CdkTreeNodeDef } from "@angular/cdk/tree";
import { DOCUMENT } from "@angular/common";
import { Component, DestroyRef, ElementRef, Injector, type Signal, type WritableSignal, afterNextRender, afterRenderEffect, computed, inject, input, output, signal, untracked, viewChild, viewChildren } from "@angular/core";

import "@noldova/context.core";

import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";
import { AnnouncementPoliteness } from "../../enums/announcement-politeness.js";
import { TreeDropPlace } from "../../enums/tree-drop-place.js";
import { TreeStep } from "../../enums/tree-step.js";
import type { IAnnouncementOptions } from "../../interfaces/i-announcement-options.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import { DomType } from "../../models/dom-type.js";
import { TreeDragHooks } from "../../models/tree-drag-hooks.js";
import type { TreeMove } from "../../models/tree-move.js";
import { TreeNode } from "../../models/tree.node.js";
import { TreePlace } from "../../models/tree-place.js";
import { TreePlan } from "../../models/tree-plan.js";
import { Announcer } from "../../services/announcer.js";
import { ElementDirectionality } from "../../services/element-directionality.js";
import { TreeDragSession } from "../../services/tree-drag-session.js";
import { TreeRowDirective } from "./tree-row.directive.js";
import { TreeResources } from "./tree.resources.js";

@Component({
  selector: "nol-tree",
  imports: [CdkTree, CdkTreeNode, CdkTreeNodeDef, TreeRowDirective],
  templateUrl: "./tree.component.html",
  styleUrl: "./tree.component.css",
  providers: [ElementDirectionality.provide()],
  host: {
    "[class.nol-tree-movable]": "movable()", "[style.--nol-tree-row-height]": "rowHeight()", "[style.--nol-tree-row-gap]": "rowGap()",
    "(focusin)": "follow()", "(focusout)": "leave($event)"
  }
})
export class TreeComponent {
  private static count: number = 0;

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly announcer: Announcer = inject(Announcer);
  private readonly moveAnnouncement: IAnnouncementOptions = { group: `${TreeResources.treeMoveGroupPrefix}${TreeComponent.count++}` };
  private readonly injector: Injector = inject(Injector);
  private readonly tree: Signal<CdkTree<TreeNode, string>> = viewChild.required<CdkTree<TreeNode, string>>(CdkTree);
  private readonly seats: Signal<readonly TreeRowDirective[]> = viewChildren(TreeRowDirective);
  private readonly rows: Signal<readonly CdkTreeNode<TreeNode, string>[]> = computed(() => this.seats().map(t => t.node));
  private readonly opened: Set<string> = new Set();
  private readonly stopId: WritableSignal<string | null> = signal(null);
  private tops: ReadonlyMap<string, number> | null = null;
  private refocus: string | null = null;
  private isKeyedRightToLeft: boolean = false;
  private turning: KeyboardEvent | null = null;
  private hasFocus: boolean = false;
  private order: readonly string[] = [];

  public readonly nodes = input.required<readonly TreeNode[]>();
  public readonly label = input.required<string>();
  public readonly current = input<string | null>(null);
  public readonly movable = input<boolean>(false);
  public readonly rowHeight = input<string | null>(null);
  public readonly rowGap = input<string | null>(null);
  public readonly activated = output<TreeNode>();
  public readonly moved = output<TreeMove>();

  protected readonly session: TreeDragSession = new TreeDragSession(inject(DOCUMENT), this.host, this.nodes, new TreeDragHooks(
    row => this.nodeOf(row),
    node => this.elementOf(node),
    row => Number.parseFloat(getComputedStyle(row).marginBlockEnd),
    node => this.tree().isExpanded(node),
    node => this.openBranch(node),
    move => this.commit(move)
  ), inject(ClockTokens.timeSource));
  protected readonly resources: typeof Resources = Resources;
  protected readonly partResources: typeof TreeResources = TreeResources;
  protected readonly places: typeof TreeDropPlace = TreeDropPlace;
  protected readonly data: Signal<TreeNode[]> = computed(() => [...this.nodes()]);
  protected readonly hasBranches: Signal<boolean> = computed(() => this.nodes().some(t => t.isBranch));
  protected readonly childrenOf = (node: TreeNode): TreeNode[] => [...node.children];
  protected readonly keyOf = (node: TreeNode): string => node.id;
  protected readonly trackBy = (_: number, node: TreeNode): string => node.id;

  public constructor() {
    inject(DestroyRef).onDestroy(() => this.session.stop());
    // CdkTree's key manager takes the direction the tree has when it is first shown, and keeps it.
    afterNextRender(() => {
      this.isKeyedRightToLeft = this.host.matches(DomResources.rightToLeftSelector);
    });
    afterRenderEffect(() => {
      for (const branch of this.nodes().flatMap(t => t.startOpenBranches).filter(t => !this.opened.has(t.id))) {
        this.opened.add(branch.id);
        this.tree().expand(branch);
      }
    });
    afterRenderEffect(() => {
      const rows = this.rows();
      const stopId = this.stopId();
      const held = this.rowOf(stopId);
      const isGone = !Object.isNull(stopId) && Object.isUndefined(held) && this.hasFocus;
      const stop = (isGone ? this.neighbourOf(this.order.findIndex(t => t === stopId)) : held) ?? this.rowOf(this.current()) ?? rows[0];
      for (const row of rows)
        if (row === stop)
          row.makeFocusable();
        else
          row.unfocus();
      this.order = rows.map(t => t.data.id);
      if (isGone)
        untracked(() => this.pass(stop));
    });
  }

  public focus(): void {
    (this.rowOf(this.current()) ?? this.rows()[0])?.focus();
  }

  protected follow(): void {
    this.hasFocus = true;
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

  protected take(row: CdkTreeNode<TreeNode, string>): void {
    this.stopId.set(row.data.id);
  }

  protected press(event: PointerEvent, node: TreeNode, element: HTMLElement): void {
    if (this.movable())
      this.session.begin(event, node, element);
  }

  protected nudge(event: KeyboardEvent, node: TreeNode): void {
    if (this.turn(event))
      return;
    const step = this.movable() && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey ? this.stepOf(event.key) : undefined;
    if (Object.isUndefined(step))
      return;
    event.preventDefault();
    event.stopPropagation();
    const move = TreePlan.step(this.nodes(), node.id, step);
    if (Object.isNull(move))
      return;
    this.commit(move);
  }

  protected choose(node: TreeNode): void {
    if (node.isBranch)
      this.tree().toggle(node);
    this.activated.emit(node);
  }

  private commit(move: TreeMove): void {
    const spot = TreePlan.spot(move, this.nodes());
    this.announcer.announce(TreeResources.formatTreeMoved(spot.label, spot.parentLabel, spot.position, spot.count), AnnouncementPoliteness.Polite, this.moveAnnouncement);
    const parent = Object.isNull(move.parentId) ? undefined : TreePlace.find(this.nodes(), move.parentId)?.node;
    if (!Object.isUndefined(parent))
      this.tree().expand(parent);
    const before = this.nodes();
    this.tops = this.topsOfRows();
    this.refocus = move.id;
    this.moved.emit(move);
    afterNextRender(() => this.settle(before), { injector: this.injector });
  }

  private openBranch(node: TreeNode): void {
    this.tree().expand(node);
    afterNextRender(() => this.session.reevaluate(), { injector: this.injector });
  }

  // A plain Left or Right in a direction the tree took after it was first shown goes to CdkTree as the other key, so it moves as Alt with it does.
  private turn(event: KeyboardEvent): boolean {
    const other = TreeResources.otherArrowKeys.get(event.key);
    const isPlain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    if (event === this.turning || !isPlain || Object.isUndefined(other) || !DomType.is(event.target, Element) || this.host.matches(DomResources.rightToLeftSelector) === this.isKeyedRightToLeft)
      return false;
    event.preventDefault();
    event.stopPropagation();
    this.turning = new KeyboardEvent(event.type, { key: other, bubbles: true, cancelable: true });
    event.target.dispatchEvent(this.turning);
    this.turning = null;
    return true;
  }

  private stepOf(key: string): TreeStep | undefined {
    const isRightToLeft = this.host.matches(DomResources.rightToLeftSelector);
    switch (key) {
      case Resources.arrowUpKey:
        return TreeStep.Up;
      case Resources.arrowDownKey:
        return TreeStep.Down;
      case TreeResources.arrowRightKey:
        return isRightToLeft ? TreeStep.Out : TreeStep.In;
      case TreeResources.arrowLeftKey:
        return isRightToLeft ? TreeStep.In : TreeStep.Out;
      default:
        return undefined;
    }
  }

  private nodeOf(element: Element): TreeNode | undefined {
    return this.seats().find(t => t.element === element)?.node.data;
  }

  private topsOfRows(): ReadonlyMap<string, number> {
    return new Map(this.seats().map(t => [t.node.data.id, t.element.getBoundingClientRect().top]));
  }

  private settle(before: readonly TreeNode[]): void {
    const tops = this.tops;
    const refocus = this.refocus;
    this.tops = null;
    this.refocus = null;
    if (this.nodes() === before)
      return;
    const shifts: ReadonlyMap<HTMLElement, number> = new Map(this.seats().map(t => [t.element, this.shiftOf(t, tops)]));
    if (!matchMedia(Resources.reducedMotionQuery).matches)
      for (const [element, shift] of shifts)
        if (shift !== 0)
          element.animate({ translate: [`0 ${shift}px`, "0 0"] }, { duration: TreeResources.treeShiftDuration, easing: TreeResources.treeShiftEasing });
    this.rowOf(refocus)?.focus();
  }

  private shiftOf(seat: TreeRowDirective, tops: ReadonlyMap<string, number> | null): number {
    const top = seat.element.getBoundingClientRect().top;
    return (tops?.get(seat.node.data.id) ?? top) - top;
  }

  private elementOf(node: TreeNode): HTMLElement | undefined {
    return this.seats().find(t => t.node.data.id === node.id)?.element;
  }

  private rowOf(id: string | null): CdkTreeNode<TreeNode, string> | undefined {
    return this.rows().find(t => t.data.id === id);
  }

  private neighbourOf(index: number): CdkTreeNode<TreeNode, string> | undefined {
    const first = (ids: readonly string[]): CdkTreeNode<TreeNode, string> | undefined => ids.map(t => this.rowOf(t)).find(t => !Object.isUndefined(t));
    return first(this.order.slice(index + 1)) ?? first(this.order.slice(0, index).reverse());
  }

  private pass(stop: CdkTreeNode<TreeNode, string> | undefined): void {
    if (!Object.isUndefined(stop) && this.isFocusOnPage())
      stop.focus();
    else
      this.hasFocus = false;
  }

  private isFocusOnPage(): boolean {
    const active = this.host.ownerDocument.activeElement;
    return Object.isNull(active) || active === this.host.ownerDocument.body;
  }
}
