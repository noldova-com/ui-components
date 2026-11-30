/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { userEvent } from "vitest/browser";

import { CodeBlockComponent } from "../../../../src/app/components/code-block/code-block.component";
import { SiteCodeBlockComponent } from "../../../../src/app/components/code-block/site-code-block.component";
import { LazyTooltipDirective } from "../../../../src/app/components/tooltip/lazy-tooltip.directive";
import { TooltipEngineLoader } from "../../../../src/app/components/tooltip/tooltip-engine-loader";
import { TooltipDirective } from "../../../../src/app/components/tooltip/tooltip.directive";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import type { ShellRun } from "../../../../src/app/models/shell-run";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { CodeBlockHarness } from "../../../fixtures/code-block-harness.fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [CodeBlockComponent, SiteCodeBlockComponent],
  template: `
    <div class="frame" style="width: 20rem"><nol-code-block language="bash" [code]="code" [runnable]="true" /></div>
    <div class="frame" style="width: 20rem"><nol-site-code-block language="bash" [code]="code" [runnable]="true" [(wrapped)]="wrapped" (run)="runs.push($event)" /></div>
  `
})
class SiteCodeBlockHostComponent {
  public readonly code: string = "npm ci\nnpm test -- --filter a-name-long-enough-to-run-past-the-right-edge-of-the-block";
  public readonly wrapped: WritableSignal<boolean> = signal(false);
  public readonly runs: ShellRun[] = [];
}

describe("SiteCodeBlockComponent", () => {
  const harness = new CodeBlockHarness();
  const parts: readonly string[] = [".nol-code-block-header", ".nol-code-block-language", ".nol-code-block-wrap", ".nol-code-block-run", ".nol-code-block-copy", ".nol-code-block-body"];
  let fixture: ComponentFixture<SiteCodeBlockHostComponent>;

  beforeEach(harness.configure);

  beforeEach(() => TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] }));

  afterEach(harness.resetAsync);

  async function renderAsync(): Promise<void> {
    fixture = TestBed.createComponent(SiteCodeBlockHostComponent);
    await fixture.whenStable();
  }

  const block = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-site-code-block");
  const plain = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-code-block");
  const part = (root: HTMLElement, selector: string): HTMLElement => DomFixture.one(root, selector);
  const tooltip = (): HTMLElement | null => document.querySelector<HTMLElement>(".cdk-overlay-container nol-tooltip");

  // Each part's box from its block's top left corner, in rem.
  function places(root: HTMLElement): readonly (readonly number[])[] {
    const origin = root.getBoundingClientRect();
    const rem = AppearanceFixture.toPixels(1);
    return parts.map(t => {
      const box = part(root, t).getBoundingClientRect();
      return [box.left - origin.left, box.top - origin.top, box.width, box.height].map(u => Math.round(u / rem * 1000) / 1000);
    });
  }

  it("draws the code block's header, language, Word wrap, Run, Copy and code in the same places and sizes, in light and dark", async () => {
    for (const mode of AppearanceFixture.modes) {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      await renderAsync();
      await DomChangeFixture.untilAsync(() => expect([block(), plain()].map(t => t.style.getPropertyValue("--nol-code-scrollbar-height"))).toEqual(["0px", "0px"]));

      expect([block().className, block().textContent]).toEqual([plain().className, plain().textContent]);
      expect(places(block())).toEqual(places(plain()));
      expect(places(block()).every(t => (t[2] ?? 0) > 0 && (t[3] ?? 0) > 0)).toBe(true);
      fixture.destroy();
    }
  });

  it("wraps, runs and copies its code as the code block does", async () => {
    AppearanceFixture.apply();
    await renderAsync();
    const host = fixture.componentInstance;

    await userEvent.click(part(block(), ".nol-code-block-wrap"));
    await userEvent.click(part(block(), ".nol-code-block-run"));
    await userEvent.click(part(block(), ".nol-code-block-copy"));
    await fixture.whenStable();

    expect([host.wrapped(), block().classList.contains("nol-code-block-wrapped"), part(block(), ".nol-code-block-wrap").getAttribute("aria-pressed")]).toEqual([true, true, "true"]);
    expect(host.runs.map(t => [t.code, t.language, t.block])).toEqual([[host.code, "bash", 0]]);
    expect([harness.clipboard.texts, part(block(), ".nol-code-block-copy").getAttribute("aria-label")]).toEqual([[host.code], "Copied"]);
  });

  it("takes the lazy tooltip on its toolbar's buttons, where the code block takes the one that holds the engine", async () => {
    AppearanceFixture.apply();
    await renderAsync();
    const tooltips = (selector: string): readonly boolean[] => fixture.debugElement.queryAll(By.css(`${selector} button`))
      .flatMap(t => [!Object.isNull(t.injector.get(LazyTooltipDirective, null)), !Object.isNull(t.injector.get(TooltipDirective, null))]);

    expect(tooltips("nol-site-code-block")).toEqual([true, false, true, false, true, false]);
    expect(tooltips("nol-code-block")).toEqual([false, true, false, true, false, true]);
  });

  it("shows Word wrap's and Copy's tooltips on hover once the tooltip's engine, which it imports when it renders, arrives", async () => {
    AppearanceFixture.apply();
    await renderAsync();
    // The block's tooltips import the engine once it renders; this import ends after theirs.
    await TestBed.inject(TooltipEngineLoader).loadAsync();
    await fixture.whenStable();

    const shown: (string | undefined)[] = [];
    for (const button of [part(block(), ".nol-code-block-wrap"), part(block(), ".nol-code-block-copy")]) {
      await userEvent.hover(button);
      harness.source.advance(0);
      await DomChangeFixture.untilAsync(() => expect(tooltip()?.textContent?.trim()).toBe(button.getAttribute("aria-label")));
      shown.push(tooltip()?.textContent?.trim());
      await userEvent.unhover(button);
    }

    expect(shown).toEqual(["Word wrap", "Copy"]);
    expect(tooltip()?.getAttribute("role")).toBe("tooltip");
  });
});
