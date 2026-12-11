/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MarkdownCompareComponent } from "../../../../src/app/components/markdown-compare/markdown-compare.component";
import { MarkdownMarkKind } from "../../../../src/app/enums/markdown-mark-kind";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import type { ChangeSignalFixture } from "../../../fixtures/change-signal.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { MarkdownHighlightsFixture } from "../../../fixtures/markdown-highlights.fixture";

@Component({
  imports: [MarkdownCompareComponent],
  template: `
    <div class="frame" [style.width]="width()">
      <nol-markdown-compare beforeTitle="Your text" afterTitle="New default, changes marked" [before]="before()" [after]="after()"
        [markFrom]="markFrom()" [maxHeight]="maxHeight()"
        [variables]="variables()" />
    </div>
  `
})
class MarkdownCompareHostComponent {
  public readonly width: WritableSignal<string> = signal("40rem");
  public readonly before: WritableSignal<string> = signal("Keep notes in {scratch folder}.");
  public readonly after: WritableSignal<string> = signal(
    "Keep notes and probes in {scratch folder}.\n\n- Write there freely.\n- Example removes it with the chat.");
  public readonly markFrom: WritableSignal<string | null> = signal(
    "Keep notes in {scratch folder}.\n\n- Write there freely.\n- Example removes it with the chat.");
  public readonly maxHeight: WritableSignal<number> = signal(10);
  public readonly variables: WritableSignal<readonly string[]> = signal(["scratch folder"]);
}

describe("MarkdownCompareComponent", () => {
  let fixture: ComponentFixture<MarkdownCompareHostComponent>;
  let marks: ChangeSignalFixture;

  const host = (): MarkdownCompareHostComponent => fixture.componentInstance;
  const all = (selector: string): readonly HTMLElement[] => DomFixture.all(DomFixture.host(fixture), selector);
  const boxes = (): readonly HTMLElement[] => all(".nol-markdown-document");
  const bodies = (): readonly HTMLElement[] => all(".nol-code-block-body");
  const heights = (elements: readonly HTMLElement[]): readonly number[] => elements.map(t => t.getBoundingClientRect().height);
  const remToPixels = (rem: number): number => rem * parseFloat(getComputedStyle(document.documentElement).fontSize);

  const renderAsync = async (): Promise<void> => {
    fixture = TestBed.createComponent(MarkdownCompareHostComponent);
    await fixture.whenStable();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    marks = MarkdownHighlightsFixture.watch();
  });

  afterEach(() => vi.restoreAllMocks());

  it("shows each text under its title, in a document it names, the two side by side", async () => {
    await renderAsync();
    const [first, second] = boxes();

    expect([all(".nol-markdown-compare-title").map(t => t.textContent), boxes().map(t => t.getAttribute("aria-label")), bodies().map(t => t.textContent)])
      .toEqual([["Your text", "New default, changes marked"], ["Your text", "New default, changes marked"], [host().before(), host().after()]]);
    expect([first?.getBoundingClientRect().top === second?.getBoundingClientRect().top,
      (first?.getBoundingClientRect().right ?? 0) <= (second?.getBoundingClientRect().left ?? 0)])
      .toEqual([true, true]);
  });

  it("gives both documents the height of the taller, and caps both at its maximum height, each scrolling on its own", async () => {
    await renderAsync();
    const shorter = heights(boxes());
    const shorterBodies = heights(bodies());

    host().before.set(Array.from({ length: 30 }, (_, index) => `- Mine ${String(index + 1)}`).join("\n"));
    host().after.set(Array.from({ length: 40 }, (_, index) => `- Theirs ${String(index + 1)}`).join("\n"));
    await fixture.whenStable();

    expect([shorter[0] === shorter[1], (shorterBodies[1] ?? 0) < remToPixels(10)]).toEqual([true, true]);
    expect([heights(bodies()), bodies().map(t => t.scrollHeight > t.clientHeight)]).toEqual([[remToPixels(10), remToPixels(10)], [true, true]]);
  });

  it("marks only the second text's changes from the earlier text, and the variables in both", async () => {
    await renderAsync();
    const [first, second] = bodies();
    if (Object.isUndefined(first) || Object.isUndefined(second))
      throw new Error("The compare shows no two documents.");

    await marks.untilAsync(() => expect([MarkdownHighlightsFixture.marked(MarkdownMarkKind.Change, first).join(String.empty),
      MarkdownHighlightsFixture.marked(MarkdownMarkKind.Change, second).join(String.empty),
      MarkdownHighlightsFixture.marked(MarkdownMarkKind.Variable, first).join(String.empty),
      MarkdownHighlightsFixture.marked(MarkdownMarkKind.Variable, second).join(String.empty)])
      .toEqual([String.empty, "and probes ", "{scratch folder}", "{scratch folder}"]));
  });

  it("stacks the two documents where two columns of 16rem don't fit", async () => {
    await renderAsync();

    host().width.set("24rem");
    await fixture.whenStable();
    const [first, second] = boxes();

    expect((first?.getBoundingClientRect().bottom ?? 0) <= (second?.getBoundingClientRect().top ?? 0)).toBe(true);
  });
});
