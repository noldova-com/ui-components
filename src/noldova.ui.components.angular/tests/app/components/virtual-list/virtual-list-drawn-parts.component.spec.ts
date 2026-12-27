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
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { PermissionRequest } from "../../../../src/app/models/permission-request";
import { PermissionRequester } from "../../../../src/app/models/permission-requester";
import { TerminalOutputLine } from "../../../../src/app/models/terminal-output-line";
import { ToolCall } from "../../../../src/app/models/tool-call";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { DrawnRowsFixture } from "../../../fixtures/drawn-rows.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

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

class DrawnPartRow {
  public readonly key: string;
  public readonly request: PermissionRequest;
  public readonly call: ToolCall;
  public readonly deep: ToolCall;
  public readonly lines: readonly TerminalOutputLine[];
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
  new DrawnPart("step", "step rows with no room for their state beside their words", "180px")
];

const SWITCHES: readonly LookSwitch[] = [new LookSwitch("quiet", "call"), new LookSwitch("plain", "call"), new LookSwitch("call", "quiet")];

@Component({
  imports: [PermissionCardComponent, StepRowComponent, TerminalOutputComponent, ToolCallComponent, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Turns" [source]="source" [style.width]="width()" [style.height]="height()">
      <ng-template [nolVirtualRow]="source" let-item>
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
            @default {
              <nol-tool-call [call]="kind() === 'deep' ? item.deep : item.call" [plain]="kind() === 'plain'" [quiet]="kind() === 'quiet'" />
            }
          }
        </div>
      </ng-template>
    </nol-virtual-list>
  `
})
class DrawnPartsHostComponent {
  public readonly kind: WritableSignal<string> = signal("card");
  public readonly width: WritableSignal<string> = signal("400px");
  public readonly height: WritableSignal<string> = signal("1500px");
  public readonly source = new ArrayVirtualListSource(Array.from({ length: 60 }, (_, t) => new DrawnPartRow(t)), t => t.key, 8000);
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
