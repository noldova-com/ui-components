/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { ToolCallComponent } from "../../../../src/app/components/tool-call/tool-call.component";
import { ToolCallKind } from "../../../../src/app/enums/tool-call-kind";
import { ToolCallOutputState } from "../../../../src/app/enums/tool-call-output-state";
import { ToolCallStatus } from "../../../../src/app/enums/tool-call-status";
import type { IToolCallOptions } from "../../../../src/app/interfaces/i-tool-call-options";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { ToolCall } from "../../../../src/app/models/tool-call";
import { ToolCallViews } from "../../../../src/app/models/tool-call-views";
import { ClipboardWriter } from "../../../../src/app/services/clipboard-writer";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import type { ClipboardWriterFixture } from "../../../../src/testing/services/clipboard-writer-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

@Component({
  imports: [ToolCallComponent],
  template: `
    <div style="width: 30rem">
      <nol-tool-call [call]="call()" [quiet]="look() === 'quiet'" [plain]="look() === 'plain'" [(views)]="views" (outputRequest)="requested.push($event)" />
      <button type="button" class="after">After</button>
    </div>
  `
})
class PreviewHostComponent {
  public readonly call: WritableSignal<ToolCall> = signal(new ToolCall("call-1", "Read the log", ToolCallKind.Read, ToolCallStatus.Succeeded));
  public readonly views: WritableSignal<ToolCallViews> = signal(ToolCallViews.empty);
  public readonly look: WritableSignal<string> = signal("card");
  public readonly requested: ToolCall[] = [];
}

describe("ToolCallComponent, with the start of its output", () => {
  let fixture: ComponentFixture<PreviewHostComponent>;
  let host: PreviewHostComponent;
  let time: TestTimeSource;

  beforeEach(() => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    AppearanceFixture.apply();
  });

  afterEach(() => AppearanceFixture.reset());

  const linesOf = (count: number): string => Array.from({ length: count }, (_, index) => `line ${index + 1}`).join("\n");
  const callOf = (options: IToolCallOptions, status: ToolCallStatus = ToolCallStatus.Succeeded): ToolCall => new ToolCall("call-1", "Read the log", ToolCallKind.Read, status, options);
  const startOf = (count: number, outputState: ToolCallOutputState = ToolCallOutputState.Idle, status: ToolCallStatus = ToolCallStatus.Succeeded): ToolCall =>
    callOf({ output: linesOf(count), hasMoreOutput: true, outputState }, status);
  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const maybe = (selector: string): HTMLElement | null => DomFixture.maybe(DomFixture.host(fixture), selector);
  const output = (): HTMLElement => find(".nol-tool-call-output");
  const toggle = (): HTMLElement => find("[aria-expanded]");
  const more = (): HTMLElement => find(".nol-tool-call-more");
  const copy = (): HTMLElement => find(".nol-tool-call-result .nol-tool-call-copy");
  const lineCount = (): number => output().textContent.split("\n").length;
  // The part under the output, whichever state it is in.
  const rest = (): HTMLElement => DomFixture.at(DomFixture.all(DomFixture.host(fixture), ".nol-tool-call-result > :is(.nol-tool-call-more, .nol-tool-call-loading, .nol-tool-call-load-failed)"), 0);

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the call's output", () => {
      const area = maybe(".nol-tool-call-output");
      return area === null ? "" : `${area.scrollTop} ${area.scrollHeight} ${area.clientHeight} ${area.tabIndex}`;
    }, async () => {
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  async function renderAsync(call: ToolCall, look: string = "card"): Promise<void> {
    fixture = TestBed.createComponent(PreviewHostComponent);
    host = fixture.componentInstance;
    host.look.set(look);
    host.call.set(call);
    host.views.set(ToolCallViews.empty.withExpanded(call, true));
    await settleAsync();
  }

  async function showAsync(call: ToolCall): Promise<void> {
    host.call.set(call);
    await settleAsync();
  }

  async function passAsync(milliseconds: number): Promise<void> {
    time.advance(milliseconds);
    await settleAsync();
  }

  async function pressAsync(element: HTMLElement): Promise<void> {
    element.click();
    await settleAsync();
  }

  it("shows the start's first lines with Show full output alone, and asks for nothing yet", async () => {
    await renderAsync(startOf(30));

    expect([output().textContent, more().textContent, DomFixture.all(DomFixture.host(fixture), ".nol-tool-call-more").length]).toEqual([linesOf(10), "Show full output", 1]);
    expect(host.requested).toEqual([]);
  });

  it("shows the whole start and moves the focus there when Show full output asks for the rest", async () => {
    const call = startOf(30);
    await renderAsync(call);
    await pressAsync(more());

    expect([lineCount(), document.activeElement === output(), output().scrollTop]).toEqual([30, true, 0]);
    expect(host.requested).toEqual([call]);
  });

  it("grows in the reader's place, part by part, while the rest loads, and ends as any whole output", async () => {
    await renderAsync(startOf(30));
    await pressAsync(more());
    await showAsync(startOf(30, ToolCallOutputState.Loading));
    output().scrollTop = 60;
    await settleAsync();
    const first = [lineCount(), output().scrollTop];
    await showAsync(startOf(50, ToolCallOutputState.Loading));
    const second = [lineCount(), output().scrollTop];
    await showAsync(callOf({ output: linesOf(80) }));

    expect([first, second]).toEqual([[30, 60], [50, 60]]);
    expect([lineCount(), output().scrollTop, maybe(".nol-tool-call-more"), maybe(".nol-tool-call-loading")]).toEqual([80, 60, null, null]);
    expect(document.activeElement).toBe(output());
  });

  it("leaves the button's row empty while the rest loads, and shows a spinner alone, named for screen readers, once nothing has come for a second", async () => {
    await renderAsync(startOf(30, ToolCallOutputState.Loading));
    await passAsync(999);
    const early = [maybe(".nol-tool-call-more"), rest().childElementCount, rest().textContent.trim()];
    await passAsync(1);
    const spinner = DomFixture.one(rest(), "nol-spinner");

    expect(early).toEqual([null, 0, ""]);
    expect([rest().childElementCount, spinner.getAttribute("role"), rest().textContent.trim()]).toEqual([1, "status", "Loading full output"]);
    expect(DomFixture.one(spinner, ".nol-spinner-label").getBoundingClientRect().width).toBe(1);
  });

  for (const look of ["card", "quiet", "plain"])
    it(`shows a spinner alone, named for screen readers, once output it holds nothing of has loaded for a second, in a row as high as before and as its failure's, in the ${look} look`, async () => {
      await renderAsync(callOf({ outputState: ToolCallOutputState.Loading }), look);
      await passAsync(999);
      const early = [rest().childElementCount, rest().textContent.trim()];
      const { height } = rest().getBoundingClientRect();
      await passAsync(1);
      const late = [rest().childElementCount, DomFixture.one(rest(), "nol-spinner[role=status]").textContent.trim(), DomFixture.one(rest(), ".nol-spinner-label").getBoundingClientRect().width];
      const heights = [rest().getBoundingClientRect().height];
      await showAsync(callOf({ outputState: ToolCallOutputState.Failed }));
      heights.push(rest().getBoundingClientRect().height);

      expect([early, late, heights]).toEqual([[0, ""], [1, "Loading output", 1], [height, height]]);
    });

  it("waits a second again after each part that comes in time, then keeps the spinner until the rest has ended", async () => {
    await renderAsync(startOf(30, ToolCallOutputState.Loading));
    await passAsync(900);
    await showAsync(startOf(40, ToolCallOutputState.Loading));
    await passAsync(900);
    const inTime = maybe("nol-spinner");
    await passAsync(100);
    const late = maybe("nol-spinner");
    await showAsync(startOf(50, ToolCallOutputState.Loading));
    const next = maybe("nol-spinner");
    await showAsync(startOf(50, ToolCallOutputState.Failed));
    await showAsync(startOf(50, ToolCallOutputState.Loading));

    expect([inTime, late === null, next === late, maybe("nol-spinner")]).toEqual([null, false, true, null]);
  });

  it("waits no longer for a call that is bound again with nothing new in it", async () => {
    await renderAsync(startOf(30, ToolCallOutputState.Loading));
    await passAsync(900);
    await showAsync(startOf(30, ToolCallOutputState.Loading));
    await passAsync(100);

    expect(maybe("nol-spinner")).not.toBeNull();
  });

  it("starts no wait for a call that loads nothing, and ends one that is gone", async () => {
    await renderAsync(startOf(30));
    const idle = time.timerCount;
    await showAsync(startOf(30, ToolCallOutputState.Loading));
    const loading = time.timerCount;
    fixture.destroy();

    expect([idle, loading, time.timerCount]).toEqual([0, 1, 0]);
  });

  it("keeps what it has when the rest couldn't load, and Retry asks for it again", async () => {
    const call = startOf(50, ToolCallOutputState.Failed);
    await renderAsync(call);
    const failed = [lineCount(), find(".nol-tool-call-load-failed span").textContent, more().textContent];
    await pressAsync(more());

    expect([failed, lineCount()]).toEqual([[10, "The full output couldn't load.", "Retry"], 50]);
    expect(host.requested).toEqual([call]);
  });

  it("holds back the lines of whole output that Retry brought, as of any other", async () => {
    await renderAsync(callOf({ outputState: ToolCallOutputState.Failed }));
    await pressAsync(more());
    await showAsync(callOf({ output: linesOf(30) }));

    expect([lineCount(), more().textContent]).toEqual([10, "Show all 30 lines"]);
  });

  for (const look of ["card", "quiet", "plain"])
    it(`stands Show full output, its loading and its failure under the output, equally high, in the ${look} look`, async () => {
      await renderAsync(startOf(30), look);
      host.views.update(t => t.withAllLines(host.call()));
      const shown: string[] = [];
      const gaps: number[] = [];
      for (const state of [ToolCallOutputState.Idle, ToolCallOutputState.Loading, ToolCallOutputState.Failed]) {
        await showAsync(startOf(30, state));
        const area = output().getBoundingClientRect();
        const row = rest().getBoundingClientRect();
        gaps.push(row.top - area.bottom);
        if (state === ToolCallOutputState.Loading) {
          await passAsync(1000);
          expect(rest().getBoundingClientRect().height).toBe(row.height);
        }
        shown.push(`${row.height.toFixed(1)} high in a call ${find("nol-tool-call").getBoundingClientRect().height.toFixed(1)} high`);
        expect(row.left).toBeGreaterThanOrEqual(area.left - 4.5);
        expect(row.right).toBeLessThanOrEqual(area.right + 0.5);
      }

      expect(new Set(shown).size).toBe(1);
      expect(Math.min(...gaps)).toBeGreaterThan(0);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.1);
    });

  it("copies what it has under a name that says so, and the whole output under its usual name", async () => {
    await renderAsync(startOf(30));
    const early = copy().getAttribute("aria-label");
    await pressAsync(copy());
    const { texts } = TestBed.inject(ClipboardWriter) as ClipboardWriterFixture;
    const copied = [...texts];
    fixture.destroy();
    await renderAsync(callOf({ output: linesOf(80) }));

    expect([early, copied, copy().getAttribute("aria-label")]).toEqual(["Copy this part", [linesOf(30)], "Copy output"]);
  });

  for (const look of ["quiet", "plain"])
    it(`opens an ended call's start at its first line in the ${look} look and stays there as the rest comes, and a running one's at its end`, async () => {
      await renderAsync(startOf(60, ToolCallOutputState.Idle, ToolCallStatus.Failed), look);
      const opened = output().scrollTop;
      await showAsync(startOf(70, ToolCallOutputState.Loading, ToolCallStatus.Failed));
      const loading = output().scrollTop;
      await showAsync(callOf({ output: linesOf(80) }, ToolCallStatus.Failed));
      const whole = output().scrollTop;
      fixture.destroy();
      await renderAsync(startOf(60, ToolCallOutputState.Idle, ToolCallStatus.Running), look);

      expect([opened, loading, whole]).toEqual([0, 0, 0]);
      expect(output().scrollTop).toBeGreaterThan(0);
      expect(output().scrollHeight - output().clientHeight - output().scrollTop).toBeLessThan(1);
    });

  it("keeps the focus in the call when Show full output goes and the output is too short to scroll", async () => {
    await renderAsync(startOf(2), "plain");
    more().focus();
    await userEvent.keyboard("{Enter}");
    await showAsync(startOf(2, ToolCallOutputState.Loading));

    expect([host.requested.length, output().tabIndex, document.activeElement === toggle()]).toEqual([1, -1, true]);
  });

  it("leaves the focus alone when Show full output is pressed without it and the output is too short to scroll", async () => {
    await renderAsync(startOf(2), "plain");
    find(".after").focus();
    await pressAsync(more());

    expect([host.requested.length, document.activeElement === find(".after")]).toEqual([1, true]);
  });

  it("offers Show full output for a start with no line yet, and leaves its row while it loads", async () => {
    await renderAsync(callOf({ output: "", hasMoreOutput: true }));
    const idle = [maybe(".nol-tool-call-output"), more().textContent];
    await showAsync(callOf({ output: "", hasMoreOutput: true, outputState: ToolCallOutputState.Loading }));

    expect([idle, maybe(".nol-tool-call-more"), rest().getBoundingClientRect().height]).toEqual([[null, "Show full output"], null, 24]);
  });

  for (const [look, status] of [["quiet", ToolCallStatus.Succeeded], ["quiet", ToolCallStatus.Failed], ["plain", ToolCallStatus.Failed]] as const)
    it(`follows a running call's start to the last line of the whole output it ends with, in the ${look} look, ${status}`, async () => {
      await renderAsync(startOf(60, ToolCallOutputState.Idle, ToolCallStatus.Running), look);
      await showAsync(callOf({ output: linesOf(80) }, status));

      expect(output().scrollTop).toBeGreaterThan(0);
      expect(output().scrollHeight - output().clientHeight - output().scrollTop).toBeLessThan(1);
    });

  it("tells its row that it resizes at once while lines are held back, and later, once new output or the failure is drawn, when it shows them all", async () => {
    let answers = 0;
    await renderAsync(startOf(30));
    find("nol-tool-call").addEventListener("nol-row-answered", () => answers++);
    const cut = more().getAttribute("data-nol-resizes-row");
    await pressAsync(more());
    const asked = more().getAttribute("data-nol-resizes-row");
    await showAsync(startOf(30, ToolCallOutputState.Loading));
    const early = answers;
    await showAsync(startOf(30));
    await pressAsync(more());
    await showAsync(startOf(30, ToolCallOutputState.Loading));
    const loading = answers;
    await showAsync(startOf(40, ToolCallOutputState.Loading));
    const part = answers;
    await showAsync(startOf(40, ToolCallOutputState.Failed));
    await pressAsync(more());
    await showAsync(startOf(40, ToolCallOutputState.Loading));
    const retried = answers;
    await showAsync(startOf(40, ToolCallOutputState.Failed));

    expect([cut, asked, early, loading, part, retried, answers]).toEqual(["", "later", 0, 0, 1, 1, 2]);
  });

  it("shows output that is whole but still marked as loading without a word about it", async () => {
    await renderAsync(callOf({ output: linesOf(12), outputState: ToolCallOutputState.Loading }));

    expect([maybe(".nol-tool-call-loading"), more().textContent]).toEqual([null, "Show all 12 lines"]);
  });
});
