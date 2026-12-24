/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import "@noldova/context.core";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { VirtualCopyMessages } from "../../../../src/app/models/virtual-copy-messages";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { VirtualRowCopy } from "../../../../src/app/models/virtual-row-copy";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { GatedVirtualListSource } from "../../../fixtures/gated-virtual-list-source.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";
import { VirtualListDrawnFixture } from "../../../fixtures/virtual-list-drawn.fixture";

type Copied = ((item: string) => VirtualRowCopy | null) | null;

// A feed of rows 40px tall in a view 400px tall, between two lines of the page.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <p class="before">before</p>
    <nol-virtual-list label="Messages" [kind]="kind" [source]="source()" [position]="position" [copyMessages]="messages" (failed)="failures.push($event)">
      <ng-template [nolVirtualRow]="source()" [nolVirtualRowCopied]="copied()" [nolVirtualRowHidden]="hidden" let-item>
        <div class="message">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
    <p class="after">after</p>
  `,
  styles: `nol-virtual-list { width: 400px; height: 400px; --nol-virtual-list-slot-gap: 0px; }
    .message { box-sizing: border-box; height: 40px; }`
})
class SelectionHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly position: VirtualListPosition = new VirtualListPosition(0, null, 0);
  public readonly source: WritableSignal<GatedVirtualListSource> = signal(new GatedVirtualListSource(5_000));
  public readonly copied: WritableSignal<Copied> = signal<Copied>(t => new VirtualRowCopy(t, `**${t}**`));
  public readonly failures: unknown[] = [];
  public hidden: (item: string) => boolean = () => false;
  public messages: VirtualCopyMessages = new VirtualCopyMessages();
}

describe("VirtualListComponent with text selected across its rows", () => {
  const loading: string = "Nothing was copied yet, since some rows are still loading. Try again in a moment.";
  const failed: string = "Nothing was copied, since some rows couldn't be loaded.";
  const tooMany: string = "Nothing was copied, since too many rows are selected.";
  let created: ComponentFixture<SelectionHostComponent>;
  let page: SelectionHostComponent;
  let source: GatedVirtualListSource;
  let host: HTMLElement;
  let view: HTMLElement;
  let time: TestTimeSource;

  async function settleAsync(): Promise<void> {
    for (let frame = 0; frame < 4; frame++) {
      await RenderedFrameFixture.nextAsync();
      await created.whenStable();
    }
  }

  async function scrollAsync(top: number): Promise<void> {
    new VirtualListDrawnFixture(view).step(top - view.scrollTop);
    await settleAsync();
  }

  async function restAsync(): Promise<void> {
    time.advance(200);
    await settleAsync();
  }

  function textOf(row: number): Node {
    return DomFixture.present(DomFixture.one(view, `[data-nol-row='${row}'] .message`).firstChild);
  }

  function chosen(): Selection {
    return DomFixture.present(document.getSelection());
  }

  // Presses in one row's text, scrolls, and presses in another's with Shift, as a person selects more than the view shows.
  async function selectAsync(first: number, last: number): Promise<void> {
    await scrollAsync(first * 40);
    const start = textOf(first);
    chosen().setBaseAndExtent(start, 1, start, 2);
    await settleAsync();
    await scrollAsync(last * 40 - 200);
    chosen().setBaseAndExtent(textOf(first), 1, textOf(last), 3);
    await settleAsync();
  }

  function copy(from: Element = DomFixture.present(chosen().getRangeAt(0).startContainer.parentElement)): ClipboardEvent {
    const event = new ClipboardEvent("copy", { clipboardData: new DataTransfer(), bubbles: true, cancelable: true });
    from.dispatchEvent(event);
    return event;
  }

  function answerOf(event: ClipboardEvent): readonly [boolean, string, string] {
    const data = DomFixture.present(event.clipboardData);
    return [event.defaultPrevented, data.getData("text/plain"), data.getData("text/markdown")];
  }

  function expected(first: number, last: number, left: readonly number[] = []): readonly [boolean, string, string] {
    const between = Array.from({ length: last - first - 1 }, (_, t) => first + 1 + t).filter(t => !left.includes(t));
    return [true, [`ow ${first}`, ...between.map(t => `row ${t}`), "row"].join("\n"), [`ow ${first}`, ...between.map(t => `**row ${t}**`), "row"].join("\n\n")];
  }

  function notice(): string | null {
    return DomFixture.maybe(host, ".nol-virtual-list-failure")?.textContent.trim() ?? null;
  }

  function rowsDrawn(): readonly number[] {
    return DomFixture.all(view, "[data-nol-row]").map(t => Number(t.getAttribute("data-nol-row")));
  }

  beforeEach(async () => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    created = TestBed.createComponent(SelectionHostComponent);
    page = created.componentInstance;
    source = page.source();
    created.autoDetectChanges();
    host = DomFixture.host(created);
    view = DomFixture.one(host, ".nol-virtual-list-viewport");
    await settleAsync();
  });

  afterEach(() => chosen().removeAllRanges());

  it.each([false, true])("keeps the selection and only its two end rows more, in the rows' order, wherever the list scrolls (backward: %s)", async isBackward => {
    await scrollAsync(400);
    const [start, end] = [textOf(11), textOf(15)];
    chosen().setBaseAndExtent(isBackward ? end : start, 1, isBackward ? start : end, 2);
    await settleAsync();

    await scrollAsync(60_000);

    const drawn = rowsDrawn();
    expect([chosen().anchorNode, chosen().focusNode]).toEqual(isBackward ? [end, start] : [start, end]);
    expect(drawn.slice(0, 2)).toEqual([11, 15]);
    expect(drawn).toEqual([...drawn].sort((a, b) => a - b));
    expect(drawn.filter(t => t < 1_000)).toEqual([11, 15]);
    expect(view.scrollTop).toBe(60_000);
    await scrollAsync(400);
    expect([start.isConnected, end.isConnected, chosen().isCollapsed]).toEqual([true, true, false]);
  });

  it("lets the end rows go once the selection ends", async () => {
    await selectAsync(5, 300);
    expect(rowsDrawn()).toContain(5);

    chosen().removeAllRanges();
    await settleAsync();

    expect(rowsDrawn()).not.toContain(5);
  });

  it("copies every row between the ends, plain and as Markdown, with the ends' selected parts, and keeps the selection's direction", async () => {
    await selectAsync(5, 40);
    await restAsync();

    expect(answerOf(copy())).toEqual(expected(5, 40));
    expect([chosen().anchorOffset, chosen().focusOffset, notice()]).toEqual([1, 3, null]);

    chosen().setBaseAndExtent(textOf(40), 3, textOf(5), 1);
    await settleAsync();
    expect(answerOf(copy())).toEqual(expected(5, 40));
    expect([chosen().anchorNode, chosen().anchorOffset, chosen().focusNode, chosen().focusOffset]).toEqual([textOf(40), 3, textOf(5), 1]);
  });

  it("reads the rows it hasn't loaded once the selection rests, moving nothing, and copies them", async () => {
    await selectAsync(5, 1_000);
    const before = source.reads.length;
    expect(source.reads).not.toContain("500-550");

    await restAsync();

    expect(source.reads.slice(before)).toContain("500-550");
    expect(view.scrollTop).toBe(39_800);
    expect(answerOf(copy())).toEqual(expected(5, 1_000));
  });

  it("reads nothing for a selection whose rows are all drawn, and leaves its copy to the page", async () => {
    await scrollAsync(400);
    chosen().setBaseAndExtent(textOf(11), 1, textOf(15), 2);
    await settleAsync();
    const before = source.reads.length;

    await restAsync();

    expect(source.reads.length).toBe(before);
    expect(answerOf(copy())).toEqual([false, String.empty, String.empty]);
  });

  it("copies nothing while rows are still loading, says so where it is seen, and copies them all once they came", async () => {
    await selectAsync(5, 1_000);
    source.isHeld = true;

    expect(answerOf(copy())).toEqual([true, String.empty, String.empty]);
    await settleAsync();
    expect(notice()).toBe(loading);

    expect(answerOf(copy())).toEqual([true, String.empty, String.empty]);
    source.letGo();
    await settleAsync();
    expect(notice()).toBeNull();
    expect(answerOf(copy())).toEqual(expected(5, 1_000));
  });

  it.each([false, true])("stops reading as soon as the selection changes (rows that come all the same: %s)", async ignoresAbort => {
    await selectAsync(5, 1_000);
    source.ignoresAbort = ignoresAbort;
    source.isHeld = true;
    await restAsync();
    const before = source.reads.length;

    chosen().removeAllRanges();
    await settleAsync();
    source.letGo();
    await settleAsync();

    expect(source.reads.length).toBe(before);
    expect(page.failures).toEqual([]);
  });

  it("says that rows couldn't be loaded, tells its owner why, and reads them again for the next copy", async () => {
    await selectAsync(5, 1_000);
    source.isFailing = true;
    await restAsync();

    expect(page.failures).toEqual([new Error("The rows can't be read.")]);
    source.isFailing = false;
    expect(answerOf(copy())).toEqual([true, String.empty, String.empty]);
    await settleAsync();
    expect(notice()).toBe(failed);

    expect(answerOf(copy())).toEqual(expected(5, 1_000));
    await settleAsync();
    expect(notice()).toBeNull();
  });

  it("changes the loading sentence to the failed one when the read a copy waits for fails", async () => {
    await selectAsync(5, 1_000);
    source.isHeld = true;
    source.isFailing = true;
    copy();
    await settleAsync();
    expect(notice()).toBe(loading);

    source.letGo();
    await settleAsync();

    expect(notice()).toBe(failed);
  });

  it("reads none of more than 2,000 rows it hasn't loaded, and says they are too many until the selection changes", async () => {
    await selectAsync(5, 4_000);
    const before = source.reads.length;
    await restAsync();

    expect(answerOf(copy())).toEqual([true, String.empty, String.empty]);
    await settleAsync();
    expect([source.reads.length, notice()]).toEqual([before, tooMany]);

    chosen().removeAllRanges();
    await settleAsync();
    expect(notice()).toBeNull();
  });

  it("copies nothing and says so when its owner gives no texts", async () => {
    page.copied.set(null);
    await selectAsync(5, 300);
    await restAsync();

    expect(answerOf(copy())).toEqual([true, String.empty, String.empty]);
    await settleAsync();
    expect(notice()).toBe(failed);
  });

  it("says it in the app's own words", async () => {
    page.messages = new VirtualCopyMessages("loading", "failed", "too many messages");
    created.changeDetectorRef.markForCheck();
    await selectAsync(5, 4_000);

    copy();
    await settleAsync();

    expect(notice()).toBe("too many messages");
  });

  it("leaves out the rows its owner hides", async () => {
    page.hidden = t => t === "row 20";
    created.changeDetectorRef.markForCheck();
    await selectAsync(5, 40);
    await restAsync();

    expect(answerOf(copy())).toEqual(expected(5, 40, [20]));
  });

  it("reads a row again whose item doesn't hold its text, and never leaves it out when the read gives none either", async () => {
    page.copied.set(t => t === "row 20" ? null : new VirtualRowCopy(t));
    await selectAsync(5, 40);
    const before = source.reads.length;
    await restAsync();
    expect(source.reads.slice(before)).toEqual(["0-50"]);

    expect(answerOf(copy())).toEqual([true, String.empty, String.empty]);
    await settleAsync();
    expect(notice()).toBe(failed);
  });

  it("keeps the selection and its copy as rows are added after it, changed in it and removed before it", async () => {
    await selectAsync(5, 300);
    await restAsync();
    const [start, end] = [textOf(5), textOf(300)];

    source.reportInserted(5_000, 1);
    source.reportUpdated(100, 1);
    source.reportUpdated(400, 1);
    source.removeFirst(3);
    await settleAsync();
    await restAsync();

    expect([textOf(2), textOf(297)]).toEqual([start, end]);
    expect(answerOf(copy())).toEqual(expected(5, 300));
    source.reportInserted(0, 1);
    await settleAsync();
    expect([textOf(3), textOf(298)]).toEqual([start, end]);
  });

  it("lets go of a selection whose end row is removed, and of any with a new source", async () => {
    await selectAsync(5, 300);
    source.reportRemoved(4_999, 1);
    source.removeFirst(10);
    await settleAsync();
    expect(rowsDrawn()).not.toContain(5);

    await selectAsync(5, 300);
    page.source.set(new GatedVirtualListSource(100));
    await settleAsync();
    expect(rowsDrawn()).not.toContain(300);
  });

  it("holds the one end in the list of a selection that goes on outside it, and leaves its copy to the page", async () => {
    const before = DomFixture.present(DomFixture.one(host, ".before").firstChild);
    chosen().setBaseAndExtent(before, 1, textOf(5), 2);
    await settleAsync();
    await scrollAsync(40_000);
    expect(rowsDrawn()[0]).toBe(5);
    expect(answerOf(copy(view))).toEqual([false, String.empty, String.empty]);

    chosen().setBaseAndExtent(before, 1, before, 3);
    await settleAsync();
    expect(rowsDrawn()).not.toContain(5);
    expect(answerOf(copy(view))).toEqual([false, String.empty, String.empty]);
  });

  it("holds the first row of a selection that goes on after the list, and leaves its copy to the page", async () => {
    chosen().setBaseAndExtent(textOf(5), 1, DomFixture.present(DomFixture.one(host, ".after").firstChild), 2);
    await settleAsync();
    await scrollAsync(40_000);

    expect(rowsDrawn()[0]).toBe(5);
    expect(answerOf(copy())).toEqual([false, String.empty, String.empty]);
  });

  it("leaves a copy alone that something in a row answered, one with no clipboard and one with nothing selected", async () => {
    await selectAsync(5, 300);
    await restAsync();
    const row = DomFixture.one(view, "[data-nol-row='5'] .message");
    row.addEventListener("copy", event => event.preventDefault(), { once: true });
    expect(answerOf(copy())).toEqual([true, String.empty, String.empty]);

    const bare = new ClipboardEvent("copy", { bubbles: true, cancelable: true });
    row.dispatchEvent(bare);
    expect(bare.defaultPrevented).toBe(false);

    chosen().removeAllRanges();
    expect(answerOf(copy(row))).toEqual([false, String.empty, String.empty]);
  });
});
