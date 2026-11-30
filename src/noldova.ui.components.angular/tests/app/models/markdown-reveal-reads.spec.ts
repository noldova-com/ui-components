/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownReveal } from "../../../src/app/models/markdown-reveal";
import { BrowserMediaQueries } from "../../../src/app/services/browser-media-queries";
import { ForcedColorsFixture } from "../../fixtures/forced-colors.fixture";
import { RevealedTextFixture } from "../../fixtures/revealed-text.fixture";

for (const isForced of [false, true])
  describe(isForced ? "MarkdownReveal's reads of the page in forced colors" : "MarkdownReveal's reads of the page", () => {
    let root: HTMLElement;
    let reveal: MarkdownReveal;

    beforeEach(async () => {
      if (isForced)
        await ForcedColorsFixture.activateAsync();
      vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
      root = document.body.appendChild(document.createElement("div"));
      root.appendChild(document.createElement("p")).append("Hello");
      reveal = new MarkdownReveal(root, new BrowserMediaQueries(), document);
    });

    afterEach(async () => {
      reveal.dispose();
      root.remove();
      vi.restoreAllMocks();
      vi.useRealTimers();
      if (isForced)
        await ForcedColorsFixture.resetAsync();
    });

    const renderedAsync = (): Promise<void> => new Promise(resolve => setTimeout(resolve));
    const framesOf = (count: number): void => {
      for (let frame = 0; frame < count; frame++)
        vi.advanceTimersByTime(16);
    };

    it("counts and walks only the block a render adds after those it shows, not the blocks before it, and reveals it", async () => {
      for (let i = 0; i < 200; i++)
        root.appendChild(document.createElement("p")).append("ab");
      reveal.follow(true, false);
      framesOf(1);
      const reads = vi.spyOn(Element.prototype, "classList", "get");

      const added = root.appendChild(document.createElement("p"));
      added.append("more");
      await renderedAsync();
      framesOf(2);
      const looked = reads.mock.calls.length;
      reads.mockRestore();
      reveal.follow(false, false);
      framesOf(60);

      expect([looked < 30, RevealedTextFixture.visible(added)]).toEqual([true, "more"]);
    });
  });
