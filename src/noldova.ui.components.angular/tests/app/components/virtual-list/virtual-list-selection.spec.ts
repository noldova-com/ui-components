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
import { CopyAnswer } from "../../../fixtures/copy-answer.fixture";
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

  function answerOf(event: ClipboardEvent): CopyAnswer {
    return CopyAnswer.of(event);
  }

  // The rows from the first to the last, with the parts of the text at both ends, and the text of the rows that changed.
  function copied(start: string, first: number, last: number, end: string, changed: ReadonlyMap<number, string> = new Map<number, string>()): CopyAnswer {
    const rows = Array.from({ length: last - first + 1 }, (_, t) => changed.get(first + t) ?? `row ${first + t}`).filter(t => t.length > 0);
    return new CopyAnswer(true, [start, ...rows, end].join("\n"), [start, ...rows.map(t => `**${t}**`), end].join("\n\n"));
  }

  function expected(first: number, last: number, changed: ReadonlyMap<number, string> = new Map<number, string>()): CopyAnswer {
    return copied(`ow ${first}`, first + 1, last - 1, "row", changed);
  }

  function lineOf(name: string): Node {
    return DomFixture.present(DomFixture.one(DomFixture.host(created), name).firstChild);
  }

  async function showRowsAsync(count: number): Promise<void> {
    source = new GatedVirtualListSource(count);
    page.source.set(source);
    await settleAsync();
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

  it.each([false, true])("keeps the selection and only its two end rows more, in order, wherever the list scrolls (backward: %s)", async isBackward => {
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
    expect(answerOf(copy())).toEqual(new CopyAnswer(false));
  });

  it("copies nothing while rows are still loading, says so where it is seen, and copies them all once they came", async () => {
    await selectAsync(5, 1_000);
    source.isHeld = true;

    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
    await settleAsync();
    expect(notice()).toBe(loading);

    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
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

  it("tells its owner why rows couldn't be loaded, and reads them again for the next copy", async () => {
    await selectAsync(5, 1_000);
    source.isFailing = true;
    await restAsync();

    expect(page.failures).toEqual([new Error("The rows can't be read.")]);
    source.isFailing = false;
    source.isHeld = true;
    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
    await settleAsync();
    expect(notice()).toBe(loading);

    source.letGo();
    await settleAsync();
    expect(notice()).toBeNull();
    expect(answerOf(copy())).toEqual(expected(5, 1_000));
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

    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
    await settleAsync();
    expect([source.reads.length, notice()]).toEqual([before, tooMany]);

    chosen().removeAllRanges();
    await settleAsync();
    expect(notice()).toBeNull();
  });

  it.each([false, true])("copies nothing and says so when its owner gives no texts (a selection around the list: %s)", async isAround => {
    page.copied.set(null);
    await selectAsync(5, 300);
    if (isAround)
      chosen().setBaseAndExtent(lineOf(".before"), 1, lineOf(".after"), 2);
    await restAsync();

    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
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

    expect(answerOf(copy())).toEqual(expected(5, 40, new Map<number, string>([[20, String.empty]])));
  });

  it("leaves the copy to the page when only hidden rows lie between rows that are all drawn", async () => {
    page.hidden = t => Number(t.slice(4)) > 12 && Number(t.slice(4)) < 200;
    created.changeDetectorRef.markForCheck();
    await scrollAsync(400);
    chosen().setBaseAndExtent(textOf(11), 1, textOf(201), 2);
    await settleAsync();

    expect(rowsDrawn().filter(t => t > 12 && t < 200)).toEqual([]);
    expect([answerOf(copy()), chosen().toString().split(/\n+/)]).toEqual([new CopyAnswer(false), ["ow 11", "row 12", "row 200", "ro"]]);
  });

  it("reads a row again whose item doesn't hold its text, and never leaves it out when the read gives none either", async () => {
    page.copied.set(t => t === "row 20" ? null : new VirtualRowCopy(t));
    await selectAsync(5, 40);
    const before = source.reads.length;
    await restAsync();
    expect(source.reads.slice(before)).toEqual(["0-50"]);

    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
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

  it("copies the page's text before the list and every row up to the one a selection ends in", async () => {
    const before = lineOf(".before");
    chosen().setBaseAndExtent(before, 1, textOf(5), 2);
    await settleAsync();
    await scrollAsync(40_000);
    await restAsync();

    expect(rowsDrawn()[0]).toBe(5);
    expect(answerOf(copy())).toEqual(copied("efore", 0, 4, "ro"));

    chosen().setBaseAndExtent(before, 1, before, 3);
    await settleAsync();
    expect(rowsDrawn()).not.toContain(5);
    expect(answerOf(copy())).toEqual(new CopyAnswer(false));
  });

  it.each([true, false])("leaves a selection that only touches the scrolled list from outside to the page (from above: %s)", async isAbove => {
    await scrollAsync(100_000);
    const reads = source.reads.length;
    const row = rowsDrawn().at(isAbove ? 0 : -1) ?? Number.NaN;
    const message = DomFixture.one(view, `[data-nol-row='${row}'] .message`);
    const label = document.createElement("span");
    label.textContent = "label";
    label.style.userSelect = "none";
    message[isAbove ? "prepend" : "append"](label);
    if (isAbove)
      chosen().setBaseAndExtent(lineOf(".before"), 0, DomFixture.present(label.nextSibling), 0);
    else
      chosen().setBaseAndExtent(textOf(row), `row ${row}`.length, lineOf(".after"), 5);
    await restAsync();

    expect(row).toBeGreaterThan(2_000);
    expect(answerOf(copy(DomFixture.one(DomFixture.host(created), ".before")))).toEqual(new CopyAnswer(false));
    expect([source.reads.length, notice()]).toEqual([reads, null]);
    await scrollAsync(0);
    expect(rowsDrawn()).not.toContain(row);
  });

  it.each([true, false])("takes a selection from above that holds a part of the first drawn row as every row before it (picture: %s)", async isPicture => {
    await scrollAsync(100_000);
    const row = rowsDrawn()[0] ?? Number.NaN;
    const message = DomFixture.one(view, `[data-nol-row='${row}'] .message`);
    const text = textOf(row);
    message.prepend(document.createElement("img"));
    if (!isPicture)
      message.prepend("a");
    chosen().setBaseAndExtent(lineOf(".before"), 0, isPicture ? text : message, isPicture ? 0 : 1);
    await settleAsync();

    expect(answerOf(copy(DomFixture.one(DomFixture.host(created), ".before")))).toEqual(new CopyAnswer(true));
    await settleAsync();
    expect(notice()).toBe(tooMany);
  });

  it("copies every row before the one a selection ends at the very start of, also once only that row of them is drawn", async () => {
    chosen().setBaseAndExtent(lineOf(".before"), 1, textOf(3), 0);
    await settleAsync();
    await scrollAsync(40_000);
    await restAsync();

    expect(rowsDrawn()[0]).toBe(3);
    expect(answerOf(copy())).toEqual(new CopyAnswer(true, "efore\nrow 0\nrow 1\nrow 2", "efore\n\n**row 0**\n\n**row 1**\n\n**row 2**"));
  });

  it("copies every row from the one a selection starts in and the page's text after the list, also rows added at its end", async () => {
    await showRowsAsync(300);
    chosen().setBaseAndExtent(lineOf(".after"), 2, textOf(5), 1);
    await settleAsync();
    source.reportInserted(300, 1);
    await settleAsync();
    await restAsync();

    expect(rowsDrawn()[0]).toBe(0);
    expect(answerOf(copy())).toEqual(copied("ow 5", 6, 300, "af"));
    expect([chosen().anchorNode, chosen().focusNode]).toEqual([lineOf(".after"), textOf(5)]);
  });

  it("copies every row of a selection around the whole list, and says when they are too many", async () => {
    chosen().setBaseAndExtent(lineOf(".before"), 1, lineOf(".after"), 2);
    await settleAsync();
    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
    await settleAsync();
    expect(notice()).toBe(tooMany);

    chosen().removeAllRanges();
    await showRowsAsync(300);
    chosen().setBaseAndExtent(lineOf(".before"), 1, lineOf(".after"), 2);
    await settleAsync();
    await restAsync();
    expect(answerOf(copy())).toEqual(copied("efore", 0, 299, "af"));
  });

  it.each(["a hidden list", "text that can't be selected"])("leaves a selection around the list to the page with %s", async reason => {
    if (reason === "a hidden list")
      host.style.visibility = "hidden";
    else
      host.style.userSelect = "none";
    await settleAsync();
    chosen().setBaseAndExtent(lineOf(".before"), 1, lineOf(".after"), 2);
    await settleAsync();
    const before = source.reads.length;
    await restAsync();

    expect(answerOf(copy())).toEqual(new CopyAnswer(false));
    expect(source.reads.length).toBe(before);
  });

  it("copies nothing of two lists in one selection that both have rows not drawn, and says so in the second", async () => {
    await showRowsAsync(300);
    const second = TestBed.createComponent(SelectionHostComponent);
    second.componentInstance.source.set(new GatedVirtualListSource(300));
    second.autoDetectChanges();
    const secondHost = DomFixture.host(second);
    // A new fixture takes the one before it off the page.
    secondHost.before(host);
    await settleAsync();
    chosen().setBaseAndExtent(lineOf(".before"), 1, DomFixture.present(DomFixture.one(secondHost, ".after").firstChild), 2);
    await settleAsync();
    await restAsync();

    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
    await settleAsync();
    expect(notice()).toBeNull();
    expect(DomFixture.maybe(secondHost, ".nol-virtual-list-failure")?.textContent.trim()).toBe(failed);
  });

  it("copies the new text of a row that changed while it wasn't drawn", async () => {
    await selectAsync(5, 300);
    await restAsync();

    source.change(20, "changed 20");
    source.change(210, "changed 210");
    source.swap(120, "swapped 120");
    source.swap(200, "swapped 200");
    await settleAsync();
    await restAsync();

    expect(answerOf(copy())).toEqual(expected(5, 300,
      new Map<number, string>([[20, "changed 20"], [120, "swapped 120"], [200, "swapped 200"], [210, "changed 210"]])));
  });

  it("leaves out a row that is removed after its text was read, and reads nothing again", async () => {
    await selectAsync(5, 300);
    await restAsync();
    const before = source.reads.length;
    source.reportRemoved(100, 1);
    await settleAsync();

    expect(answerOf(copy())).toEqual(expected(5, 300, new Map<number, string>([[100, String.empty]])));
    expect(source.reads.slice(before)).not.toContain("100-150");
  });

  it("leaves a selection around a list with no rows to the page", async () => {
    await showRowsAsync(0);
    chosen().setBaseAndExtent(lineOf(".before"), 1, lineOf(".after"), 2);
    await settleAsync();

    expect(answerOf(copy())).toEqual(new CopyAnswer(false));
  });

  it("goes on reading while rows change, also one whose page is just being read, and reads only their pages again at its end", async () => {
    await selectAsync(5, 1_000);
    source.isHeld = true;
    copy();
    await settleAsync();
    const before = source.reads.length;
    for (let answered = 0; answered < 30 && !source.reads.includes("500-550"); answered++) {
      source.answerOne();
      await settleAsync();
    }
    expect(source.reads).toContain("500-550");

    source.change(420, "changed 420");
    source.change(510, "changed 510");
    source.letGo();
    await settleAsync();

    const later = source.reads.slice(before);
    expect(later.slice(-2)).toEqual(["400-450", "500-550"]);
    expect(later.slice(0, -2)).toEqual([...new Set<string>(later)]);
    expect(notice()).toBeNull();
    expect(answerOf(copy())).toEqual(expected(5, 1_000, new Map<number, string>([[420, "changed 420"], [510, "changed 510"]])));
  });

  // Removing a row moves the first row the list has loaded down there into the page before, which the list doesn't ask for itself.
  it("keeps the new text of a row the list had loaded that changes before its page is read", async () => {
    await selectAsync(5, 420);
    const first = Math.min(...source.reads.map(t => Number.parseInt(t, 10)).filter(t => t > 200));
    source.removeFirst(1);
    await settleAsync();
    const page = `${first - 50}-${first}`;
    expect(source.reads).not.toContain(page);

    source.isHeld = true;
    copy();
    source.change(first - 1, `changed ${first}`);
    await settleAsync();
    expect(source.reads).not.toContain(page);
    source.letGo();
    await settleAsync();

    expect(source.reads.filter(t => t === page).length).toBe(1);
    expect(notice()).toBeNull();
    expect(answerOf(copy())).toEqual(expected(5, 420, new Map<number, string>([[first, `changed ${first}`]])));
  });

  it("starts to read though a row changes all the time", async () => {
    await selectAsync(5, 1_000);
    for (let change = 0; change < 3; change++) {
      source.change(500, `changed ${change}`);
      time.advance(100);
    }
    await settleAsync();

    expect(source.reads).toContain("500-550");
  });

  it("holds the right rows of a selection made before the list drew the rows' new places", async () => {
    await scrollAsync(400);
    source.removeFirst(3);
    chosen().setBaseAndExtent(textOf(11), 1, textOf(15), 2);
    expect(answerOf(copy())).toEqual(new CopyAnswer(false));
    await settleAsync();

    await scrollAsync(60_000);

    expect(rowsDrawn().slice(0, 2)).toEqual([8, 12]);
  });

  it("copies nothing and says so when a selection starts in a row that was just removed", async () => {
    await scrollAsync(400);
    source.removeFirst(12);
    source.reportInserted(0, 1);
    chosen().setBaseAndExtent(textOf(11), 1, textOf(15), 2);

    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
    await settleAsync();
  });

  it.each([true, false])("copies nothing and says so once an end's row is removed among rows that aren't drawn (the first: %s)", async isFirst => {
    await selectAsync(5, 300);
    if (!isFirst)
      await scrollAsync(0);
    source.reportRemoved(isFirst ? 5 : 300, 1);
    await settleAsync();

    expect(answerOf(copy())).toEqual(new CopyAnswer(true));
    await settleAsync();
    expect(notice()).toBe(failed);
  });

  it("goes on from the row beside an end's removed row while the rows there are drawn", async () => {
    chosen().setBaseAndExtent(textOf(0), 1, textOf(5), 2);
    await settleAsync();
    source.reportRemoved(5, 1);
    source.reportRemoved(0, 1);
    await settleAsync();

    expect(answerOf(copy())).toEqual(new CopyAnswer(false));
    await scrollAsync(60_000);
    expect(rowsDrawn().slice(0, 2)).toEqual([0, 3]);
  });

  it("goes on from the shown row beside an end's removed row past the hidden rows between them", async () => {
    page.hidden = t => ["row 1", "row 2", "row 6", "row 7"].includes(t);
    await showRowsAsync(100);
    chosen().setBaseAndExtent(textOf(3), 1, textOf(5), 2);
    await settleAsync();
    source.reportRemoved(5, 1);
    source.reportRemoved(3, 1);
    await settleAsync();

    expect(rowsDrawn().slice(0, 3)).toEqual([0, 3, 6]);
    expect(answerOf(copy())).toEqual(new CopyAnswer(false));
  });

  it("goes on from the list's edges when only hidden rows lie between them and an end's removed row", async () => {
    page.hidden = t => ["row 0", "row 1", "row 6", "row 7"].includes(t);
    await showRowsAsync(8);
    chosen().setBaseAndExtent(textOf(2), 1, textOf(5), 2);
    await settleAsync();
    source.reportRemoved(5, 1);
    source.reportRemoved(2, 1);
    await settleAsync();

    expect(rowsDrawn()).toEqual([2, 3]);
    expect(answerOf(copy())).toEqual(new CopyAnswer(false));
  });

  it("leaves a copy alone that something in a row answered, one with no clipboard and one with nothing selected", async () => {
    await selectAsync(5, 300);
    await restAsync();
    const row = DomFixture.one(view, "[data-nol-row='5'] .message");
    row.addEventListener("copy", event => event.preventDefault(), { once: true });
    expect(answerOf(copy())).toEqual(new CopyAnswer(true));

    const bare = new ClipboardEvent("copy", { bubbles: true, cancelable: true });
    row.dispatchEvent(bare);
    expect(bare.defaultPrevented).toBe(false);

    chosen().removeAllRanges();
    expect(answerOf(copy(row))).toEqual(new CopyAnswer(false));
  });
});
