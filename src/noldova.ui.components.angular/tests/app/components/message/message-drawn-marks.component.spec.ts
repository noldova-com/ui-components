/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ApplicationRef, Component, ViewEncapsulation, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { MessageSlotDirective } from "../../../../src/app/components/message/message-slot.directive";
import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { AvatarColor } from "../../../../src/app/enums/avatar-color";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { DrawnMeasures } from "../../../../src/app/models/drawn-measures";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageSlot } from "../../../../src/app/models/message-slot";
import { MessageText } from "../../../../src/app/models/message-text";
import { VirtualListTokens } from "../../../../src/app/models/virtual-list-tokens";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { DrawnRowsFixture } from "../../../fixtures/drawn-rows.fixture";
import { LayoutTraceFixture } from "../../../fixtures/layout-trace.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

class MarkedRow {
  public readonly key: string;
  public readonly blocks: readonly MessageBlock[];

  public constructor(at: number) {
    this.key = `row ${at}`;
    this.blocks = at % 3 === 0 ? [new MessageText("I look."), new MessageSlot("step")]
      : at % 3 === 1 ? [new MessageSlot("step")] : [new MessageText("Done."), new MessageSlot("said")];
  }
}

@Component({
  imports: [MessageComponent, MessageSlotDirective],
  template: `
    <nol-message class="outer" [layout]="layout" [author]="author" [time]="time" [blocks]="blocks()">
      <ng-template nolMessageSlot="step" nolMessageSlotKind="step" [nolMessageSlotLine]="true"><p>Ran the tests</p></ng-template>
    </nol-message>
  `
})
class MarkedMessageComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal);
  public readonly time: Date = new Date(0);
  public readonly blocks: WritableSignal<readonly MessageBlock[]> = signal(new MarkedRow(0).blocks);
}

@Component({
  imports: [MessageComponent, MessageSlotDirective, VirtualListComponent, VirtualRowDirective],
  encapsulation: ViewEncapsulation.None,
  styles: `
    .marked-rows [data-nol-next="step"] { padding-bottom: 7px; }
    .marked-rows [data-nol-ends="step"] { padding-bottom: 11px; }
    .marked-rows .nol-message-holder { padding-bottom: 13px; }
  `,
  template: `
    <nol-virtual-list class="marked-rows" label="Turns" style="width: 400px; height: 1500px" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item>
        <nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="item.key === grown() ? several : item.blocks">
          <ng-template nolMessageSlot="step" nolMessageSlotKind="step" [nolMessageSlotLine]="true"><p>Ran the tests</p></ng-template>
          <ng-template nolMessageSlot="said" nolMessageSlotKind="said">
            <div><nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="words" /></div>
          </ng-template>
        </nol-message>
      </ng-template>
    </nol-virtual-list>
  `
})
class MarkedRowsComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal);
  public readonly time: Date = new Date(0);
  public readonly words: readonly MessageBlock[] = [new MessageText("Also check the docs.")];
  public readonly several: readonly MessageBlock[] = new MarkedRow(2).blocks;
  public readonly grown: WritableSignal<string> = signal("none");
  public readonly source = new ArrayVirtualListSource(Array.from({ length: 60 }, (_, t) => new MarkedRow(t)), t => t.key, 8000);
}

describe("The marks on a message that a virtual list draws", () => {
  beforeEach(() => AppearanceFixture.apply());

  afterEach(() => AppearanceFixture.reset());

  it("stand when the list measures the row, so a style that reads them moves no row in a later frame", async () => {
    const fixture = TestBed.createComponent(MarkedRowsComponent);
    const root = DomFixture.host(fixture);
    const rows = new DrawnRowsFixture(root);

    await fixture.whenStable();

    await rows.expectSettledAsync(() => nextStableAsync(fixture));
    expect(["[data-nol-next=step]", "[data-nol-ends=step]", ".nol-message-holder"].map(t => root.querySelectorAll(t).length > 1)).toEqual([true, true, true]);
  });

  it("stand each time the list measures a message with other parts, before any work after the render", () => {
    const measures = new DrawnMeasures();
    const fixture = drawMarked(measures);
    const content = contentOf(fixture);

    expect(content.dataset["nolEnds"]).toBeUndefined();
    measures.measure();
    expect(content.dataset["nolEnds"]).toBe("step");

    fixture.componentInstance.blocks.set([new MessageSlot("step"), new MessageText("Done.")]);
    fixture.changeDetectorRef.detectChanges();

    expect(content.dataset["nolEnds"]).toBe("step");
    measures.measure();
    expect(content.dataset["nolEnds"]).toBe("text");
  });

  it("aren't written on a message that went before the list measured it", () => {
    const measures = new DrawnMeasures();
    const fixture = drawMarked(measures);
    const content = contentOf(fixture);
    fixture.destroy();

    expect(measures.measure()).toBe(false);
    expect(content.hasAttribute("data-nol-ends")).toBe(false);
  });

  describe(LayoutTraceFixture.suite, () => {
    it("are written on a message that gets more parts before the list lays the page out for a cut scroll", async () => {
      const fixture = TestBed.createComponent(MarkedRowsComponent);
      const root = DomFixture.host(fixture);
      // The first row fills the view at its estimated height, so the second is drawn only once a frame has measured the first.
      await new DrawnRowsFixture(root).settleAsync(() => nextStableAsync(fixture));
      const row = DomFixture.one(root, "[data-nol-row=\"1\"]");
      let drawn = String.empty;
      const passes = await LayoutTraceFixture.forcedPassesAsync(() => {
        fixture.componentInstance.grown.set("row 1");
        TestBed.inject(ApplicationRef).tick();
        drawn = row.textContent;
      });
      expect(passes.filter(t => LayoutTraceFixture.functionsOf(t).includes("takeMeasuredClamp"))).toEqual([]);
      expect(drawn).toContain("Done.");
    });
  });

  async function nextStableAsync(fixture: ComponentFixture<MarkedRowsComponent>): Promise<void> {
    await RenderedFrameFixture.nextAsync();
    await fixture.whenStable();
  }

  // Only the view's own change detection runs, so no work after a render has marked the message.
  function drawMarked(measures: DrawnMeasures): ComponentFixture<MarkedMessageComponent> {
    TestBed.configureTestingModule({ providers: [{ provide: VirtualListTokens.drawnMeasures, useValue: measures }] });
    const fixture = TestBed.createComponent(MarkedMessageComponent);
    fixture.changeDetectorRef.detectChanges();
    return fixture;
  }

  function contentOf(fixture: ComponentFixture<MarkedMessageComponent>): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), ".outer > .nol-message-main > .nol-message-content");
  }
});
