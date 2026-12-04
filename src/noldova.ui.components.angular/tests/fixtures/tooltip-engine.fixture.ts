/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";

import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "./dom-change.fixture";
import { DomFixture } from "./dom.fixture";
import { TooltipEngineAnchorComponent } from "./tooltip-engine-anchor.component";
import { TooltipEngineHostComponent } from "./tooltip-engine-host.component";

// Renders two engine anchors after a plain button, finds them and the shown tooltips, and counts the document listeners an
// engine adds and removes for Escape: keydown, in the capture phase, with no other option.
export class TooltipEngineFixture {
  private rendered: ComponentFixture<TooltipEngineHostComponent> | null = null;
  private addedCalls: () => readonly (readonly unknown[])[] = () => [];
  private removedCalls: () => readonly (readonly unknown[])[] = () => [];

  public get fixture(): ComponentFixture<TooltipEngineHostComponent> {
    if (Object.isNull(this.rendered))
      throw new Error("Render the anchors first.");
    return this.rendered;
  }

  public get first(): TooltipEngineAnchorComponent {
    return this.anchorComponent(".first");
  }

  public get second(): TooltipEngineAnchorComponent {
    return this.anchorComponent(".second");
  }

  public static centreOf(element: Element): number {
    return element.getBoundingClientRect().left + element.getBoundingClientRect().width / 2;
  }

  public async renderAsync(): Promise<void> {
    AppearanceFixture.apply();
    this.rendered = TestBed.createComponent(TooltipEngineHostComponent);
    this.rendered.detectChanges();
    await this.rendered.whenStable();
  }

  public destroy(): void {
    this.rendered?.destroy();
  }

  public anchor(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), selector);
  }

  public tooltips(): string[] {
    return [...document.querySelectorAll(".cdk-overlay-container nol-tooltip")].map(t => t.textContent?.trim() ?? "");
  }

  // Presses Escape on the button before the anchors, outside both, and says whether nothing took the key.
  public pressEscapeOutside(): boolean {
    return this.anchor(".before").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  }

  // The first anchor's tooltip's centre when its anchor selector is the one given.
  public async centresAsync(selector: string): Promise<number> {
    this.first.anchorSelector.set(selector);
    this.first.engine.show();
    await DomChangeFixture.untilAsync(() => expect(this.tooltips()).toHaveLength(1));
    const centre = TooltipEngineFixture.centreOf(DomFixture.one(document, ".cdk-overlay-container nol-tooltip"));
    this.first.engine.hide();
    await DomChangeFixture.untilAsync(() => expect(this.tooltips()).toEqual([]));
    return centre;
  }

  // Counts from here on the Escape listeners added to the document and removed from it.
  public watchListeners(): void {
    const added = vi.spyOn(document, "addEventListener");
    const removed = vi.spyOn(document, "removeEventListener");
    this.addedCalls = () => added.mock.calls;
    this.removedCalls = () => removed.mock.calls;
  }

  public listeners(): readonly number[] {
    return [TooltipEngineFixture.escapeCalls(this.addedCalls()), TooltipEngineFixture.escapeCalls(this.removedCalls())];
  }

  private anchorComponent(selector: string): TooltipEngineAnchorComponent {
    return this.fixture.debugElement.query(By.css(selector)).injector.get(TooltipEngineAnchorComponent);
  }

  private static escapeCalls(calls: readonly (readonly unknown[])[]): number {
    return calls.filter(t => t[0] === "keydown" && JSON.stringify(t[2]) === JSON.stringify({ capture: true })).length;
  }
}
