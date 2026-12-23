/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";

import { CodeTokenKind } from "../../../../src/app/enums/code-token-kind";
import { CodeLines } from "../../../../src/app/models/code-lines";
import { CodeToken } from "../../../../src/app/models/code-token";
import { CodeHighlights } from "../../../../src/app/services/code-highlights";
import { CodeBlockHarness } from "../../../fixtures/code-block-harness.fixture";

describe("CodeBlockComponent's reads of the selection", () => {
  const harness = new CodeBlockHarness();
  const { renderAsync, changeAsync, controlTokens, tokenSpans } = harness;

  beforeEach(harness.configure);

  afterEach(harness.resetAsync);

  it("reads the selection once when its lines turn into spans together with no selection on the page, not once a line, since each read after a line's change lays the page out", async () => {
    const code = "const a = 1;\nconst b = 2;\nconst c = 3;\nconst d = 4;\n";
    controlTokens(t => [...t.matchAll(/const/gu)].map(m => new CodeToken(m.index, "const", CodeTokenKind.Keyword)));
    await renderAsync();
    await changeAsync(() => {
      harness.host.language.set(null);
      harness.host.streaming.set(true);
      harness.host.code.set(code);
    });
    getSelection()?.removeAllRanges();
    const reads = vi.spyOn(document, "getSelection");

    await changeAsync(() => harness.host.language.set("TypeScript"));
    const settled = [reads.mock.calls.length, tokenSpans()];

    expect(settled).toEqual([1, 4]);
  });

  it("reads no selection as it writes its first lines, since none stands in lines that aren't there yet", () => {
    const text = document.createElement("code");
    const reads = vi.spyOn(document, "getSelection");

    new CodeLines(document, TestBed.inject(CodeHighlights)).show(text, "const a = 1;\nconst b = 2;", [new CodeToken(0, "const", CodeTokenKind.Keyword)], true);

    expect([reads.mock.calls.length, text.textContent]).toEqual([0, "const a = 1;\nconst b = 2;"]);
  });
});
