/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type Signal, type TemplateRef, type WritableSignal, computed, signal, untracked } from "@angular/core";

import { ShellRunState } from "../enums/shell-run-state.js";
import type { IShellRunOutputContext } from "../interfaces/i-shell-run-output-context.js";

export class ShellRunBlocks {
  private readonly blocks: WritableSignal<ReadonlySet<Element>> = signal(new Set());
  private readonly indexes: Signal<ReadonlyMap<Element, number>> = computed(() => new Map([...this.blocks()]
    .sort((left, right) => (left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 ? -1 : 1)
    .map((block, index) => [block, index + this.undrawnAbove(block)])));
  private readonly undrawn: WritableSignal<ReadonlyMap<Element, number>> = signal(new Map());
  private readonly states: WritableSignal<Signal<ReadonlyMap<number, ShellRunState>>> = signal(signal(new Map()));
  private readonly outputs: WritableSignal<Signal<ReadonlySet<number>>> = signal(signal(new Set()));
  private readonly template: WritableSignal<Signal<TemplateRef<IShellRunOutputContext> | null>> = signal(signal(null));

  public take(states: Signal<ReadonlyMap<number, ShellRunState>>, outputs: Signal<ReadonlySet<number>>, template: Signal<TemplateRef<IShellRunOutputContext> | null>): void {
    this.states.set(states);
    this.outputs.set(outputs);
    this.template.set(template);
  }

  public indexOf(block: Element): Signal<number> {
    return computed(() => this.indexes().get(block) ?? -1);
  }

  public stateOf(index: number): ShellRunState {
    return this.states()().get(index) ?? ShellRunState.Idle;
  }

  public outputOf(index: number): TemplateRef<IShellRunOutputContext> | null {
    return this.outputs()().has(index) ? this.template()() : null;
  }

  public add(block: Element): void {
    this.blocks.update(t => new Set(t).add(block));
  }

  // A view that draws its text from the end says how many of its code blocks aren't drawn yet, all of them above those that are.
  public setUndrawn(view: Element, count: number): void {
    const undrawn = new Map(untracked(this.undrawn));
    if (count === 0 ? !undrawn.delete(view) : undrawn.get(view) === count)
      return;
    if (count > 0)
      undrawn.set(view, count);
    this.undrawn.set(undrawn);
  }

  public delete(block: Element): void {
    this.blocks.update(t => new Set([...t].filter(u => u !== block)));
  }

  private undrawnAbove(block: Element): number {
    let above = 0;
    for (const [view, count] of this.undrawn())
      if ((view.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
        above += count;
    return above;
  }
}
