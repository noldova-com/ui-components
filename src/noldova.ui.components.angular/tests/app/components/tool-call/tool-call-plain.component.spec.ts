/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { LiveAnnouncer } from "@angular/cdk/a11y";
import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { ToolCallComponent } from "../../../../src/app/components/tool-call/tool-call.component";
import { ToolCallKind } from "../../../../src/app/enums/tool-call-kind";
import { ToolCallOutputState } from "../../../../src/app/enums/tool-call-output-state";
import { ToolCallStatus } from "../../../../src/app/enums/tool-call-status";
import type { IToolCallOptions } from "../../../../src/app/interfaces/i-tool-call-options";
import { ToolCall } from "../../../../src/app/models/tool-call";
import { ToolCallInput } from "../../../../src/app/models/tool-call-input";
import { ToolCallViews } from "../../../../src/app/models/tool-call-views";
import { ClipboardWriter } from "../../../../src/app/services/clipboard-writer";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import type { ClipboardWriterFixture } from "../../../../src/testing/services/clipboard-writer-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { HangLimitFixture } from "../../../fixtures/hang-limit.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

@Component({
  imports: [ToolCallComponent],
  template: `
    <div [style.width]="width()" [style.--nol-text-code]="codeSize()">
      <ol style="margin: 0; padding: 0 0 0 0.75rem; list-style: none">
        <li><nol-tool-call [call]="call()" [plain]="plain()" [dots]="dots()" [smallCode]="smallCode()" [(views)]="views" (cancel)="cancelled.push($event)">
          @if (hasAction()) { <button type="button" class="action" nolToolCallAction>Move</button> }
        </nol-tool-call></li>
      </ol>
    </div>
  `
})
class PlainCallHostComponent {
  public readonly call: WritableSignal<ToolCall> = signal(new ToolCall("call-1", "Run the tests", ToolCallKind.RunCommand, ToolCallStatus.Succeeded));
  public readonly views: WritableSignal<ToolCallViews> = signal(ToolCallViews.empty);
  public readonly plain: WritableSignal<boolean> = signal(true);
  public readonly hasAction: WritableSignal<boolean> = signal(true);
  public readonly dots: WritableSignal<boolean> = signal(true);
  public readonly smallCode: WritableSignal<boolean> = signal(false);
  public readonly codeSize: WritableSignal<string | null> = signal(null);
  public readonly width: WritableSignal<string> = signal("50rem");
  public readonly cancelled: ToolCall[] = [];
}

describe("ToolCallComponent, plain", () => {
  const long = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`).join("\n");
  let fixture: ComponentFixture<PlainCallHostComponent>;
  let host: PlainCallHostComponent;

  beforeEach(() => {
    AppearanceFixture.apply();
  });

  afterEach(() => {
    AppearanceFixture.reset();
  });

  function callOf(status: ToolCallStatus, options: IToolCallOptions = {}): ToolCall {
    return new ToolCall("call-1", "Run the tests", ToolCallKind.RunCommand, status, options);
  }

  function all(selector: string): readonly HTMLElement[] {
    return DomFixture.all(DomFixture.host(fixture), selector);
  }

  function find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), selector);
  }

  function description(toggle: HTMLElement): string {
    return DomFixture.one(document, `#${toggle.getAttribute("aria-describedby")}`).textContent;
  }

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the plain call", () => all(".nol-step-row, .nol-step-row-arrow, pre, dl")
      .map(t => `${t.className} ${t.getBoundingClientRect().left} ${t.getBoundingClientRect().height} ${t.scrollTop} ${t.tabIndex}`).join(), async () => {
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  async function renderAsync(call: ToolCall, isOpen: boolean = false): Promise<void> {
    fixture = TestBed.createComponent(PlainCallHostComponent);
    host = fixture.componentInstance;
    host.call.set(call);
    if (isOpen)
      host.views.set(ToolCallViews.empty.withExpanded(call, true));
    await settleAsync();
  }

  it("shows a done call as its icon, title and arrow, and names its state only for screen readers", async () => {
    await renderAsync(callOf(ToolCallStatus.Succeeded, { output: "ok", startedAt: new Date(0), endedAt: new Date(1200) }));

    const toggle = find(".nol-step-row-toggle");

    expect([find(".nol-step-row-icon").textContent, find(".nol-step-row-title").textContent]).toEqual(["terminal", "Run the tests"]);
    expect([all(".nol-tool-call-plain-state").length, all(".nol-tool-call-header").length, all(".nol-tool-call-duration").length, all("nol-spinner").length]).toEqual([0, 0, 0, 0]);
    expect(description(toggle)).toBe("Done");
    expect([getComputedStyle(find("nol-tool-call")).borderTopWidth, toggle.getAttribute("aria-expanded")]).toEqual(["0px", "false"]);
  });

  it("shows only Failed, Denied and Stopped on the row, and names every state for screen readers", async () => {
    const seen: string[] = [];
    await renderAsync(callOf(ToolCallStatus.Pending));

    for (const status of Object.values(ToolCallStatus)) {
      host.call.set(callOf(status));
      await settleAsync();
      seen.push(`${status}: ${all(".nol-tool-call-plain-state > :last-child").map(t => t.textContent).join()} / ${description(find(".nol-step-row-toggle"))}`);
    }

    expect(seen.toSorted()).toEqual([
      "AwaitingAnswer:  / Waiting for your answer",
      "AwaitingPermission:  / Waiting for permission",
      "Cancelled: Stopped / Stopped",
      "Denied: Denied / Denied",
      "Failed: Failed / Failed",
      "Pending:  / Queued",
      "Running:  / Running",
      "Succeeded:  / Done"
    ]);
  });

  it("shows and names no state of a call that says so, with no dot, and keeps its short error in the body", async () => {
    const child = new ToolCall("call-2", "Nested", ToolCallKind.Read, ToolCallStatus.Succeeded, { showsState: false });
    await renderAsync(callOf(ToolCallStatus.Pending, { showsState: false, children: [child] }), true);

    for (const status of Object.values(ToolCallStatus)) {
      host.call.set(callOf(status, { showsState: false, error: "exit 1", children: [child] }));
      await settleAsync();

      expect(all(".nol-step-row-toggle").map(t => t.getAttribute("aria-describedby"))).toEqual([null, null]);
      expect([all(".nol-tool-call-plain-state").length, all(".nol-tool-call-plain-description").length, all(".nol-step-row-dot").length]).toEqual([0, 0, 0]);
      expect(all(".nol-tool-call-error > :last-child").map(t => t.textContent)).toEqual(["exit 1"]);
    }
  });

  it("gives a call whose only content is its short error no arrow, and one with a long error an arrow", async () => {
    await renderAsync(callOf(ToolCallStatus.Failed, { error: "exit 1", outputState: ToolCallOutputState.None }));
    const tags = [find(".nol-step-row-toggle").tagName];
    const state = find(".nol-tool-call-plain-state > :last-child").textContent;

    host.call.set(callOf(ToolCallStatus.Failed, { error: "The server at example.com closed the connection early.", outputState: ToolCallOutputState.None }));
    await settleAsync();
    tags.push(find(".nol-step-row-toggle").tagName);

    expect(state).toBe("Failed, exit 1");
    expect(tags).toEqual(["SPAN", "BUTTON"]);
    expect(all(".nol-tool-call-error").length).toBe(1);
  });

  for (const width of ["12rem", "14rem", "18rem"])
    it(`wraps a long unbroken error within a row ${width} wide`, async () => {
      await renderAsync(callOf(ToolCallStatus.Failed, { error: "x".repeat(40), target: `src/${"deep/".repeat(12)}file.ts`, outputState: ToolCallOutputState.None }));

      host.width.set(width);
      await settleAsync();

      const right = find(".nol-step-row").getBoundingClientRect().right;
      const text = find(".nol-tool-call-plain-state > :last-child");
      expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth || text.offsetWidth);
      for (const part of [text, find(".nol-tool-call-target"), find(".nol-tool-call-plain-state")])
        expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right + 0.5);
      expect(text.getBoundingClientRect().height).toBeGreaterThan(Number.parseFloat(getComputedStyle(text).lineHeight) * 1.5);
    });

  it("names a state with a short error after it and a long one in the body", async () => {
    const shown: string[] = [];
    await renderAsync(callOf(ToolCallStatus.Failed, { error: "exit 1", output: "no" }));
    const errors = [all(".nol-tool-call-error").length];
    shown.push(find(".nol-tool-call-plain-state > :last-child").textContent);

    for (const status of [ToolCallStatus.Denied, ToolCallStatus.Cancelled]) {
      host.call.set(callOf(status));
      await settleAsync();
      shown.push(find(".nol-tool-call-plain-state > :last-child").textContent);
    }
    host.call.set(callOf(ToolCallStatus.Failed, { error: "The server at example.com closed the connection early." }));
    await settleAsync();
    shown.push(find(".nol-tool-call-plain-state > :last-child").textContent);
    errors.push(all(".nol-tool-call-error").length);

    expect(shown).toEqual(["Failed, exit 1", "Denied", "Stopped", "Failed"]);
    expect(errors).toEqual([0, 1]);
  });

  it("shows a short output whole, outside the Tab order, on a filled surface without a border line", async () => {
    await renderAsync(callOf(ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode("npm test"), output: "one\ntwo" }), true);

    const output = find(".nol-tool-call-output");
    const style = getComputedStyle(output);

    expect([output.scrollHeight, output.tabIndex, output.getAttribute("role")]).toEqual([output.clientHeight, -1, null]);
    expect([style.borderLeftWidth, style.borderTopColor, style.backgroundColor]).toEqual(["0px", "rgba(0, 0, 0, 0)", getComputedStyle(find(".nol-tool-call-code")).backgroundColor]);
    expect(output.getBoundingClientRect().left).toBeCloseTo(find(".nol-step-row-title").getBoundingClientRect().left, 0);
    expect(all(".nol-tool-call-more").length).toBe(0);
  });

  for (const mode of AppearanceFixture.modes)
    for (const plain of [true, false])
      it(`draws output with ANSI colors on the background of its input and of an output without any, each color at least 4.5:1 on it, in a ${plain ? "plain" : "framed"} call in ${mode}`, async () => {
        AppearanceFixture.apply(DefaultTheme.theme, mode);
        const escape = "\u001b";
        const codes = [30, 90].flatMap(t => Array.from({ length: 8 }, (_, index) => t + index));
        const colored = `none\n${codes.map(t => `${escape}[${t}m${t}${escape}[0m`).join("\n")}\n${escape}[7minverse${escape}[0m`;
        const input = ToolCallInput.fromCode("npm test");
        const backgroundOf = (selector: string): string => getComputedStyle(find(selector)).backgroundColor;
        await renderAsync(callOf(ToolCallStatus.Succeeded, { input, output: "one\ntwo" }), true);
        host.plain.set(plain);
        await settleAsync();
        const uncolored = backgroundOf(".nol-tool-call-output");
        host.call.set(callOf(ToolCallStatus.Succeeded, { input, output: colored }));
        await settleAsync();
        const output = find(".nol-tool-call-output");
        const runs = (): HTMLElement[] => [...output.querySelectorAll<HTMLElement>("span")].filter(t => /^\d+$/u.test(t.textContent));
        await DomChangeFixture.untilAsync(() => {
          fixture.detectChanges();
          expect(runs().length).toBeGreaterThan(0);
          expect(runs().filter(t => t.getAttribute("style")?.includes("var(") ?? false)).toEqual([]);
        });
        const selected = getComputedStyle(output, "::selection");

        expect([backgroundOf(".nol-tool-call-output"), backgroundOf(".nol-tool-call-code")]).toEqual([uncolored, uncolored]);
        expect(uncolored).toBe(AppearanceFixture.readColor(DefaultTheme.theme, mode, "code"));
        expect(runs().filter(t => AppearanceFixture.contrast(getComputedStyle(t).color, uncolored) < 4.5).map(t => t.textContent)).toEqual([]);
        expect(AppearanceFixture.contrast(getComputedStyle(output).color, uncolored)).toBeGreaterThanOrEqual(4.5);
        expect(AppearanceFixture.contrast(selected.color, selected.backgroundColor)).toBeGreaterThanOrEqual(4.5);
      });

  for (const size of [12, 18])
    it(`shows ten lines of a long output at a panel size of ${size}, then scrolls from its start`, async () => {
      AppearanceFixture.apply(undefined, undefined, size);
      await renderAsync(callOf(ToolCallStatus.Succeeded, { output: long }), true);

      const output = find(".nol-tool-call-output");

      expect(output.clientHeight / Number.parseFloat(getComputedStyle(output).lineHeight)).toBeCloseTo(10, 0);
      expect([output.scrollTop, output.tabIndex, output.getAttribute("role"), output.getAttribute("aria-label")]).toEqual([0, 0, "region", "Output"]);
      expect(output.textContent).toBe(long);
    });

  for (const size of [12, 24])
    it(`shows input and output one step smaller when asked to, still ten lines high, nested calls too, at a code size of ${size}px`, async () => {
      const nested = new ToolCall("call-2", "Read", ToolCallKind.Read, ToolCallStatus.Succeeded, { output: long });
      const call = callOf(ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode(long), output: long, children: [nested] });
      await renderAsync(call, true);
      host.views.update(t => t.withExpanded(nested, true));
      host.codeSize.set(`${size}px`);
      await settleAsync();
      const sizes = (): readonly number[] => all("pre").map(t => Number.parseFloat(getComputedStyle(t).fontSize));
      const before = sizes();

      host.smallCode.set(true);
      await settleAsync();

      expect(before).toEqual([size, size, size]);
      for (const area of all("pre")) {
        const style = getComputedStyle(area);
        expect(Number.parseFloat(style.fontSize)).toBeCloseTo(size * 11 / 12, 3);
        expect(Number.parseFloat(style.lineHeight)).toBeCloseTo(size * 11 / 12 * 1.45, 2);
        expect(area.clientHeight / Number.parseFloat(style.lineHeight)).toBeCloseTo(10, 0);
      }
    });

  it("counts wrapped lines, so one very long line scrolls too", async () => {
    await renderAsync(callOf(ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode("word ".repeat(1200)), output: "word ".repeat(1200) }), true);

    expect([find(".nol-tool-call-code").tabIndex, find(".nol-tool-call-output").tabIndex]).toEqual([0, 0]);
  });

  it("opens a failed output at its end, each time it opens", async () => {
    await renderAsync(callOf(ToolCallStatus.Failed, { output: long }));
    const end = (): number => find(".nol-tool-call-output").scrollHeight - find(".nol-tool-call-output").clientHeight - find(".nol-tool-call-output").scrollTop;
    const first = end();

    find(".nol-step-row-toggle").click();
    await settleAsync();
    const closed = all(".nol-tool-call-output").length;
    find(".nol-step-row-toggle").click();
    await settleAsync();

    expect([first, closed, end()].map(t => Math.round(t))).toEqual([0, 0, 0]);
    expect(find(".nol-tool-call-output").scrollTop).toBeGreaterThan(0);
  });

  it("follows a running output's end and stays there when the call ends", async () => {
    await renderAsync(callOf(ToolCallStatus.Running, { output: long }), true);
    const output = find(".nol-tool-call-output");
    const before = output.scrollTop;

    host.call.set(callOf(ToolCallStatus.Running, { output: `${long}\n${long}` }));
    await settleAsync();
    const grown = output.scrollTop;
    host.call.set(callOf(ToolCallStatus.Succeeded, { output: `${long}\n${long}` }));
    await settleAsync();

    expect(before).toBeGreaterThan(0);
    expect(grown).toBeGreaterThan(before);
    expect(output.scrollTop).toBe(grown);
  });

  it("copies the whole output", async () => {
    await renderAsync(callOf(ToolCallStatus.Succeeded, { output: long }), true);
    const clipboard = TestBed.inject(ClipboardWriter) as ClipboardWriterFixture;

    find(".nol-tool-call-copy").click();
    await settleAsync();

    expect(clipboard.texts).toEqual([long]);
  });

  it("marks a running call with one dot, which an open nested running call takes, and none where its owner marks it", async () => {
    const child = new ToolCall("call-2", "Nested", ToolCallKind.Read, ToolCallStatus.Running);
    await renderAsync(callOf(ToolCallStatus.Running, { children: [child] }));
    const closed = all(".nol-step-row-dot").map(t => t.closest("nol-tool-call")?.querySelector(".nol-step-row-title")?.textContent);

    find(".nol-step-row-toggle").click();
    await settleAsync();
    const open = all(".nol-step-row-dot").map(t => t.closest("nol-tool-call")?.querySelector(".nol-step-row-title")?.textContent);
    host.dots.set(false);
    await settleAsync();

    expect([closed, open, all(".nol-step-row-dot").length]).toEqual([["Run the tests"], ["Nested"], 0]);
  });

  it("leaves a running call's dot only to a shown nested running call that shows its state, at any depth", async () => {
    const nested = (id: string, showsState: boolean, status: ToolCallStatus = ToolCallStatus.Running, children: readonly ToolCall[] = []): ToolCall =>
      new ToolCall(id, id, ToolCallKind.Read, status, { showsState, children });
    const dots = (): readonly (string | null | undefined)[] => all(".nol-step-row-dot")
      .map(t => t.closest("nol-tool-call")?.querySelector(".nol-step-row-title")?.firstChild?.textContent);
    const openAsync = async (children: readonly ToolCall[], open: readonly ToolCall[] = []): Promise<readonly (string | null | undefined)[]> => {
      const call = callOf(ToolCallStatus.Running, { children });
      host.call.set(call);
      host.views.set([call, ...open].reduce((views, t) => views.withExpanded(t, true), ToolCallViews.empty));
      await settleAsync();
      return dots();
    };
    await renderAsync(callOf(ToolCallStatus.Running));
    const inner = nested("inner", true);
    const holder = nested("holder", false, ToolCallStatus.Running, [inner]);
    const hiddenHolder = nested("holder", false, ToolCallStatus.Running, [nested("inner", false)]);
    const shownHolder = nested("holder", true, ToolCallStatus.Running, [nested("inner", false)]);

    expect(await openAsync([nested("a", false), nested("b", false)])).toEqual(["Run the tests"]);
    expect(await openAsync([nested("a", false), nested("b", true, ToolCallStatus.Succeeded)])).toEqual(["Run the tests"]);
    expect(await openAsync([nested("a", false), nested("b", true)])).toEqual(["b"]);
    expect(await openAsync([nested("a", false), nested("b", false)])).toEqual(["Run the tests"]);
    expect(await openAsync([holder])).toEqual(["Run the tests"]);
    expect(await openAsync([holder], [holder])).toEqual(["inner"]);
    expect(await openAsync([hiddenHolder], [hiddenHolder])).toEqual(["Run the tests"]);
    expect(await openAsync([shownHolder], [shownHolder])).toEqual(["holder"]);

    expect(await openAsync([...Array.from({ length: 20 }, (_, index) => nested(`hidden-${index}`, false)), nested("later", true)])).toEqual(["Run the tests"]);
    find(".nol-tool-call-more").click();
    await settleAsync();
    expect(dots()).toEqual(["later"]);
    host.dots.set(false);
    await settleAsync();
    expect(dots()).toEqual([]);
  });

  it("keeps the owner's action and Cancel after the arrow", async () => {
    const call = callOf(ToolCallStatus.Running, { canCancel: true });
    await renderAsync(call);
    const arrow = find(".nol-step-row-arrow").getBoundingClientRect().right;

    find(".nol-tool-call-cancel").click();

    expect(find(".action").getBoundingClientRect().left).toBeGreaterThan(arrow);
    expect(find(".nol-tool-call-cancel").getBoundingClientRect().left).toBeGreaterThan(find(".action").getBoundingClientRect().right);
    expect(host.cancelled).toEqual([call]);
  });

  it("settles at every width, with nothing to open and an action after its title", async () => {
    await renderAsync(callOf(ToolCallStatus.Denied, { outputState: ToolCallOutputState.None }));
    const tags = new Set<string>();

    for (let width = 8; width <= 24; width += 0.25) {
      host.width.set(`${width}rem`);
      await settleAsync();
      tags.add(find(".nol-step-row-toggle").tagName);
    }

    expect([...tags]).toContain("SPAN");
  });

  it("gives a call with nothing to open and nothing after its title the whole line, and an arrow once its title is cut", async () => {
    await renderAsync(new ToolCall("call-1", "Read the release notes of the last version", ToolCallKind.Read, ToolCallStatus.Succeeded, { outputState: ToolCallOutputState.None }));
    host.hasAction.set(false);
    const cut: string[] = [];
    const tags = new Set<string>();

    for (let width = 10; width <= 26; width += 0.25) {
      host.width.set(`${width}rem`);
      await settleAsync();
      const title = find(".nol-step-row-title");
      const tag = find(".nol-step-row-toggle").tagName;
      tags.add(tag);
      if (tag === "SPAN" && title.scrollWidth > title.clientWidth)
        cut.push(`${width}rem`);
    }

    expect(cut).toEqual([]);
    expect([...tags]).toEqual(["BUTTON", "SPAN"]);
    expect(find(".nol-step-row").getBoundingClientRect().height).toBe(24);
  });

  it("describes a nested call with its state, its depth where the indent doesn't show it, and how many calls it has", async () => {
    const deepest = new ToolCall("call-3", "Deeper", ToolCallKind.Read, ToolCallStatus.Running);
    const child = new ToolCall("call-2", "Nested", ToolCallKind.Read, ToolCallStatus.Cancelled, { children: [deepest] });
    const call = callOf(ToolCallStatus.Running, { children: [child, new ToolCall("call-4", "Other", ToolCallKind.Read, ToolCallStatus.Succeeded)] });
    await renderAsync(call, true);
    host.views.update(t => t.withExpanded(child, true));
    await settleAsync();

    expect(all(".nol-step-row-toggle").map(t => description(t))).toEqual(["Running, 2 nested calls", "Stopped, 1 nested call", "Running, Depth 2", "Done"]);
  });

  it("opens and closes with Enter and Space", async () => {
    await renderAsync(callOf(ToolCallStatus.Succeeded, { output: "ok" }));
    const states: (string | null)[] = [];
    find(".nol-step-row-toggle").focus();

    for (const key of ["{Enter}", " ", " ", "{Enter}"]) {
      await userEvent.keyboard(key);
      await settleAsync();
      states.push(`${find(".nol-step-row-toggle").getAttribute("aria-expanded")} ${all(".nol-tool-call-output").length}`);
    }

    expect(states).toEqual(["true 1", "false 0", "true 1", "false 0"]);
  });

  it("takes a scrolling input out of the Tab order when the call becomes a card", async () => {
    await renderAsync(callOf(ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode(long), output: long }), true);
    const plain = [find(".nol-tool-call-code").tabIndex, find(".nol-tool-call-code").getAttribute("role")];

    host.plain.set(false);
    await settleAsync();

    expect(plain).toEqual([0, "region"]);
    expect([find(".nol-tool-call-code").tabIndex, find(".nol-tool-call-code").getAttribute("role")]).toEqual([-1, null]);
  });

  for (const plain of [true, false])
    it(`announces a stopped call with the word its ${plain ? "row" : "card"} shows`, async () => {
      const announced: string[] = [];
      vi.spyOn(TestBed.inject(LiveAnnouncer), "announce").mockImplementation(message => {
        announced.push(String(message));
        return Promise.resolve();
      });
      await renderAsync(callOf(ToolCallStatus.Running));
      host.plain.set(plain);
      await settleAsync();

      host.call.set(callOf(ToolCallStatus.Cancelled));
      await vi.waitFor(() => expect(announced).toEqual([plain ? "Run the tests: Stopped" : "Run the tests: Cancelled"]), HangLimitFixture.wait);
    });

  it("lines nested calls up with their call's title, and deeper ones with those", async () => {
    const deepest = new ToolCall("call-3", "Deeper", ToolCallKind.Read, ToolCallStatus.Succeeded, { output: "x" });
    const child = new ToolCall("call-2", "Nested", ToolCallKind.Read, ToolCallStatus.Succeeded, { children: [deepest] });
    const call = callOf(ToolCallStatus.Succeeded, { children: [child] });
    await renderAsync(call, true);
    host.views.update(t => t.withExpanded(child, true));
    await settleAsync();

    const titles = all(".nol-step-row-title").map(t => Math.round(t.getBoundingClientRect().left));
    const icons = all(".nol-step-row-icon").map(t => Math.round(t.getBoundingClientRect().left));
    const tops = all(".nol-step-row-arrow").map((t, index) => Math.abs(t.getBoundingClientRect().top - DomFixture.at(all(".nol-step-row-title"), index).getBoundingClientRect().top) < 3);

    expect(icons.slice(1)).toEqual([titles[0], titles[0]]);
    expect(tops).toEqual([true, true, true]);
  });
});
