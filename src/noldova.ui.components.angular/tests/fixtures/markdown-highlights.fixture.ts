/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";

import { MarkdownMarkKind } from "../../src/app/enums/markdown-mark-kind";
import { MarkdownHighlights } from "../../src/app/services/markdown-highlights";
import { ChangeSignalFixture } from "./change-signal.fixture";

// A Markdown document's marks are CSS custom highlights, which change nothing in the document, so a spec waits for them on the document's
// own calls: the signal fires each time the page's MarkdownHighlights adds ranges or takes them back, once the call has returned.
export class MarkdownHighlightsFixture {
  public static watch(): ChangeSignalFixture {
    const changes = new ChangeSignalFixture();
    const highlights = TestBed.inject(MarkdownHighlights);
    const add = highlights.add.bind(highlights);
    vi.spyOn(highlights, "add").mockImplementation((kind, ranges) => {
      const remove = add(kind, ranges);
      queueMicrotask(() => changes.fire());
      return () => {
        remove();
        queueMicrotask(() => changes.fire());
      };
    });
    return changes;
  }

  // The text of each range of a kind's highlight inside a root, in the order of the document, from text nodes still in it.
  public static marked(kind: MarkdownMarkKind, root: HTMLElement): readonly string[] {
    const placeOf = (range: AbstractRange): number => {
      const before = document.createRange();
      before.setStart(root, 0);
      before.setEnd(range.startContainer, range.startOffset);
      return before.toString().length;
    };
    return [...CSS.highlights.get(MarkdownHighlights.nameOf(kind)) ?? []]
      .filter(t => t.startContainer.isConnected && root.contains(t.startContainer))
      .sort((a, b) => placeOf(a) - placeOf(b))
      .map(t => String(t.startContainer.textContent).slice(t.startOffset, t.endOffset));
  }
}
