/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { ToolCallComponent } from "../../../../src/app/components/tool-call/tool-call.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { ToolCallKind } from "../../../../src/app/enums/tool-call-kind";
import { ToolCallStatus } from "../../../../src/app/enums/tool-call-status";
import type { IToolCallOptions } from "../../../../src/app/interfaces/i-tool-call-options";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { ToolCall } from "../../../../src/app/models/tool-call";
import { ToolCallViews } from "../../../../src/app/models/tool-call-views";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

@Component({
  imports: [ToolCallComponent],
  template: `
    <div [style.width]="width()">
      <nol-tool-call [call]="call()" [stateAfterTitle]="stateAfterTitle()" [compact]="compact()" [plain]="plain()" [quiet]="quiet()" [(views)]="views" />
    </div>
  `
})
class StateAfterTitleHostComponent {
  public readonly call: WritableSignal<ToolCall> = signal(new ToolCall("call-1", "Read the page", ToolCallKind.Other, ToolCallStatus.Succeeded));
  public readonly views: WritableSignal<ToolCallViews> = signal(ToolCallViews.empty);
  public readonly stateAfterTitle: WritableSignal<boolean> = signal(true);
  public readonly compact: WritableSignal<boolean> = signal(false);
  public readonly plain: WritableSignal<boolean> = signal(false);
  public readonly quiet: WritableSignal<boolean> = signal(false);
  public readonly width: WritableSignal<string> = signal("30rem");
}

class EndingCase {
  public readonly status: ToolCallStatus;
  public readonly endings: readonly string[];
  public readonly described: string;
  public readonly options: IToolCallOptions;

  public constructor(status: ToolCallStatus, endings: readonly string[], described: string, options: IToolCallOptions = { output: "ok" }) {
    this.status = status;
    this.endings = endings;
    this.described = described;
    this.options = options;
  }
}

describe("ToolCallComponent, the state after the title", () => {
  const short = "Check the links";
  const long = "Check every link of the download page and of each page it leads to, with their redirects";
  let fixture: ComponentFixture<StateAfterTitleHostComponent>;
  let host: StateAfterTitleHostComponent;

  beforeEach(() => {
    AppearanceFixture.apply();
  });

  afterEach(() => {
    AppearanceFixture.reset();
  });

  function find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), `nol-tool-call nol-tool-call ${selector}`);
  }

  function all(selector: string): readonly HTMLElement[] {
    return DomFixture.all(DomFixture.host(fixture), `nol-tool-call nol-tool-call ${selector}`);
  }

  function description(): string {
    return DomFixture.one(document, `#${find(".nol-tool-call-toggle").getAttribute("aria-describedby")}`).textContent.trim();
  }

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the nested call", () => DomFixture.all(DomFixture.host(fixture), ".nol-tool-call-title, .nol-tool-call-ending")
      .map(t => `${t.getBoundingClientRect().left} ${t.getBoundingClientRect().width} ${t.getBoundingClientRect().height}`).join(), async () => {
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  async function renderAsync(title: string, status: ToolCallStatus, options: IToolCallOptions = {}, isOpen: boolean = false): Promise<void> {
    const child = new ToolCall("call-2", title, ToolCallKind.RunCommand, status, options);
    const parent = new ToolCall("call-1", "Read the page", ToolCallKind.Other, ToolCallStatus.Succeeded, { children: [child] });
    fixture = TestBed.createComponent(StateAfterTitleHostComponent);
    host = fixture.componentInstance;
    host.call.set(parent);
    host.views.set(ToolCallViews.empty.withExpanded(parent, true).withExpanded(child, isOpen));
    await settleAsync();
  }

  it.each([
    new EndingCase(ToolCallStatus.Succeeded, [], "Done"),
    new EndingCase(ToolCallStatus.Failed, [" · Failed (exit code 1)"], "Failed, exit code 1", { output: "ok", error: "exit code 1" }),
    new EndingCase(ToolCallStatus.Denied, [" · Denied"], "Denied"),
    new EndingCase(ToolCallStatus.Running, [" · Running"], "Running")
  ])("says after a nested call's title that it is $status, short or cut", async ({ status, options, endings, described }) => {
    const widths: number[] = [];
    for (const title of [short, long]) {
      await renderAsync(title, status, options);
      const [shown, name, toggle] = [all(".nol-tool-call-ending"), find(".nol-tool-call-title"), find(".nol-tool-call-toggle").getBoundingClientRect()];

      expect(shown.map(t => t.textContent)).toEqual(endings);
      expect(name.scrollWidth > name.clientWidth).toBe(title === long);
      for (const part of shown) {
        widths.push(part.getBoundingClientRect().width);
        expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(toggle.right);
        expect(Math.abs(part.getBoundingClientRect().left - name.getBoundingClientRect().right)).toBeLessThan(1);
      }
      expect(description()).toBe(described);
      fixture.destroy();
    }
    expect(widths).toEqual(endings.flatMap(() => [widths[0], widths[0]]));
  });

  for (const look of ["plain", "quiet"] as const)
    it(`gives way to the ${look} look, which says the state and the error in its own places`, async () => {
      const error = "exit code 1";
      await renderAsync(short, ToolCallStatus.Failed, { error, output: "ok" }, true);
      host[look].set(true);
      await settleAsync();
      const errors = all(".nol-tool-call-error > :last-child").map(t => t.textContent);
      const states = all(".nol-tool-call-plain-state > :last-child").map(t => t.textContent.includes(error));

      expect([all(".nol-tool-call-ending").length, find(".nol-tool-call-title, .nol-step-row-title").textContent.includes("Failed")]).toEqual([0, false]);
      expect([errors, states]).toEqual(look === "quiet" ? [[error], []] : [[], [true]]);
    });

  it("gives the state the title's color, the icon and the twistie the icon color, and shows nothing else at the row's end", async () => {
    await renderAsync(short, ToolCallStatus.Failed, { error: "exit code 1", output: "ok", startedAt: new Date(0), endedAt: new Date(1200) });
    const colors = [".nol-tool-call-title", ".nol-tool-call-ending", ".nol-tool-call-kind", ".nol-tool-call-twistie"].map(t => getComputedStyle(find(t)).color);
    const [text, icon] = ["text", "icon-color"].map(t => AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, t));

    expect(colors).toEqual([text, text, icon, icon]);
    expect([all(".nol-tool-call-status").length, all(".nol-tool-call-status-glyph").length, all(".nol-tool-call-duration").length, all("nol-spinner").length]).toEqual([0, 0, 0, 0]);
    expect(find(".nol-tool-call-hidden-text").getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });

  it("wraps an open call's title with its state after it", async () => {
    await renderAsync(long, ToolCallStatus.Failed, { error: "exit code 1", output: "ok" }, true);

    expect(find(".nol-tool-call-title").textContent).toBe(`${long} · Failed (exit code 1)`);
    expect(find(".nol-tool-call-title").getBoundingClientRect().height).toBeGreaterThan(Number.parseFloat(getComputedStyle(find(".nol-tool-call-title")).lineHeight) * 1.5);
    expect([all(".nol-tool-call-ending").length, all(".nol-tool-call-error").length]).toEqual([0, 0]);
  });

  it("leaves a longer error to the body", async () => {
    const error = "The download server closed the connection before it had answered.";
    await renderAsync(short, ToolCallStatus.Failed, { error }, true);

    expect(find(".nol-tool-call-title").textContent).toBe(`${short} · Failed`);
    expect(find(".nol-tool-call-error > :last-child").textContent).toBe(error);
  });

  it("says nothing of a call that shows no state", async () => {
    await renderAsync(short, ToolCallStatus.Failed, { showsState: false, output: "ok" });

    expect([all(".nol-tool-call-ending").length, all(".nol-tool-call-hidden-text").length, find(".nol-tool-call-toggle").getAttribute("aria-describedby")]).toEqual([0, 0, null]);
  });

  it("goes before the compact state, and off leaves the state at the row's end", async () => {
    await renderAsync(short, ToolCallStatus.Failed, { error: "exit code 1", output: "ok" });
    host.compact.set(true);
    await settleAsync();
    const compact = [all(".nol-tool-call-ending").length, all(".nol-tool-call-state-glyph").length, all(".nol-tool-call-kind").length];
    host.compact.set(false);
    host.stateAfterTitle.set(false);
    await settleAsync();

    expect(compact).toEqual([1, 0, 1]);
    expect([all(".nol-tool-call-ending").length, find(".nol-tool-call-status").textContent]).toEqual([0, "Failed"]);
  });
});
