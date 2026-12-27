/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { EnvironmentInjector, PLATFORM_ID, createEnvironmentInjector } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { CodeTokenKind } from "../../../src/app/enums/code-token-kind";
import { MarkdownMarkKind } from "../../../src/app/enums/markdown-mark-kind";
import { CodeHighlights } from "../../../src/app/services/code-highlights";
import { MarkdownHighlights } from "../../../src/app/services/markdown-highlights";
import { CodeHighlightsFixture } from "../../fixtures/code-highlights.fixture";

describe("MarkdownHighlights", () => {
  const names = ["nol-markdown-change", "nol-markdown-variable"];
  const rangeIn = (text: Text, start: number, end: number): StaticRange =>
    new StaticRange({ startContainer: text, startOffset: start, endContainer: text, endOffset: end });
  const marked = (name: string): readonly string[] =>
    [...CSS.highlights.get(name) ?? []].map(t => String(t.startContainer.textContent).slice(t.startOffset, t.endOffset));

  it("names a highlight for each kind of mark, registers both, and removes them when it goes", () => {
    TestBed.inject(MarkdownHighlights);
    const registered = names.map(t => CSS.highlights.has(t));

    TestBed.resetTestingModule();

    expect([Object.values(MarkdownMarkKind).map(t => MarkdownHighlights.nameOf(t)), registered, names.some(t => CSS.highlights.has(t))])
      .toEqual([names, [true, true], false]);
  });

  it("draws a variable above the code's colors, also when those register again later", () => {
    TestBed.inject(MarkdownHighlights);
    TestBed.inject(CodeHighlights);

    const code = Object.values(CodeTokenKind).map(t => CSS.highlights.get(CodeHighlights.nameOf(t))?.priority);

    expect([CSS.highlights.get(MarkdownHighlights.nameOf(MarkdownMarkKind.Variable))?.priority, [...new Set(code)]]).toEqual([1, [0]]);
  });

  it("adds ranges to their kind's highlight and takes back only those its removal names", () => {
    const highlights = TestBed.inject(MarkdownHighlights);
    const text = document.createTextNode("keep {notes} here");

    const removeChange = highlights.add(MarkdownMarkKind.Change, [rangeIn(text, 0, 4), rangeIn(text, 13, 17)]);
    const removeVariable = highlights.add(MarkdownMarkKind.Variable, [rangeIn(text, 5, 12)]);
    const added = [marked(names[0] ?? ""), marked(names[1] ?? "")];
    removeChange();

    expect([added, marked(names[0] ?? ""), marked(names[1] ?? "")]).toEqual([[["keep", "here"], ["{notes}"]], [], ["{notes}"]]);
    removeVariable();
    expect(marked(names[1] ?? "")).toEqual([]);
  });

  it.each([["the first", 0], ["the second", 1]])("shares the page's highlights between two Angular roots, and keeps them when %s root goes "
    + "until the other goes too", (_, first) => {
    const parent = TestBed.inject(EnvironmentInjector);
    const roots = [createEnvironmentInjector([MarkdownHighlights], parent), createEnvironmentInjector([MarkdownHighlights], parent)];
    const text = document.createTextNode("keep notes");
    const removals = roots.map((root, index) =>
      root.get(MarkdownHighlights).add(MarkdownMarkKind.Change, [index === 0 ? rangeIn(text, 0, 4) : rangeIn(text, 5, 10)]));
    const both = marked(names[0] ?? "");
    const gone = roots[first];
    const kept = roots[1 - first];
    if (Object.isUndefined(gone) || Object.isUndefined(kept))
      throw new Error("Two roots are needed.");

    removals[first]?.();
    gone.destroy();
    const afterOne = [names.map(t => CSS.highlights.has(t)), marked(names[0] ?? "")];
    kept.destroy();

    expect([both, afterOne, names.some(t => CSS.highlights.has(t))])
      .toEqual([["keep", "notes"], [[true, true], [first === 0 ? "notes" : "keep"]], false]);
  });

  it("registers and adds nothing without the CSS Highlight API, or outside a browser, as when a page is prerendered", () => {
    const text = document.createTextNode("keep");
    const scoped = createEnvironmentInjector([{ provide: PLATFORM_ID, useValue: "server" }, MarkdownHighlights], TestBed.inject(EnvironmentInjector));
    const server = scoped.get(MarkdownHighlights);
    server.add(MarkdownMarkKind.Change, [rangeIn(text, 0, 4)])();
    const serverRegistered = names.some(t => CSS.highlights.has(t));
    scoped.destroy();
    TestBed.resetTestingModule();
    CodeHighlightsFixture.withoutHighlightApi();

    const remove = TestBed.inject(MarkdownHighlights).add(MarkdownMarkKind.Change, [rangeIn(text, 0, 4)]);
    remove();

    expect([serverRegistered, names.some(t => CSS.highlights.has(t))]).toEqual([false, false]);
  });
});
