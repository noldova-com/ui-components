/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type Signal, type WritableSignal, signal } from "@angular/core";
import "@noldova/context.core";

import { VirtualListResources } from "../components/virtual-list/virtual-list.resources.js";
import type { ITimeSource } from "../interfaces/i-time-source.js";
import { VirtualLightRow } from "./virtual-light-row.js";
import { VirtualLightRowEnd } from "./virtual-light-row-end.js";
import { VirtualListPace } from "./virtual-list-pace.js";
import type { VirtualRowLight } from "./virtual-row-light.js";

// The rows a list draws light while the reader scrolls fast, and when they become full: once the scroll slows or rests, a few a frame, the ones nearest
// the view first, or at once when something needs them.
export class VirtualLightRows {
  private readonly timeSource: ITimeSource;
  private readonly nearestFirst: (keys: readonly string[]) => readonly string[];
  private readonly isMovedOn: () => boolean;
  private readonly pace: VirtualListPace = new VirtualListPace();
  private readonly rows: Map<string, VirtualLightRow> = new Map<string, VirtualLightRow>();
  private readonly version: WritableSignal<number> = signal(0);
  private readonly left: Map<string, VirtualLightRowEnd> = new Map<string, VirtualLightRowEnd>();
  private isFast: boolean = false;
  private endRest: (() => void) | null = null;
  private endFill: (() => void) | null = null;

  public constructor(timeSource: ITimeSource, nearestFirst: (keys: readonly string[]) => readonly string[], isMovedOn: () => boolean) {
    this.timeSource = timeSource;
    this.nearestFirst = nearestFirst;
    this.isMovedOn = isMovedOn;
  }

  public get revision(): Signal<number> {
    return this.version.asReadonly();
  }

  public get keys(): readonly string[] {
    return [...this.rows.keys()];
  }

  // Takes a step of the reader's scroll. A turn or a pause leaves no pace to tell, so the rows stay as they are drawn until the next step or the rest.
  public scroll(moved: number): void {
    this.pace.take(moved, this.timeSource.elapsed());
    const speed = this.pace.speed;
    this.waitToRest();
    if (Object.isNull(speed))
      return;
    if (speed > VirtualListResources.virtualListLightFrom)
      this.isFast = true;
    else if (speed < VirtualListResources.virtualListLightUntil)
      this.slow();
  }

  public slow(): void {
    this.isFast = false;
    if (this.rows.size > 0)
      this.endFill ??= this.timeSource.frame(() => this.fillNext());
  }

  // The light row a key shows, or null for a full one. Only a row that isn't drawn yet starts light, and one whose place or gap changed is built again.
  public draw(key: string, index: number, previousEnd: string | null, isNew: boolean, build: () => VirtualRowLight | null): VirtualRowLight | null {
    const held = this.rows.get(key);
    if (Object.isUndefined(held) ? !isNew || !this.isFast : held.isFor(index, previousEnd))
      return held?.light ?? null;
    const light = build();
    if (Object.isNull(light))
      this.drop(key);
    else
      this.rows.set(key, new VirtualLightRow(light, index, previousEnd));
    return light;
  }

  // The end a light row gives the row after it, also of one that became full, until the render that draws it full has marked its own.
  public endOf(key: string): VirtualLightRowEnd | null {
    const row = this.rows.get(key);
    return Object.isUndefined(row) ? this.left.get(key) ?? null : new VirtualLightRowEnd(key, row.light.end, true);
  }

  public drop(key: string): void {
    const row = this.rows.get(key);
    if (Object.isUndefined(row))
      return;
    this.left.set(key, new VirtualLightRowEnd(key, row.light.end, false));
    this.rows.delete(key);
  }

  public keep(keys: ReadonlySet<string>): void {
    for (const key of this.keys)
      if (!keys.has(key))
        this.drop(key);
  }

  // The ends of the light rows, and of the ones that were light until the last render.
  public takeEnds(): readonly VirtualLightRowEnd[] {
    const left = [...this.left.values()].filter(t => !this.rows.has(t.key));
    this.left.clear();
    return [...left, ...[...this.rows].map(([key, row]) => new VirtualLightRowEnd(key, row.light.end, true))];
  }

  // Whether any of them was light.
  public fill(keys: readonly string[]): boolean {
    const light = keys.filter(t => this.rows.has(t));
    for (const key of light)
      this.drop(key);
    if (light.length > 0)
      this.version.update(t => t + 1);
    return light.length > 0;
  }

  public end(): void {
    this.isFast = false;
    this.endRest?.();
    this.endRest = null;
    this.endFill?.();
    this.endFill = null;
    this.rows.clear();
    this.left.clear();
  }

  private fillNext(): void {
    this.endFill = null;
    if (this.isFast)
      return;
    this.fill(this.nearestFirst(this.keys).slice(0, VirtualListResources.virtualListFilledPerFrame));
    this.slow();
  }

  // After a slow frame the wait can end once the view has moved again and before the list hears so, which is no rest.
  private waitToRest(): void {
    this.endRest?.();
    this.endRest = this.timeSource.after(() => {
      this.endRest = null;
      if (this.isMovedOn())
        this.waitToRest();
      else
        this.slow();
    }, VirtualListResources.virtualListLightRestMilliseconds);
  }
}
