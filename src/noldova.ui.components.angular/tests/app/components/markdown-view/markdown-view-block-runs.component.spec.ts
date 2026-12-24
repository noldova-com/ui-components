/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MarkdownViewComponent } from "../../../../src/app/components/markdown-view/markdown-view.component";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { Resources } from "../../../../src/resources";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [MarkdownViewComponent],
  template: `<nol-markdown-view [text]="text()" [streaming]="streaming()" [style.width]="width()" />`,
  styles: ":host { display: block; height: 20rem; overflow: auto; }"
})
class MarkdownBlockRunsHostComponent {
  public readonly text: WritableSignal<string> = signal(String.empty);
  public readonly streaming: WritableSignal<boolean> = signal(false);
  public readonly width: WritableSignal<string> = signal("30rem");
}

describe("MarkdownViewComponent's runs of a text's blocks", () => {
  let fixture: ComponentFixture<MarkdownBlockRunsHostComponent>;

  beforeEach(() => {
    AppearanceFixture.apply(DefaultTheme.theme);
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
  });

  afterEach(() => {
    getSelection()?.removeAllRanges();
    AppearanceFixture.reset();
  });

  const kinds = ["A paragraph.", "## A heading", "- one\n- two", "> Quoted.", "| a | b |\n| --- | --- |\n| 1 | 2 |", "```ts\nconst a = 1;\n```", "---"];
  const length = Resources.markdownRunLength;
  const host = (): HTMLElement => DomFixture.host(fixture);
  const runs = (): HTMLElement[] => DomFixture.all(host(), ".nol-markdown-block-run");
  const blocks = (): HTMLElement[] => DomFixture.all(host(), ".nol-markdown-block-run > :not(nol-shell-run-output)");
  const textOf = (count: number, shift: number = 0): string => Array.from({ length: count }, (_, index) => DomFixture.at(kinds, (index + shift) % kinds.length)).join("\n\n");
  const looks = (): string[] => runs().map(t => [getComputedStyle(t).display, getComputedStyle(t).contain].join(" "));
  const places = (): string[] => [DomFixture.one(host(), ".nol-markdown-view"), ...blocks()].map(t => {
    const box = t.getBoundingClientRect();
    return [box.left, box.top, box.width, box.height].map(u => u.toFixed(2)).join(" ");
  });

  // What the text would show if its runs had no boxes.
  function withoutBoxes<T>(read: () => T): T {
    const boxed = runs();
    for (const run of boxed)
      run.style.cssText = "display: contents; contain: none";
    const seen = read();
    for (const run of boxed)
      run.removeAttribute("style");
    return seen;
  }

  async function renderAsync(text: string, width: string = "30rem"): Promise<void> {
    fixture = TestBed.createComponent(MarkdownBlockRunsHostComponent);
    fixture.componentInstance.text.set(text);
    fixture.componentInstance.width.set(width);
    await fixture.whenStable();
  }

  it("marks a run that ends in a paragraph, a list or a quote, and follows its last block as the text grows", async () => {
    const isMarked = (): boolean => runs().at(-1)?.classList.contains("nol-markdown-ends-in-text") ?? false;
    const seen: boolean[] = [];
    await renderAsync(textOf(length));
    for (const kind of [...kinds, "1. one\n2. two"]) {
      fixture.componentInstance.text.set(`${textOf(length)}\n\n${kind}`);
      await fixture.whenStable();
      seen.push(isMarked());
    }

    expect(seen).toEqual([true, false, true, true, false, false, false, true]);
  });

  // A code block draws a second element, for its command's output, so it has a box when it's the only block too.
  for (const width of ["30rem", "fit-content"])
    it(`gives each run of two or more elements a box of its own, with every block and the gap at each box's edge as they'd be without them, whichever kind of block meets the edge, in a view ${width} wide`, async () => {
      for (const count of [1, kinds.length, length * 2 + 5])
        for (let shift = 0; shift < kinds.length; shift++) {
          await renderAsync(textOf(count, shift), width);

          expect(looks()).toEqual(count === 1 && !DomFixture.at(kinds, shift).startsWith("```") ? ["contents none"] : count <= length ? ["flex none"] : ["flex layout", "flex layout", "flex layout"]);
          expect(places()).toEqual(withoutBoxes(places));
          fixture.destroy();
        }
    });

  it("copies the same text from a selection that crosses the edge between two boxes as from a short text", async () => {
    const read = (from: number): string => {
      const [start, end] = [from, from + kinds.length].map(t => DomFixture.firstTextOf(DomFixture.at(blocks(), t)));
      getSelection()?.setBaseAndExtent(DomFixture.present(start), 0, DomFixture.present(end), 1);
      return DomFixture.selection().toString();
    };
    await renderAsync(textOf(kinds.length + 1));
    const short = read(0);
    fixture.destroy();
    await renderAsync(textOf(length * 2));

    expect(short).toBe("A paragraph.\n\nA heading\n\none\ntwo\nQuoted.\n\na\tb\n1\t2\nts\n\n\nconst a = 1;\nA");
    expect(read(length - length % kinds.length)).toBe(short);
  });

  it("copies a text of one paragraph with no more line breaks at its end than without a box", async () => {
    await renderAsync("A paragraph.");
    const read = (): string => {
      getSelection()?.setBaseAndExtent(DomFixture.firstTextOf(host()), 0, document.body, document.body.childNodes.length);
      return DomFixture.selection().toString();
    };
    const copied = read();

    expect(copied).toMatch(/^A paragraph\.\n?$/);
    expect(copied).toBe(withoutBoxes(read));
  });

  it("scrolls to a heading and to a word in a box further up as far as without the boxes", async () => {
    await renderAsync(["## The first title", textOf(length * 2), "A **found** word.", textOf(length)].join("\n\n"));
    const read = (): readonly number[] => [".nol-markdown-heading", "strong"].flatMap(target => (["start", "center", "nearest"] as const).map(block => {
      host().scrollTop = host().scrollHeight;
      DomFixture.one(host(), target).scrollIntoView({ block });
      return host().scrollTop;
    }));
    const boxed = read();

    expect(boxed[0]).toBe(0);
    expect(boxed[3]).toBeGreaterThan(0);
    expect(boxed).toEqual(withoutBoxes(read));
  });

  it("gives a second run its own box when a text being written passes one run's length, and keeps the first one's blocks, the selection and the scroll position", async () => {
    await renderAsync(textOf(length));
    fixture.componentInstance.streaming.set(true);
    await fixture.whenStable();
    const short = looks();
    const [before, first] = [places(), blocks()];
    host().scrollTop = 200;
    // The words written after the browser tells of a selection show at once, without a reveal that hides them first.
    const selected = new Promise(resolve => document.addEventListener(Resources.selectionChangeEvent, resolve, { once: true }));
    getSelection()?.setBaseAndExtent(DomFixture.at(first, 7), 0, DomFixture.at(first, 14), 1);
    await selected;
    const read = (): unknown[] => [DomFixture.selection().toString(), host().scrollTop];
    const held = read();
    fixture.componentInstance.text.set(textOf(length + 2));
    await fixture.whenStable();
    const after = read();
    host().scrollTop = 0;

    expect([short, looks()]).toEqual([["flex none"], ["flex layout", "flex layout"]]);
    expect(after).toEqual(held);
    expect(blocks().slice(0, length).every((t, index) => t === first[index])).toBe(true);
    expect(places().slice(1, length + 1)).toEqual(before.slice(1));
    expect(places()).toEqual(withoutBoxes(places));
  });
});
