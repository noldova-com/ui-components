/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Type, type WritableSignal, inject, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { CodeBlockComponent } from "../../../../src/app/components/code-block/code-block.component";
import { SiteCodeBlockComponent } from "../../../../src/app/components/code-block/site-code-block.component";
import { DiffCodeDirective } from "../../../../src/app/components/diff-view/diff-code.directive";
import { MarkdownDocumentComponent } from "../../../../src/app/components/markdown-document/markdown-document.component";
import { ToolCallCodeDirective } from "../../../../src/app/components/tool-call/tool-call-code.directive";
import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { DrawnMeasures } from "../../../../src/app/models/drawn-measures";
import { VirtualListTokens } from "../../../../src/app/models/virtual-list-tokens";
import { provideCodeHighlighting } from "../../../../src/app/services/provide-code-highlighting";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// The test browser's own scrollbars take no room, so a border below the body stands in for a classic bar.
const BAR = 6;

class DrawnBlock {
  public readonly kind: string;
  public readonly name: string;

  public constructor(kind: string, name: string) {
    this.kind = kind;
    this.name = name;
  }
}

const BLOCKS: readonly DrawnBlock[] = [
  new DrawnBlock("block", "code block"), new DrawnBlock("site", "website's code block"), new DrawnBlock("document", "Markdown document")
];

const ROWS: readonly DrawnBlock[] = [
  new DrawnBlock("block", "code blocks"), new DrawnBlock("tool", "a tool call's code"), new DrawnBlock("diff", "a diff's lines")
];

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
  styles: ":host { display: block; width: 400px; }",
  providers: [{ provide: VirtualListTokens.drawnMeasures, useFactory: (): DrawnMeasures => new DrawnMeasures() }]
})
class DrawnBlockHostComponent {
  protected readonly code: string = "one\ntwo\nthree\nfour";

  public readonly measures: DrawnMeasures = inject(VirtualListTokens.drawnMeasures);

  public readonly kind: WritableSignal<string> = signal("none");
}

@Component({
  imports: [CodeBlockComponent, DiffCodeDirective, ToolCallCodeDirective, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Turns" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item>
        @switch (kind()) {
          @case ("block") {
            <nol-code-block [code]="item" />
          }
          @case ("tool") {
            <pre [nolToolCallCode]="item"></pre>
          }
          @case ("diff") {
            <pre><span [nolDiffCode]="[]" [nolDiffCodeText]="item"></span></pre>
          }
        }
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 900px; }"
})
class CodeRowsHostComponent {
  public readonly kind: WritableSignal<string> = signal("none");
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

  for (const { kind, name } of BLOCKS)
    it(`is a ${name}'s full height, its text and its scrollbar's room included, once a list measures what it drew`, async () => {
      const fixture = await createAsync(DrawnBlockHostComponent);
      const host = DomFixture.host(fixture);
      const height = (): number => host.getBoundingClientRect().height;
      fixture.componentInstance.kind.set(kind);

      fixture.componentRef.changeDetectorRef.detectChanges();
      fixture.componentInstance.measures.measure();
      const text = DomFixture.one(host, ".nol-code-block-body > code").textContent;
      const bar = DomFixture.one(host, ":scope > *").style.getPropertyValue("--nol-code-scrollbar-height");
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
    fixture.componentInstance.measures.measure();

    expect(DomFixture.one(host, "nol-code-block").style.getPropertyValue("--nol-code-scrollbar-height")).toBe(String.empty);
  });

  for (const { kind, name } of ROWS)
    it(`is what a virtual list takes for the rows of ${name} its own measure draws, so no row it shows moves in a later frame`, async () => {
      const fixture = TestBed.createComponent(CodeRowsHostComponent);
      fixture.componentInstance.kind.set(kind);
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

  it("is there at the end of any other render of a list too, before the browser lays the rows out", async () => {
    const fixture = await createAsync(CodeRowsHostComponent);
    const host = DomFixture.host(fixture);
    fixture.componentInstance.kind.set("block");

    fixture.detectChanges();

    const bars = DomFixture.all(host, "nol-code-block").map(t => t.style.getPropertyValue("--nol-code-scrollbar-height"));
    expect(bars.length).toBeGreaterThan(0);
    expect(new Set(bars)).toEqual(new Set([`${String(BAR)}px`]));
  });
});
