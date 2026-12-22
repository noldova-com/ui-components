/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Type, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { CodeBlockComponent } from "../../../../src/app/components/code-block/code-block.component";
import { SiteCodeBlockComponent } from "../../../../src/app/components/code-block/site-code-block.component";
import { MarkdownDocumentComponent } from "../../../../src/app/components/markdown-document/markdown-document.component";
import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { provideCodeHighlighting } from "../../../../src/app/services/provide-code-highlighting";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// The test browser's own scrollbars take no room, so a border below the body stands in for a classic bar.
const BAR = 6;

@Component({
  imports: [CodeBlockComponent, MarkdownDocumentComponent, SiteCodeBlockComponent],
  template: `
    @switch (kind()) {
      @case ("block") {
        <nol-code-block [code]="code" language="text" />
      }
      @case ("site") {
        <nol-site-code-block [code]="code" language="text" />
      }
      @case ("document") {
        <nol-markdown-document [text]="code" label="Notes" />
      }
    }
  `,
  styles: ":host { display: block; width: 400px; }"
})
class DrawnBlockHostComponent {
  protected readonly code: string = "one\ntwo\nthree\nfour";

  public readonly kind: WritableSignal<string> = signal("none");
}

@Component({
  imports: [CodeBlockComponent, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Turns" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item>
        <nol-code-block [code]="item" />
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 900px; }"
})
class CodeRowsHostComponent {
  public readonly source = new ArrayVirtualListSource(Array.from({ length: 60 }, (_, t) => `row ${t}\n${"line\n".repeat(t % 4)}end`), t => t, 600);
}

describe("A code block's height as soon as it is drawn", () => {
  let look: HTMLStyleElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideCodeHighlighting()] });
    AppearanceFixture.apply();
    look = document.createElement("style");
    look.textContent = `.nol-code-block-body { border-bottom: ${String(BAR)}px solid transparent; }`;
    document.head.append(look);
  });

  afterEach(() => {
    look.remove();
    AppearanceFixture.reset();
  });

  async function createAsync<T>(type: Type<T>): Promise<ComponentFixture<T>> {
    const fixture = TestBed.createComponent(type);
    await fixture.whenStable();
    return fixture;
  }

  async function settleAsync(fixture: ComponentFixture<unknown>, shape: () => string): Promise<void> {
    await LayoutSettleFixture.settledAsync("the code blocks' heights", shape, async () => {
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  for (const [kind, name] of [["block", "code block"], ["site", "website's code block"], ["document", "Markdown document"]] as const)
    it(`is a ${name}'s full height, its text and its scrollbar's room included, before any work after the render`, async () => {
      const fixture = await createAsync(DrawnBlockHostComponent);
      const host = DomFixture.host(fixture);
      const height = (): number => host.getBoundingClientRect().height;
      fixture.componentInstance.kind.set(kind);

      fixture.componentRef.changeDetectorRef.detectChanges();
      const text = DomFixture.one(host, ".nol-code-block-body > code").textContent;
      const bar = (host.firstElementChild as HTMLElement).style.getPropertyValue("--nol-code-scrollbar-height");
      const drawn = height();
      await settleAsync(fixture, () => String(height()));

      expect([text, bar]).toEqual(["one\ntwo\nthree\nfour", `${String(BAR)}px`]);
      AppearanceFixture.expectPixels(drawn, height());
    });

  it("leaves the scrollbar to the measure after the layout while the block isn't laid out", async () => {
    const fixture = await createAsync(DrawnBlockHostComponent);
    const host = DomFixture.host(fixture);
    host.style.display = "none";
    fixture.componentInstance.kind.set("block");

    fixture.componentRef.changeDetectorRef.detectChanges();

    expect(DomFixture.one(host, "nol-code-block").style.getPropertyValue("--nol-code-scrollbar-height")).toBe(String.empty);
  });

  it("is what a virtual list takes for the rows its own measure draws, so no row it shows moves in a later frame", async () => {
    const fixture = TestBed.createComponent(CodeRowsHostComponent);
    const root = DomFixture.host(fixture);
    const places = (): Map<string, string> => new Map([...root.querySelectorAll<HTMLElement>("[data-nol-row]")].map(t => {
      const box = t.getBoundingClientRect();
      return [t.dataset["nolRow"] ?? String.empty, `${box.top.toFixed(1)} ${box.height.toFixed(1)}`];
    }));
    const counts: number[] = [];
    let drawn = new Map<string, string>();
    const watch = new MutationObserver(() => {
      const now = places();
      if (now.size <= drawn.size)
        return;
      counts.push(now.size);
      drawn = now;
    });
    watch.observe(root, { childList: true, subtree: true });

    await fixture.whenStable();
    await settleAsync(fixture, () => JSON.stringify([...places()]));
    watch.disconnect();
    const settled = places();

    expect(counts.length).toBeGreaterThan(1);
    expect([...drawn]).toEqual([...drawn.keys()].map(t => [t, settled.get(t)]));
  });
});
