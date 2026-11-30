/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ErrorHandler, PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { CodeBlockComponent } from "../../../../src/app/components/code-block/code-block.component";
import { ShellRunOutputComponent } from "../../../../src/app/components/code-block/shell-run-output.component";
import { ResizeTokens } from "../../../../src/app/models/resize-tokens";
import { CodeHighlighter } from "../../../../src/app/services/code-highlighter";
import { provideCodeHighlightingWorker } from "../../../../src/app/services/provide-code-highlighting-worker";
import { CodeLinesResources } from "../../../../src/app/models/code-lines.resources";
import { CodeBlockHarness } from "../../../fixtures/code-block-harness.fixture";
import { CountingResizeObserversFixture } from "../../../fixtures/counting-resize-observers.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

const CODE = "npm install\n\nnpm test\n";

class PrerenderedBlock {
  public readonly lines: readonly (string | null)[];
  public readonly hasCode: boolean;
  public readonly skipsHydration: boolean;

  public constructor(lines: readonly (string | null)[], hasCode: boolean, skipsHydration: boolean) {
    this.lines = lines;
    this.hasCode = hasCode;
    this.skipsHydration = skipsHydration;
  }
}

@Component({
  imports: [CodeBlockComponent, ShellRunOutputComponent],
  template: `
    <div #area>
      <nol-code-block #block [code]="code" language="Shell" />
      <nol-shell-run-output [codeBlock]="block" [area]="area" />
    </div>
  `
})
class CodeBlockServerHostComponent {
  protected readonly code: string = CODE;
}

describe("CodeBlockComponent on the server", () => {
  const harness = new CodeBlockHarness();
  let observers: CountingResizeObserversFixture;

  beforeEach(() => {
    harness.configure();
    observers = new CountingResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: "server" }, { provide: ResizeTokens.observers, useValue: observers }] });
    vi.stubGlobal("ngServerMode", true);
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await harness.resetAsync();
  });

  async function renderAsync(): Promise<PrerenderedBlock> {
    const fixture = TestBed.createComponent(CodeBlockServerHostComponent);
    await fixture.whenStable();
    const block = DomFixture.one(DomFixture.host(fixture), "nol-code-block");
    const lines = DomFixture.all(block, `code > .${CodeLinesResources.codeLineClass}`).map(t => t.textContent);
    const html = block.outerHTML;
    fixture.destroy();
    return new PrerenderedBlock(lines, html.includes("npm install"), html.includes("ngskiphydration"));
  }

  it("renders its code as lines in the HTML and observes no sizes when it is prerendered", async () => {
    const rendered = await renderAsync();

    expect([rendered.lines, rendered.hasCode, rendered.skipsHydration, observers.count]).toEqual([["npm install\n", "\n", "npm test\n"], true, true, 0]);
  });

  it("asks the highlighter for no tokens when it is prerendered", async () => {
    const tokensAsync = vi.spyOn(TestBed.inject(CodeHighlighter), "tokensAsync");

    const rendered = await renderAsync();

    expect([rendered.lines, rendered.hasCode, rendered.skipsHydration, tokensAsync.mock.calls]).toEqual([["npm install\n", "\n", "npm test\n"], true, true, []]);
  });

  it("starts no highlighting worker and reports no failure when it is prerendered", async () => {
    const start = vi.fn<() => Worker>(() => {
      throw new Error("A prerendered block started the highlighting worker.");
    });
    TestBed.configureTestingModule({ providers: [provideCodeHighlightingWorker(start)] });
    const handleError = vi.spyOn(TestBed.inject(ErrorHandler), "handleError").mockImplementation(() => undefined);

    const rendered = await renderAsync();

    expect([rendered.lines, rendered.hasCode, rendered.skipsHydration, start.mock.calls, handleError.mock.calls]).toEqual([["npm install\n", "\n", "npm test\n"], true, true, [], []]);
  });
});
