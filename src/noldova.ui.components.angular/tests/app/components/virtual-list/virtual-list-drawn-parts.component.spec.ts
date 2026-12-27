/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { PermissionCardComponent } from "../../../../src/app/components/permission-card/permission-card.component";
import { StepRowComponent } from "../../../../src/app/components/step-row/step-row.component";
import { TerminalOutputComponent } from "../../../../src/app/components/terminal-output/terminal-output.component";
import { ToolCallComponent } from "../../../../src/app/components/tool-call/tool-call.component";
import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { PermissionRisk } from "../../../../src/app/enums/permission-risk";
import { ToolCallKind } from "../../../../src/app/enums/tool-call-kind";
import { ToolCallStatus } from "../../../../src/app/enums/tool-call-status";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { PermissionRequest } from "../../../../src/app/models/permission-request";
import { PermissionRequester } from "../../../../src/app/models/permission-requester";
import { TerminalOutputLine } from "../../../../src/app/models/terminal-output-line";
import { ToolCall } from "../../../../src/app/models/tool-call";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { DrawnRowsFixture } from "../../../fixtures/drawn-rows.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

class DrawnPart {
  public readonly kind: string;
  public readonly name: string;
  public readonly width: string;
  public readonly height: string;

  public constructor(kind: string, name: string, width: string, height: string = "1500px") {
    this.kind = kind;
    this.name = name;
    this.width = width;
    this.height = height;
  }
}

class LookSwitch {
  public readonly from: string;
  public readonly to: string;

  public constructor(from: string, to: string) {
    this.from = from;
    this.to = to;
  }
}

class StepOpening {
  public readonly name: string;
  public readonly step: number;

  public constructor(name: string, step: number) {
    this.name = name;
    this.step = step;
  }
}

class DrawnPartRow {
  public readonly key: string;
  public readonly request: PermissionRequest;
  public readonly call: ToolCall;
  public readonly deep: ToolCall;
  public readonly lines: readonly TerminalOutputLine[];
  public readonly excerpt: string = "npm run build ".repeat(10);
  public readonly state: string | null;
  public readonly isOpen: boolean;
  public readonly isHidden: boolean;

  public constructor(at: number) {
    this.key = `row ${at}`;
    const requester = new PermissionRequester("Build agent");
    this.request = new PermissionRequest(this.key, requester, "Run a command", PermissionRisk.Low,
      at % 5 === 4 ? {} : { details: "npm run build ".repeat(10 + 40 * (at % 3)) });
    const child = new ToolCall(`${this.key} child`, "Read the settings file of the build", ToolCallKind.Read, ToolCallStatus.Failed, { error: "Not found" });
    this.call = new ToolCall(this.key, "Search the project's folder for every settings file", ToolCallKind.Search, ToolCallStatus.Failed,
      { error: "Stopped", startedAt: new Date(0), endedAt: new Date(83000), children: at % 3 === 0 ? [child] : [] });
    this.deep = Array.from({ length: 5 }, (_, t) => 5 - t).reduce((inner, t) => new ToolCall(`${this.key} level ${t}`,
      "Search the project's folder for every settings file", ToolCallKind.Search, ToolCallStatus.Failed, { error: "Stopped", children: [inner] }), child);
    this.lines = Array.from({ length: 1 + 5 * (at % 4) }, (_, t) => new TerminalOutputLine(`${this.key} line ${t} of the build's output`));
    this.state = at % 5 === 4 ? null : "Finished in 83 s";
    this.isOpen = at % 2 === 1;
    this.isHidden = at % 7 === 6;
  }
}

const PARTS: readonly DrawnPart[] = [
  new DrawnPart("card", "permission cards whose one long line wraps past the fold", "400px"),
  new DrawnPart("card", "permission cards in a narrow place", "220px"),
  new DrawnPart("call", "tool calls", "400px"),
  new DrawnPart("call", "tool calls in a narrow place", "180px"),
  new DrawnPart("deep", "tool calls deep in tool calls", "400px"),
  new DrawnPart("deep", "tool calls deep in tool calls in a narrow place", "180px", "8000px"),
  new DrawnPart("plain", "plain tool calls", "400px"),
  new DrawnPart("terminal", "terminal output", "400px"),
  new DrawnPart("terminal", "terminal output in a narrow place", "180px"),
  new DrawnPart("step", "step rows", "400px"),
  new DrawnPart("step", "step rows with no room for their state beside their words", "180px"),
  new DrawnPart("nested", "terminal output and step rows in a step that opens only once it finds its excerpt cut", "400px"),
  new DrawnPart("nested", "terminal output and step rows in a narrow step that opens only once it finds its excerpt cut", "180px")
];

const OPENINGS: readonly StepOpening[] = [new StepOpening("closed", 70), new StepOpening("open and closed", 35)];

const SWITCHES: readonly LookSwitch[] = [new LookSwitch("quiet", "call"), new LookSwitch("plain", "call"), new LookSwitch("call", "quiet")];

@Component({
  imports: [PermissionCardComponent, StepRowComponent, TerminalOutputComponent, ToolCallComponent, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Turns" [class.flush]="listKind() === feed" [kind]="listKind()" [source]="source()" [viewFirst]="viewFirst()" [position]="position()" [style.width]="width()" [style.height]="height()">
      <ng-template [nolVirtualRow]="source()" let-item>
        <p>{{ item.key }}</p>
        <div [hidden]="item.isHidden">
          @switch (kind()) {
            @case ("card") {
              <nol-permission-card [request]="item.request" />
            }
            @case ("terminal") {
              <nol-terminal-output [lines]="item.lines" />
            }
            @case ("step") {
              <nol-step-row icon="search" label="Search the project's folder for every settings file" [expanded]="item.isOpen">
                @if (item.state; as state) {
                  <span nolStepRowEnd style="white-space: nowrap">{{ state }}</span>
                }
                <p>{{ item.key }}</p>
              </nol-step-row>
            }
            @case ("nested") {
              <nol-step-row label="Run the build" [excerpt]="item.excerpt" [hasMore]="false" [expanded]="item.isOpen">
                <nol-terminal-output [lines]="item.lines" />
                <nol-step-row icon="search" label="Search the project's folder for every settings file" [expanded]="true">
                  <span nolStepRowEnd style="white-space: nowrap">Finished in 83 s</span>
                  <p>{{ item.key }}</p>
                </nol-step-row>
              </nol-step-row>
            }
            @default {
              <nol-tool-call [call]="kind() === 'deep' ? item.deep : item.call" [plain]="kind() === 'plain'" [quiet]="kind() === 'quiet'" />
            }
          }
        </div>
      </ng-template>
    </nol-virtual-list>
  `,
  // A feed's rows keep no margin of their content, which would stand outside the row the list measures.
  styles: ".flush p { margin: 0; }"
})
class DrawnPartsHostComponent {
  public readonly kind: WritableSignal<string> = signal("card");
  public readonly width: WritableSignal<string> = signal("400px");
  public readonly height: WritableSignal<string> = signal("1500px");
  protected readonly feed: VirtualListKind = VirtualListKind.Feed;

  public readonly listKind: WritableSignal<VirtualListKind> = signal(VirtualListKind.Options);
  public readonly viewFirst: WritableSignal<boolean> = signal(false);
  public readonly position: WritableSignal<VirtualListPosition | null> = signal(null);
  public readonly source: WritableSignal<ArrayVirtualListSource<DrawnPartRow>> = signal(DrawnPartsHostComponent.sourceOf(8000));

  // Every thirty-fifth row is a shown step row with a state, open and closed in turn, and every seventieth a closed one, so a wider step gives a source
  // of nothing else.
  public static sourceOf(estimate: number, step: number = 1): ArrayVirtualListSource<DrawnPartRow> {
    return new ArrayVirtualListSource(Array.from({ length: 60 }, (_, t) => new DrawnPartRow(t * step)), t => t.key, estimate);
  }
}

describe("The height a virtual list takes for the parts its own measure draws", () => {
  beforeEach(() => AppearanceFixture.apply());

  afterEach(() => AppearanceFixture.reset());

  async function passAsync(fixture: ComponentFixture<unknown>): Promise<void> {
    await RenderedFrameFixture.nextAsync();
    await fixture.whenStable();
  }

  for (const { kind, name, width, height } of PARTS)
    it(`is the settled one for ${name}, so no row it shows moves in a later frame`, async () => {
      const fixture = TestBed.createComponent(DrawnPartsHostComponent);
      fixture.componentInstance.kind.set(kind);
      fixture.componentInstance.width.set(width);
      fixture.componentInstance.height.set(height);
      const rows = new DrawnRowsFixture(DomFixture.host(fixture));

      await fixture.whenStable();

      await rows.expectSettledAsync(() => passAsync(fixture));
    });

  for (const { from, to } of SWITCHES)
    it(`is the settled one at the end of the render that switches narrow tool calls from the ${from} to the ${to} look`, async () => {
      const fixture = TestBed.createComponent(DrawnPartsHostComponent);
      fixture.componentInstance.kind.set(from);
      fixture.componentInstance.width.set("180px");
      const rows = new DrawnRowsFixture(DomFixture.host(fixture));
      await fixture.whenStable();
      await rows.settleAsync(() => passAsync(fixture));

      fixture.componentInstance.kind.set(to);
      fixture.detectChanges();

      await rows.expectStandingAsync(() => passAsync(fixture));
    });

  // Opens a feed of step rows at its row 30.
  async function openStepsAsync(width: string, isViewFirst: boolean, estimate: number, step: number): Promise<ComponentFixture<DrawnPartsHostComponent>> {
    const fixture = TestBed.createComponent(DrawnPartsHostComponent);
    const host = fixture.componentInstance;
    host.kind.set("step");
    host.width.set(width);
    host.height.set("300px");
    host.listKind.set(VirtualListKind.Feed);
    host.viewFirst.set(isViewFirst);
    host.position.set(new VirtualListPosition(30, null, 0));
    host.source.set(DrawnPartsHostComponent.sourceOf(estimate, step));
    fixture.autoDetectChanges();
    await fixture.whenStable();
    await passAsync(fixture);
    return fixture;
  }

  // Opens a narrow feed with the rows in its view only. Its source takes each closed row for as high as it is before its state moves below its words, so
  // rows measured too early look right, and only their state's move can show the difference.
  async function openViewFirstAsync(time: TestTimeSource, step: number): Promise<ComponentFixture<DrawnPartsHostComponent>> {
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    const wide = await openStepsAsync("900px", false, 40, step);
    const height = DomFixture.one(DomFixture.host(wide), "[data-nol-row=\"30\"]").getBoundingClientRect().height;
    wide.destroy();
    return openStepsAsync("180px", true, height, step);
  }

  for (const { name, step } of OPENINGS)
    it(`is the settled one at the end of each of an opening's frames that add narrow ${name} step rows around the view, and the rows in view stay`, async () => {
      const time = new TestTimeSource();
      const fixture = await openViewFirstAsync(time, step);
      const rows = new DrawnRowsFixture(DomFixture.host(fixture));
      const opened = rows.placeOf("30");
      expect(opened).toBeDefined();
      expect(rows.placeOf("28")).toBeUndefined();

      for (let frame = 0; frame < 4; frame++) {
        time.runFrames();

        expect(rows.placeOf("30")).toBe(opened);
        await rows.expectStandingAsync(() => passAsync(fixture));
        expect(rows.placeOf("30")).toBe(opened);
      }
      expect(rows.placeOf("28")).toBeDefined();
    });

  for (const { name, step } of OPENINGS)
    it(`is the settled one at the end of a reader's early input that adds narrow ${name} step rows around the view, and the rows in view stay`, async () => {
      const time = new TestTimeSource();
      const fixture = await openViewFirstAsync(time, step);
      const rows = new DrawnRowsFixture(DomFixture.host(fixture));
      const opened = rows.placeOf("30");
      expect(opened).toBeDefined();
      expect(rows.placeOf("28")).toBeUndefined();

      DomFixture.one(DomFixture.host(fixture), ".nol-virtual-list-viewport").dispatchEvent(new WheelEvent("wheel"));

      expect([rows.placeOf("30"), time.frameCount]).toEqual([opened, 0]);
      expect(rows.placeOf("28")).toBeDefined();
      await rows.expectStandingAsync(() => passAsync(fixture));
      expect(rows.placeOf("30")).toBe(opened);
    });

  it("folds nothing in the header of a tool call it draws in a hidden row", async () => {
    const fixture = TestBed.createComponent(DrawnPartsHostComponent);
    fixture.componentInstance.kind.set("call");
    fixture.componentInstance.width.set("900px");
    const root = DomFixture.host(fixture);

    await fixture.whenStable();
    await new DrawnRowsFixture(root).settleAsync(() => passAsync(fixture));

    const calls = [...root.querySelectorAll("[hidden] nol-tool-call")];
    expect(calls.length).toBeGreaterThan(1);
    expect(calls.filter(t => /nol-tool-call-fold-/.test(t.className))).toEqual([]);
  });
});
