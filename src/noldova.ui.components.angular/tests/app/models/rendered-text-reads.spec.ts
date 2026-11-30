/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { RenderedText } from "../../../src/app/models/rendered-text";
import { CodeLinesResources } from "../../../src/app/models/code-lines.resources";
import { RenderedTextResources } from "../../../src/app/models/rendered-text.resources";
import { DomFixture } from "../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../fixtures/forced-colors.fixture";
import { RevealedTextFixture } from "../../fixtures/revealed-text.fixture";

const rendered = (html: string): { root: HTMLElement; text: RenderedText } => {
  const root = document.createElement("div");
  root.innerHTML = html;
  return { root, text: new RenderedText(root) };
};
const visible = (node: Node): string => RevealedTextFixture.visible(node);
const codeOf = (lines: readonly string[]): string => `<pre><code>${lines.map(t => `<span class="${CodeLinesResources.codeLineClass}">${t}</span>`).join(String.empty)}</code></pre>`;

describe("RenderedText's reads of its written text", () => {
  it("walks no code line after the one it reaches again, in a frame that shows more of that line, or after a render that changes the lines after it, adds lines at the code's end or takes them away", () => {
    const { root, text } = rendered(codeOf(["ab\n", "cd\n", "ef\n", "gh\n", "ij\n", "kl"]));
    const code = DomFixture.one(root, "code");
    const lines = (): HTMLElement[] => [...code.children] as HTMLElement[];
    const textOf = (line: number): Text => DomFixture.firstTextOf(DomFixture.at(lines(), line)) as Text;
    const reads = vi.spyOn(CharacterData.prototype, "data", "get");
    const walked = (step: () => void): number[] => {
      reads.mockClear();
      step();
      const read = new Set(reads.mock.contexts);
      return lines().flatMap((t, i) => read.has(t.firstChild) ? [i] : []);
    };
    const render = (line: number, data: string): void => {
      textOf(line).data = data;
      text.restore([textOf(line)]);
    };
    try {
      const entered = walked(() => text.show(1));
      const further = walked(() => text.show(2));
      const grownLast = walked(() => {
        render(5, "klm");
        text.show(2);
      });
      const shown = visible(root);
      const added = walked(() => {
        const line = document.createElement("span");
        line.className = CodeLinesResources.codeLineClass;
        line.append("no");
        textOf(5).data = "klm\n";
        code.append(line);
        text.restore([code, line, textOf(5)]);
        text.show(2);
      });
      const changedMiddle = walked(() => {
        render(3, "GH\n");
        text.show(2);
      });
      const changedFirst = walked(() => {
        render(1, "CD\n");
        text.show(2);
      });
      const changedReached = walked(() => {
        render(0, "AB\n");
        text.show(2);
      });
      const takenAway = walked(() => {
        lines().slice(4).forEach(t => t.remove());
        text.restore([code]);
        text.show(2);
      });
      const back = walked(() => {
        text.show(5);
        text.show(1);
      });
      const final = visible(root);
      text.restore();

      expect([entered, further, grownLast, shown, added]).toEqual([[0, 1, 2, 3, 4, 5], [0], [0, 5], "ab", [0, 5, 6]]);
      expect([changedMiddle, changedFirst, changedReached, takenAway, back]).toEqual([[0, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6], [0], [0, 1, 2, 3], [0, 1, 2, 3]]);
      expect([final, root.textContent]).toEqual(["A", "AB\nCD\nef\nGH\n"]);
    }
    finally {
      reads.mockRestore();
    }
  });
});

for (const isForced of [false, true])
  describe(isForced ? "RenderedText's reads of the page in forced colors" : "RenderedText's reads of the page", () => {
    beforeEach(async () => {
      if (isForced)
        await ForcedColorsFixture.activateAsync();
    });

    afterEach(async () => {
      if (isForced)
        await ForcedColorsFixture.resetAsync();
    });

    it("shows more of a long text without looking again at the blocks before it that it already shows whole, in the element that holds them too, though a render changed a later one", () => {
      const { root, text } = rendered(`<div>${Array.from({ length: 200 }, (_, t) => `<p>${t % 10}${t % 7}</p>`).join("\n")}</div>`);
      text.show(398);
      const last = DomFixture.one(root, "p:last-child");
      last.append(" more");
      text.restore([last, DomFixture.at([...last.childNodes], 1)]);
      const counted = text.count;
      const reads = vi.spyOn(Element.prototype, "classList", "get");

      text.show(402);
      const looked = reads.mock.calls.length;
      reads.mockRestore();

      expect([looked < 10, visible(last), counted]).toEqual([true, "93 m", 405]);
    });

    const countOf = (text: RenderedText, step: () => void): readonly [number, number] => {
      step();
      const reads = vi.spyOn(Element.prototype, "classList", "get");
      try {
        const count = text.count;
        return [count, reads.mock.calls.length];
      }
      finally {
        reads.mockRestore();
      }
    };
    const readsDuring = (step: () => void): number => {
      const reads = vi.spyOn(Element.prototype, "classList", "get");
      try {
        step();
        return reads.mock.calls.length;
      }
      finally {
        reads.mockRestore();
      }
    };

    it("counts again only from the block a render changes, or after the one it adds or takes blocks after, though the blocks end with a comment, as a template's list does", () => {
      const { root, text } = rendered(Array.from({ length: 200 }, (_, t) => `<p>${t % 10}</p>`).join(String.empty));
      const end = root.appendChild(document.createComment("list"));
      const blocks = [...root.querySelectorAll("p")];
      const first = DomFixture.at(blocks, 0);
      const middle = DomFixture.at(blocks, 100);
      const last = DomFixture.at(blocks, 199);
      const added = document.createElement("p");
      added.textContent = "yz";
      const counted = text.count;

      const grown = countOf(text, () => {
        last.append("x");
        text.restore([DomFixture.at([...last.childNodes], 1)]);
      });
      const addedAfter = countOf(text, () => {
        root.insertBefore(added, end);
        text.restore([{ parent: root, after: last, removed: [] }, added]);
      });
      const takenAway = countOf(text, () => {
        added.remove();
        text.restore([{ parent: root, after: last, removed: [added] }]);
      });
      const endTaken = countOf(text, () => {
        end.remove();
        text.restore([{ parent: root, after: last, removed: [end] }]);
      });
      const addedAtEnd = countOf(text, () => {
        root.append(added);
        text.restore([{ parent: root, after: last, removed: [] }, added]);
      });
      const takenBefore = countOf(text, () => {
        const before = middle.previousSibling;
        middle.remove();
        text.restore([{ parent: root, after: before, removed: [middle] }]);
      });

      expect([counted, grown[0], addedAfter[0], takenAway[0], endTaken[0], addedAtEnd[0], takenBefore[0], first.textContent]).toEqual([200, 201, 203, 201, 201, 203, 202, "0"]);
      expect([grown, addedAfter, takenAway, endTaken, addedAtEnd].map(t => t[1] < 10)).toEqual([true, true, true, true, true]);
      expect([takenBefore[1] > 90, takenBefore[1] < 110]).toEqual([true, true]);
    });

    it("counts again from the start when a render changes the first block, or a change it can't place among the blocks it counted", () => {
      const { root, text } = rendered(Array.from({ length: 200 }, (_, t) => `<p>${t % 10}</p>`).join(String.empty));
      const blocks = (): HTMLParagraphElement[] => [...root.querySelectorAll("p")];
      const counted = text.count;

      const changedFirst = countOf(text, () => {
        const first = DomFixture.at(blocks(), 0);
        const old = [...first.childNodes];
        first.textContent = "abc";
        text.restore([{ parent: first, after: null, removed: old }, ...first.childNodes]);
      });
      const lastTakenUntold = countOf(text, () => {
        const last = DomFixture.at(blocks(), 199);
        const before = last.previousSibling;
        last.remove();
        text.restore([{ parent: root, after: before, removed: [] }]);
      });
      const lastTakenUnseen = countOf(text, () => {
        DomFixture.at(blocks(), 198).remove();
        const before = DomFixture.at(blocks(), 197);
        before.append("x");
        text.restore([DomFixture.at([...before.childNodes], 1)]);
      });
      const afterUncounted = countOf(text, () => {
        const unseen = document.createElement("p");
        unseen.textContent = "u";
        const put = document.createElement("p");
        put.textContent = "vw";
        root.insertBefore(unseen, DomFixture.at(blocks(), 100));
        root.insertBefore(put, DomFixture.at(blocks(), 101));
        text.restore([{ parent: root, after: unseen, removed: [] }, put]);
      });

      expect([counted, changedFirst[0], lastTakenUntold[0], lastTakenUnseen[0], afterUncounted[0]]).toEqual([200, 202, 201, 201, 204]);
      expect([changedFirst, lastTakenUntold, lastTakenUnseen, afterUncounted].map(t => t[1] >= 198)).toEqual([true, true, true, true]);
    });

    it("shows a block a render adds after those it shows whole without walking them again", () => {
      const { root, text } = rendered(`<div>${Array.from({ length: 200 }, (_, t) => `<p>${t % 10}${t % 7}</p>`).join(String.empty)}</div>`);
      const blocks = DomFixture.one(root, "div");
      text.show(400);
      const last = blocks.lastChild;
      const added = document.createElement("p");
      added.textContent = "ab";
      blocks.append(added);
      text.restore([{ parent: blocks, after: last, removed: [] }, added]);
      const counted = text.count;

      const looked = readsDuring(() => text.show(401));

      expect([looked < 20, visible(added), counted]).toEqual([true, "a", 402]);
    });

    it("counts again after a render that writes many texts in one block, placing each block around it among its siblings once rather than once for every text", () => {
      const strongs = Array.from({ length: 100 }, (_, t) => `<strong>${t % 10}</strong>`).join(String.empty);
      const { root, text } = rendered(`<p>a</p><div><p>a</p><div><p>a</p><div><p>a</p><p>${strongs}</p><p>z</p></div><p>z</p></div><p>z</p></div><p>z</p>`);
      text.show(text.count);
      const texts = [...root.querySelectorAll("strong")].map(t => DomFixture.firstTextOf(t));
      texts.forEach((t, index) => {
        t.textContent = `${index % 10}x`;
      });
      const compares = vi.spyOn(Node.prototype, "compareDocumentPosition");
      try {
        text.restore(texts);
        const compared = compares.mock.calls.length;

        expect([compared < texts.length, text.count]).toEqual([true, 208]);
      }
      finally {
        compares.mockRestore();
      }
    });

    const shownAfterRender = (before: string, after: string, render: (root: HTMLElement, text: RenderedText) => void): readonly [number, string, string, number, number] => {
      const html = (middle: string): string => `${"<p>a</p>".repeat(100)}${middle}${"<p>b</p>".repeat(100)}<p>streaming</p>`;
      const { root, text } = rendered(html(before));
      const count = text.count;
      text.show(count - 5);
      render(root, text);
      const recounted = text.count;
      const read = readsDuring(() => text.show(count - 4));
      const twin = rendered(html(after));
      const fromStart = readsDuring(() => twin.text.show(count - 4));
      return [recounted - count, visible(root), visible(twin.root), read, fromStart];
    };

    it("shows the text whole up to the reveal, nothing skipped or twice, after a render splits a code line before it into token spans, walking less than from the start", () => {
      const lines = Array.from({ length: 20 }, (_, t) => `l${t % 10}\n`);
      const split = `<span class="${CodeLinesResources.codeLineClass}"><span class="nol-code-variable">l</span><span>5\n</span></span>`;
      const after = codeOf(lines).replace(`<span class="${CodeLinesResources.codeLineClass}">l5\n</span>`, split);
      const [added, shown, twin, read, fromStart] = shownAfterRender(codeOf(lines), after, (root, text) => {
        const line = DomFixture.at([...root.querySelectorAll(`.${CodeLinesResources.codeLineClass}`)], 5);
        const old = [...line.childNodes];
        const variable = document.createElement("span");
        variable.className = "nol-code-variable";
        variable.textContent = "l";
        const rest = document.createElement("span");
        rest.textContent = "5\n";
        line.replaceChildren(variable, rest);
        text.restore([{ parent: line, after: null, removed: old }, variable, rest]);
      });

      expect([added, shown, shown.endsWith("strea"), read < fromStart]).toEqual([0, twin, true, true]);
    });

    it("shows the text whole up to the reveal, nothing skipped or twice, after a render puts a formula in place of one before it, walking less than from the start", () => {
      const formula = `x<span class="${RenderedTextResources.markdownMathClass}"><span>x</span><span>2</span></span>y`;
      const [added, shown, twin, read, fromStart] = shownAfterRender(`<p>${formula}</p>`, `<p>${formula}</p>`, (root, text) => {
        const paragraph = DomFixture.one(root, `p:has(> .${RenderedTextResources.markdownMathClass})`);
        const old = DomFixture.one(paragraph, `.${RenderedTextResources.markdownMathClass}`);
        const before = old.previousSibling;
        const put = document.createElement("span");
        put.className = RenderedTextResources.markdownMathClass;
        put.innerHTML = "<span>x</span><span>2</span>";
        paragraph.replaceChild(put, old);
        text.restore([{ parent: paragraph, after: before, removed: [old] }, put]);
      });

      expect([added, shown, shown.endsWith("strea"), read < fromStart]).toEqual([0, twin, true, true]);
    });

    it("shows more of the text the last frame stopped inside without walking to it, and walks when it moves past or before that text, or after a render or a write over it", () => {
      const { root, text } = rendered(`<div>${Array.from({ length: 200 }, (_, t) => `<p>${t % 10}</p>`).join(String.empty)}<p>abcdef</p></div>`);
      const last = DomFixture.one(root, "p:last-child");
      const reads = vi.spyOn(Element.prototype, "classList", "get");
      const readsOf = (count: number): number => {
        reads.mockClear();
        text.show(count);
        return reads.mock.calls.length;
      };
      try {
        const entered = readsOf(202);
        const within = readsOf(204);
        const shownWithin = visible(last);
        const past = readsOf(206);
        readsOf(203);
        const before = readsOf(150);
        readsOf(203);
        text.restore([]);
        const afterRender = readsOf(204);
        DomFixture.firstTextOf(last).textContent = "abcdefgh";
        const writtenOver = readsOf(205);

        expect([entered > 100, within, shownWithin, past > 0, before > 0, afterRender > 0, writtenOver > 0, visible(last)])
          .toEqual([true, 0, "abcd", true, true, true, true, "abcde"]);
      }
      finally {
        reads.mockRestore();
      }
    });
  });
