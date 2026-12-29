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
import { page, userEvent } from "vitest/browser";

import { ToolCallComponent } from "../../../../src/app/components/tool-call/tool-call.component";
import { TooltipDirective } from "../../../../src/app/components/tooltip/tooltip.directive";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { ToolCallKind } from "../../../../src/app/enums/tool-call-kind";
import { ToolCallOutputState } from "../../../../src/app/enums/tool-call-output-state";
import { ToolCallStatus } from "../../../../src/app/enums/tool-call-status";
import type { IToolCallOptions } from "../../../../src/app/interfaces/i-tool-call-options";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { ToolCall } from "../../../../src/app/models/tool-call";
import { ToolCallInput } from "../../../../src/app/models/tool-call-input";
import { ToolCallViews } from "../../../../src/app/models/tool-call-views";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

@Component({
  imports: [ToolCallComponent],
  template: `
    <div class="panel" style="padding: 1rem; overflow: auto" [style.width]="width()" [style.height]="height()">
      @for (call of calls(); track call.id) {
        <nol-tool-call [call]="call" [quiet]="true" [inputLines]="inputLines()" [outputLines]="16" [plain]="plain()" [compact]="true" [(views)]="views" (cancel)="cancelled.push($event)" />
      }
      <button type="button" class="after">After</button>
    </div>
  `
})
class QuietCallsHostComponent {
  public readonly calls: WritableSignal<readonly ToolCall[]> = signal([]);
  public readonly views: WritableSignal<ToolCallViews> = signal(ToolCallViews.empty);
  public readonly plain: WritableSignal<boolean> = signal(false);
  public readonly inputLines: WritableSignal<number | null> = signal(8);
  public readonly width: WritableSignal<string> = signal("22.5rem");
  public readonly height: WritableSignal<string> = signal("auto");
  public readonly cancelled: ToolCall[] = [];
}

describe("ToolCallComponent, quiet", () => {
  const start = new Date(0);
  const end = new Date(125_000);
  const long = Array.from({ length: 60 }, (_, index) => `line ${index + 1}`).join("\n");
  const clear = "rgba(0, 0, 0, 0)";
  let fixture: ComponentFixture<QuietCallsHostComponent>;
  let host: QuietCallsHostComponent;

  beforeEach(() => {
    AppearanceFixture.apply();
  });

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  const callOf = (id: string, status: ToolCallStatus, options: IToolCallOptions = {}): ToolCall => new ToolCall(id, `Run ${id}`, ToolCallKind.RunCommand, status, options);
  const all = (selector: string): readonly HTMLElement[] => DomFixture.all(DomFixture.host(fixture), selector);
  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const box = (element: Element): DOMRect => element.getBoundingClientRect();
  const surfaceOf = (index: number): CSSStyleDeclaration => getComputedStyle(DomFixture.at(all("nol-tool-call"), index), "::before");
  const toggleOf = (index: number): HTMLElement => DomFixture.at(all(".nol-tool-call-quiet-toggle"), index);

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the quiet calls", () => all("nol-tool-call, .nol-tool-call-code, .nol-tool-call-output")
      .map(t => `${t.className} ${box(t).height} ${t.scrollTop} ${t.tabIndex}`).join(), async () => {
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  async function renderAsync(calls: readonly ToolCall[], open: readonly ToolCall[] = []): Promise<void> {
    fixture = TestBed.createComponent(QuietCallsHostComponent);
    host = fixture.componentInstance;
    host.calls.set(calls);
    host.views.set(open.reduce((views, t) => views.withExpanded(t, true), ToolCallViews.empty));
    await settleAsync();
  }

  it("shows each state's sign at the end, names it in the toggle's name with the title and the time, and shows no turning circle", async () => {
    await renderAsync(Object.values(ToolCallStatus).map(t => callOf(t, t, { startedAt: start, ...t === ToolCallStatus.Running ? {} : { endedAt: end },
      ...t === ToolCallStatus.Failed ? { error: "exit 1", output: "no" } : {} })));

    const rows = all(".nol-tool-call-quiet-header").map(t => {
      const name = DomFixture.one(t, ".nol-tool-call-quiet-toggle").textContent.replace("chevron_right", "").replace(/\s+/gu, " ").trim();
      return `${DomFixture.maybe(t, ".nol-tool-call-quiet-sign")?.textContent ?? "none"}: ${name}`;
    });

    expect(rows.filter(t => !t.includes("Running")).toSorted()).toEqual([
      "block: Run Denied, Denied, 2m 05s",
      "check_circle: Run Succeeded, Worked, 2m 05s",
      "do_not_disturb_on: Run Cancelled, Stopped, 2m 05s",
      "error: Run Failed, Failed, exit 1, 2m 05s",
      "help: Run AwaitingAnswer, Waiting for your answer, 2m 05s",
      "pan_tool: Run AwaitingPermission, Waiting for permission, 2m 05s",
      "schedule: Run Pending, Queued, 2m 05s"
    ]);
    expect(rows.find(t => t.includes("Running"))).toMatch(/^none: Run Running, Running, /u);
    expect(all("nol-spinner, .nol-tool-call-header, .nol-tool-call-state, .nol-tool-call-compact").length).toBe(0);
  });

  it("gives each toggle the title, the state with its error and the time as its accessible name", async () => {
    const states = [[ToolCallStatus.Succeeded, "Worked"], [ToolCallStatus.Failed, "Failed, exit 1"], [ToolCallStatus.Cancelled, "Stopped"], [ToolCallStatus.Denied, "Denied"],
      [ToolCallStatus.Pending, "Queued"], [ToolCallStatus.AwaitingPermission, "Waiting for permission"], [ToolCallStatus.AwaitingAnswer, "Waiting for your answer"]] as const;
    await renderAsync(states.map(([t]) => callOf(t, t, { startedAt: start, endedAt: end, ...t === ToolCallStatus.Failed ? { error: "exit 1" } : {} })));

    for (const [index, [status, words]] of states.entries())
      expect(page.getByRole("button", { name: new RegExp(`^Run ${status} ?, ?${words} ?, ?2m 05s$`, "u") }).element()).toBe(toggleOf(index));
  });

  for (const mode of AppearanceFixture.modes)
    it(`keeps a terminal's own grey at least 4.5:1 on the row's surface, also after a change of look, in ${mode}`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      const grey = mode === ThemeMode.Dark ? 130 : 114;
      const call = callOf("one", ToolCallStatus.Succeeded, { output: `\u001b[38;2;${grey};${grey};${grey}mgrey` });
      await renderAsync([call], [call]);
      const contrast = (background: string): number => AppearanceFixture.contrast(getComputedStyle(find(".nol-tool-call-output span")).color, background);
      const surface = surfaceOf(0).backgroundColor;
      expect(surface).toBe(AppearanceFixture.readColor(DefaultTheme.theme, mode, "hover"));
      const readableAsync = (): Promise<void> => DomChangeFixture.untilAsync(() => {
        fixture.detectChanges();
        expect(contrast(surface)).toBeGreaterThanOrEqual(4.5);
      });
      await readableAsync();

      host.plain.set(true);
      await DomChangeFixture.untilAsync(() => {
        fixture.detectChanges();
        expect(getComputedStyle(find(".nol-tool-call-output span")).color).toBe(`rgb(${grey}, ${grey}, ${grey})`);
      });
      expect(contrast(surface)).toBeLessThan(4.5);
      host.plain.set(false);

      await readableAsync();
    });

  it("names the state with the call's error on its sign's tooltip", async () => {
    await renderAsync([callOf("one", ToolCallStatus.Failed, { error: "exit 1" })]);
    const tooltip = fixture.debugElement.query(By.css(".nol-tool-call-quiet-sign")).injector.get(TooltipDirective);

    tooltip.show();
    await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")?.textContent.trim()).toBe("Failed, exit 1"));
    tooltip.hide();
  });

  for (const mode of AppearanceFixture.modes)
    it(`colors Worked, Failed and Stopped by their own tokens, each at least 3:1 on the row's surface, in ${mode}`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      await renderAsync([ToolCallStatus.Succeeded, ToolCallStatus.Failed, ToolCallStatus.Cancelled].map(t => callOf(t, t)));
      const read = (token: string): string => AppearanceFixture.readColor(DefaultTheme.theme, mode, token);

      const colors = all(".nol-tool-call-quiet-sign").map(t => getComputedStyle(t).color);

      expect(colors).toEqual([read("status-ok"), read("status-failed"), read("text-muted")]);
      for (const color of colors)
        expect(AppearanceFixture.contrast(color, read("hover"))).toBeGreaterThanOrEqual(3);
    });

  it("keeps rows a row and its gap high, 1.625rem, without a frame, and ends every time and every sign or Cancel at one line", async () => {
    await renderAsync([callOf("one", ToolCallStatus.Running, { startedAt: start, canCancel: true }), callOf("two", ToolCallStatus.Running, { startedAt: start }),
      callOf("three", ToolCallStatus.Succeeded, { startedAt: start, endedAt: end })]);

    const rows = all("nol-tool-call");
    const right = (selector: string): readonly number[] => all(selector).map(t => Math.round(box(t).right * 10) / 10);
    const cancel = box(find(".nol-tool-call-cancel"));
    const sign = box(find(".nol-tool-call-quiet-sign"));

    for (const row of rows) {
      AppearanceFixture.expectPixels(box(row).height, AppearanceFixture.toPixels(1.625));
      expect(getComputedStyle(row).borderTopWidth).toBe("0px");
    }
    expect(new Set(right(".nol-tool-call-quiet-time")).size).toBe(1);
    expect(new Set(right(".nol-tool-call-quiet-end")).size).toBe(1);
    AppearanceFixture.expectPixels(sign.left + sign.width / 2, cancel.left + cancel.width / 2);
    expect(surfaceOf(0).top).toBe("1px");
    expect(surfaceOf(0).bottom).toBe("1px");
  });

  for (const [name, title] of [["short", "Run the tests"], ["long", "Compare the new coastal survey with the map of last year"]] as const)
    it(`moves and hides nothing in a row with a ${name} title under the pointer: the arrow has a place of its own, and the title ends before it`, async () => {
      // The title's tooltip would open over the button below once the pointer has rested on the row, so its time stands still here.
      TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: new TestTimeSource() }] });
      await renderAsync([new ToolCall("one", title, ToolCallKind.RunCommand, ToolCallStatus.Succeeded, { startedAt: start, endedAt: end }),
        new ToolCall("two", title, ToolCallKind.RunCommand, ToolCallStatus.Running, { startedAt: start, canCancel: true })]);
      const parts = [".nol-tool-call-title", ".nol-tool-call-twistie", ".nol-tool-call-quiet-time", ".nol-tool-call-quiet-sign", ".nol-tool-call-cancel"].flatMap(all);
      const places = (): readonly number[][] => parts.map(t => [box(t).left, box(t).top, box(t).right, box(t).bottom]);
      const arrows = (): readonly string[] => all(".nol-tool-call-twistie").map(t => getComputedStyle(t).visibility);
      await userEvent.hover(find(".after"));
      const away = places();
      expect(parts.length).toBe(8);
      expect(arrows()).toEqual(["hidden", "hidden"]);

      for (const [index, shown] of [["visible", "hidden"], ["hidden", "visible"]].entries()) {
        await userEvent.hover(toggleOf(index));
        expect(arrows()).toEqual(shown);
        expect(places()).toEqual(away);
        const [heading, arrow] = [DomFixture.at(all(".nol-tool-call-title"), index), DomFixture.at(all(".nol-tool-call-twistie"), index)];
        expect(box(heading).right).toBeLessThanOrEqual(box(arrow).left);
        expect(box(arrow).right).toBeLessThanOrEqual(box(DomFixture.at(all(".nol-tool-call-quiet-time"), index)).left);
      }
      if (name === "long")
        for (const heading of all(".nol-tool-call-title"))
          AppearanceFixture.expectTruncates(heading);
    });

  it("shows its surface under the pointer, for the whole open call, and not after a close with the mouse, but with the keyboard focus", async () => {
    const calls = [callOf("one", ToolCallStatus.Succeeded, { output: "ok" }), callOf("two", ToolCallStatus.Succeeded, { output: "ok" })];
    await renderAsync(calls);
    const seen = [surfaceOf(0).backgroundColor];

    await userEvent.click(toggleOf(0));
    await userEvent.hover(find(".after"));
    await settleAsync();
    const isOpen = box(DomFixture.at(all("nol-tool-call"), 0)).height > 60;
    const open = surfaceOf(0).backgroundColor;
    await userEvent.click(toggleOf(0));
    const pointed = surfaceOf(0).backgroundColor;
    await userEvent.hover(find(".after"));
    await settleAsync();
    seen.push(surfaceOf(0).backgroundColor);
    await userEvent.keyboard("{Tab}");
    await settleAsync();

    expect(isOpen).toBe(true);
    expect(seen).toEqual([clear, clear]);
    expect(document.activeElement).toBe(toggleOf(1));
    expect(open).not.toBe(clear);
    expect([pointed, surfaceOf(1).backgroundColor]).toEqual([open, open]);
  });

  it("starts the command and the output under the title, without a box, with their copy buttons under Cancel", async () => {
    const call = callOf("one", ToolCallStatus.Running, { input: ToolCallInput.fromCode("npm test"), output: "ok", startedAt: start, canCancel: true });
    await renderAsync([call], [call]);
    const left = box(find(".nol-tool-call-title")).left;
    const cancel = box(find(".nol-tool-call-cancel"));

    expect(all(".nol-tool-call-section-label").map(t => t.textContent)).toEqual(["Command", "Output"]);
    expect(all(".nol-tool-call-copy").map(t => t.getAttribute("aria-label"))).toEqual(["Copy command", "Copy output"]);
    for (const part of [find(".nol-tool-call-code"), find(".nol-tool-call-output")]) {
      const style = getComputedStyle(part);
      AppearanceFixture.expectPixels(box(part).left, left);
      expect([style.borderTopWidth, style.paddingLeft, style.backgroundColor]).toEqual(["0px", "0px", clear]);
    }
    for (const copy of all(".nol-tool-call-copy"))
      AppearanceFixture.expectPixels(box(copy).right, cancel.right);
  });

  it("keeps Input for a call that runs no command", async () => {
    const call = new ToolCall("one", "Read the map", ToolCallKind.Read, ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode("map.svg"), output: "ok" });
    await renderAsync([call], [call]);

    expect([find(".nol-tool-call-section-label").textContent, find(".nol-tool-call-copy").getAttribute("aria-label")]).toEqual(["Input", "Copy input"]);
  });

  for (const status of [ToolCallStatus.Running, ToolCallStatus.Succeeded])
    for (const [width, size] of [["22.5rem", 13], ["16rem", 13], ["22.5rem", 18]] as const)
      it(`wraps a ${status} call's title as it opens and moves nothing in its row, ${width} wide at a text size of ${size}`, async () => {
        AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, size);
        const isRunning = status === ToolCallStatus.Running;
        const call = new ToolCall("one", "Compare the new coastal survey with the map of last year", ToolCallKind.RunCommand, status, { output: "ok", canCancel: isRunning,
          ...isRunning ? { startedAt: new Date(Date.now() - 5_430_000) } : { startedAt: start, endedAt: end } });
        await renderAsync([call]);
        host.width.set(width);
        await userEvent.hover(toggleOf(0));
        await settleAsync();
        const title = find(".nol-tool-call-title");
        const line = Number.parseFloat(getComputedStyle(title).lineHeight);
        const ends = [".nol-tool-call-twistie", ".nol-tool-call-quiet-time", isRunning ? ".nol-tool-call-cancel" : ".nol-tool-call-quiet-sign"];
        const middles = (): readonly number[] => [box(title).top + line / 2, ...ends.map(t => box(find(t)).top + box(find(t)).height / 2)].map(t => t - box(find("nol-tool-call")).top);
        const sides = (): readonly number[] => [box(title).left, ...ends.map(t => box(find(t)).left + box(find(t)).width / 2)];
        const [closed, places] = [middles(), sides()];
        AppearanceFixture.expectPixels(box(title).height, line);

        await userEvent.click(toggleOf(0));
        await settleAsync();

        expect(box(title).height).toBeGreaterThan(line * 1.5);
        for (const middle of [...closed, ...middles()])
          expect(Math.abs(middle - AppearanceFixture.toPixels(1.625, size) / 2)).toBeLessThan(1 / 16);
        for (const [index, side] of sides().entries())
          AppearanceFixture.expectPixels(side, DomFixture.at(places, index));
      });

  it("scrolls the command and the output each by itself past its own lines, with the labels and copy buttons in view and the whole text copied", async () => {
    const command = long.replaceAll("line", "step");
    const call = callOf("one", ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode(command), output: long });
    await renderAsync([call], [call]);
    const areas = [find(".nol-tool-call-code"), find(".nol-tool-call-output")];

    expect(areas.map(t => Math.round(box(t).height / Number.parseFloat(getComputedStyle(t).lineHeight)))).toEqual([8, 16]);
    expect(areas.map(t => [t.tabIndex, t.getAttribute("role"), t.getAttribute("aria-label")])).toEqual([[0, "region", "Command"], [0, "region", "Output"]]);
    expect(areas.map(t => t.textContent)).toEqual([command, long]);
    expect(all(".nol-tool-call-more").length).toBe(0);
    expect(areas.map(t => t.scrollTop === 0)).toEqual([true, false]);
    for (const [index, area] of areas.entries())
      expect(box(DomFixture.at(all(".nol-tool-call-section-header"), index)).bottom).toBeLessThanOrEqual(box(area).top);

    host.inputLines.set(null);
    await settleAsync();
    expect(box(find(".nol-tool-call-code")).height).toBe(box(find(".nol-tool-call-output")).height);
  });

  it("opens an output at its end, also of a call that worked, and follows it until the person scrolls up", async () => {
    const running = (output: string): ToolCall => callOf("one", ToolCallStatus.Running, { output });
    const ended = callOf("two", ToolCallStatus.Succeeded, { output: long });
    await renderAsync([running(long), ended], [running(long), ended]);
    const output = find(".nol-tool-call-output");
    const isAtEnd = (area: HTMLElement): boolean => area.scrollTop + area.clientHeight >= area.scrollHeight - 1;

    expect(all(".nol-tool-call-output").map(isAtEnd)).toEqual([true, true]);
    expect(output.scrollTop).toBeGreaterThan(0);

    host.calls.set([running(`${long}\nmore\nlast`), ended]);
    await settleAsync();
    expect(isAtEnd(output)).toBe(true);

    output.scrollTop = 40;
    await settleAsync();
    host.calls.set([running(`${long}\nmore\nlast\nnewest`), ended]);
    await settleAsync();
    expect(output.scrollTop).toBe(40);
  });

  it("keeps an ended call's output at its end as the panel narrows, and in the reader's place once they scrolled up", async () => {
    const call = callOf("one", ToolCallStatus.Succeeded, { output: Array.from({ length: 60 }, (_, t) => `line ${t + 1} ${"of the coastal survey ".repeat(3)}`).join("\n") });
    const silent = callOf("two", ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode("npm test") });
    await renderAsync([call, silent], [call, silent]);
    const output = find(".nol-tool-call-output");
    const fromEnd = (): number => output.scrollHeight - output.clientHeight - output.scrollTop;
    const height = output.scrollHeight;

    host.width.set("14rem");
    await settleAsync();
    expect(output.scrollHeight).toBeGreaterThan(height);
    expect(fromEnd()).toBeLessThan(1);

    output.scrollTop = 40;
    await settleAsync();
    host.width.set("12rem");
    await settleAsync();
    expect(output.scrollTop).toBe(40);
  });

  it("leaves a short command and output out of the Tab order", async () => {
    const call = callOf("one", ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode("npm test"), output: "ok" });
    await renderAsync([call], [call]);

    expect([find(".nol-tool-call-code"), find(".nol-tool-call-output")].map(t => t.getAttribute("tabindex"))).toEqual([null, null]);
  });

  it("closes the innermost open call by Escape, moves the focus to its toggle, and lets Escape through once nothing is open", async () => {
    const child = callOf("child", ToolCallStatus.Succeeded, { output: "ok" });
    const parent = callOf("parent", ToolCallStatus.Succeeded, { children: [child] });
    await renderAsync([parent], [parent, child]);
    let passed = 0;
    DomFixture.host(fixture).addEventListener("keydown", () => passed++);
    const open = (): readonly boolean[] => [parent, child].map(t => host.views().isExpanded(t));
    DomFixture.one(DomFixture.at(all("nol-tool-call"), 1), ".nol-tool-call-copy").focus();

    await userEvent.keyboard("{Escape}");
    await settleAsync();
    const first = [open(), document.activeElement === toggleOf(1), passed];
    await userEvent.keyboard("{Escape}");
    await settleAsync();
    const second = [open(), document.activeElement === toggleOf(0), passed];
    await userEvent.keyboard("{Escape}");

    expect(first).toEqual([[true, false], true, 0]);
    expect(second).toEqual([[false, false], true, 0]);
    expect(passed).toBe(1);
  });

  for (const isNested of [false, true])
    it(`keeps the toggle in view when Escape closes a long ${isNested ? "nested " : ""}call in a scrolled panel`, async () => {
      const call = callOf("long", ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode(long), output: long });
      const parent = callOf("parent", ToolCallStatus.Succeeded, { children: [call] });
      const rest = Array.from({ length: 20 }, (_, t) => callOf(`rest ${t}`, ToolCallStatus.Succeeded, { output: "ok" }));
      await renderAsync([isNested ? parent : call, ...rest], [parent, call]);
      host.height.set("12rem");
      await settleAsync();
      const panel = find(".panel");
      const toggle = toggleOf(isNested ? 1 : 0);
      find(".nol-tool-call-output").focus();
      panel.scrollTop += box(find(".nol-tool-call-output")).top - box(panel).top;
      await settleAsync();
      expect(box(toggle).bottom).toBeLessThan(box(panel).top);

      await userEvent.keyboard("{Escape}");
      await settleAsync();

      expect(host.views().isExpanded(call)).toBe(false);
      expect(document.activeElement).toBe(toggle);
      expect(box(toggle).top).toBeGreaterThanOrEqual(box(panel).top - 0.5);
      expect(box(toggle).bottom).toBeLessThanOrEqual(box(panel).bottom + 0.5);
    });

  it("stays open on an Escape that something in it already took", async () => {
    const call = callOf("one", ToolCallStatus.Succeeded, { output: "ok" });
    await renderAsync([call], [call]);
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    find(".nol-tool-call-output").addEventListener("keydown", t => t.preventDefault());

    find(".nol-tool-call-output").dispatchEvent(escape);

    expect(host.views().isExpanded(call)).toBe(true);
  });

  it("opens by its sign as by its row, and keeps a call with nothing to show a plain label without an arrow", async () => {
    const calls = [callOf("one", ToolCallStatus.Succeeded, { output: "ok" }), callOf("two", ToolCallStatus.Succeeded, { outputState: ToolCallOutputState.None })];
    await renderAsync(calls);

    for (const sign of all(".nol-tool-call-quiet-sign"))
      await userEvent.click(sign);
    await settleAsync();

    expect(calls.map(t => host.views().isExpanded(t))).toEqual([true, false]);
    expect([toggleOf(0).tagName, toggleOf(1).tagName]).toEqual(["BUTTON", "SPAN"]);
    expect(DomFixture.maybe(toggleOf(1), ".nol-tool-call-twistie")).toBeNull();
    toggleOf(1).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(host.views().isExpanded(DomFixture.at(calls, 1))).toBe(false);
  });

  it("passes the look and the lines to nested calls, which take no tint", async () => {
    const child = callOf("child", ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode(long), output: long });
    const parent = callOf("parent", ToolCallStatus.Succeeded, { children: [child] });
    await renderAsync([parent], [parent, child]);
    DomFixture.host(fixture).style.setProperty("--nol-tool-call-tint", "rgb(1, 2, 3)");

    expect(all(".nol-tool-call-quiet").length).toBe(2);
    expect(box(find(".nol-tool-call-output")).height).toBe(box(find(".nol-tool-call-code")).height * 2);
    expect(surfaceOf(0).backgroundImage).toContain("rgb(1, 2, 3)");
    expect(surfaceOf(1).backgroundImage).not.toContain("rgb(1, 2, 3)");
  });

  for (const isOpen of [false, true])
    it(`fades an animated tint over the ${isOpen ? "open call as one piece" : "row"}, on the surface's own shape`, async () => {
      const call = callOf("one", ToolCallStatus.Succeeded, { input: ToolCallInput.fromCode("npm test"), output: "ok" });
      await renderAsync([call], isOpen ? [call] : []);
      const row = find("nol-tool-call");
      const base = surfaceOf(0).backgroundColor;
      const animation = row.animate([{ "--nol-tool-call-tint": "rgba(10, 20, 30, 1)" }, { "--nol-tool-call-tint": "rgba(10, 20, 30, 0)" }] as unknown as Keyframe[], 1000);
      animation.pause();

      animation.currentTime = 500;

      expect(surfaceOf(0).backgroundImage).toContain("rgba(10, 20, 30, 0.5)");
      expect(surfaceOf(0).backgroundColor).toBe(base);
      expect(Number.parseFloat(surfaceOf(0).borderTopLeftRadius)).toBeGreaterThan(0);
      AppearanceFixture.expectPixels(Number.parseFloat(surfaceOf(0).height), box(row).height - 2);
      animation.cancel();
      expect(surfaceOf(0).backgroundImage).not.toContain("10, 20, 30");
    });

  it("surrounds an open call as a whole under forced colors, and takes an owner's outline in its place, but not for a nested call", async () => {
    const child = callOf("child", ToolCallStatus.Succeeded, { output: "ok" });
    const parent = callOf("parent", ToolCallStatus.Succeeded, { children: [child] });
    await ForcedColorsFixture.activateAsync();
    await renderAsync([parent], [parent, child]);
    const lines = (): readonly string[] => [0, 1].map(t => `${surfaceOf(t).outlineWidth} ${surfaceOf(t).outlineStyle} ${surfaceOf(t).outlineColor}`);
    const own = `1px solid ${ForcedColorsFixture.resolve("CanvasText")}`;

    expect(lines()).toEqual([own, own]);
    DomFixture.host(fixture).style.setProperty("--nol-tool-call-outline", "2px solid Highlight");
    expect(lines()).toEqual([`2px solid ${ForcedColorsFixture.resolve("Highlight")}`, own]);
  });

  it("shows no state, time or sign of a call that says so, and cancels a running one", async () => {
    await renderAsync([callOf("one", ToolCallStatus.Succeeded, { showsState: false, startedAt: start, endedAt: end }), callOf("two", ToolCallStatus.Running, { canCancel: true })]);

    find(".nol-tool-call-cancel").click();

    expect(DomFixture.all(DomFixture.at(all("nol-tool-call"), 0), ".nol-tool-call-quiet-sign, .nol-tool-call-quiet-time, .nol-tool-call-hidden-text")).toEqual([]);
    expect(host.cancelled.map(t => t.id)).toEqual(["two"]);
  });

  it("gives way to plain", async () => {
    await renderAsync([callOf("one", ToolCallStatus.Cancelled)]);
    host.plain.set(true);
    await settleAsync();

    expect([all(".nol-step-row").length, all(".nol-tool-call-quiet").length, find(".nol-tool-call-plain-state > :last-child").textContent]).toEqual([1, 0, "Stopped"]);
  });
});
