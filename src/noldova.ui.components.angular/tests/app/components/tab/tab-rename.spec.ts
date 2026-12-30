/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { cdp, userEvent } from "vitest/browser";

import { TabComponent } from "../../../../src/app/components/tab/tab.component";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [TabComponent],
  template: `
    <div role="tablist" class="row" style="display: flex">
      @for (label of labels(); track $index) {
        <nol-tab icon="description" badge="3 unread" [badgeCount]="3" [label]="label" [selected]="$index === renamed" [editing]="editing() && $index === renamed"
          (labelKept)="keep($event)" (labelCancelled)="editing.set(false)" />
      }
    </div>
  `
})
class TabRowHostComponent {
  public readonly labels = signal<readonly string[]>(["zsh"]);
  public readonly editing = signal(false);
  public renamed: number = 0;

  public keep(name: string): void {
    this.labels.update(t => t.map((label, index) => index === this.renamed ? name : label));
    this.editing.set(false);
  }
}

class TabLook {
  public readonly shape: string | null;
  public readonly textSize: number;

  public constructor(shape: string | null, textSize: number) {
    this.shape = shape;
    this.textSize = textSize;
  }
}

describe("TabComponent while it is renamed", () => {
  const long = "Shell architecture review: the module contract, runtime boundaries and what the window may cache between restarts";
  const middle = "Release notes draft";
  let fixture: ComponentFixture<TabRowHostComponent>;
  let host: TabRowHostComponent;

  beforeEach(() => TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] }));

  beforeEach(() => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(TabRowHostComponent);
    host = fixture.componentInstance;
  });

  afterEach(() => AppearanceFixture.reset());

  function row(): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), ".row");
  }

  function tab(): HTMLElement {
    return DomFixture.at(DomFixture.all(row(), "nol-tab"), host.renamed);
  }

  function field(): HTMLInputElement {
    return DomFixture.oneOf(tab(), "input.nol-tab-field", HTMLInputElement);
  }

  function widthOf(element: Element): number {
    return element.getBoundingClientRect().width;
  }

  function places(): readonly (readonly number[])[] {
    return DomFixture.all(row(), "nol-tab").map(t => [t.getBoundingClientRect().left, widthOf(t)]);
  }

  function partWidths(): readonly number[] {
    return [".nol-tab-icon", "nol-view-badge", ".nol-tab-close"].map(t => widthOf(DomFixture.one(tab(), t)));
  }

  // How far the first and last part of a tab lie from its edges.
  function partEdges(element: HTMLElement): Readonly<Record<"start" | "end", number>> {
    const box = element.getBoundingClientRect();
    return {
      start: DomFixture.one(element, ".nol-tab-icon").getBoundingClientRect().left - box.left,
      end: box.right - DomFixture.one(element, ".nol-tab-action").getBoundingClientRect().right
    };
  }

  function measureText(text: string): number {
    const probe = document.createElement("span");
    probe.style.cssText = "position: absolute; white-space: pre";
    probe.style.font = getComputedStyle(field()).font;
    probe.textContent = text;
    document.body.append(probe);
    const width = widthOf(probe);
    probe.remove();
    return width;
  }

  function expectWhole(): void {
    const [box, view] = [tab().getBoundingClientRect(), row().getBoundingClientRect()];
    expect(box.left).toBeGreaterThan(view.left - 1);
    expect(box.right).toBeLessThan(view.right + 1);
  }

  async function settleAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function startAsync(label: string, width: string): Promise<void> {
    host.labels.set([label]);
    row().style.width = width;
    await settleAsync();
    host.editing.set(true);
    await settleAsync();
  }

  async function typeAsync(keys: string): Promise<void> {
    await userEvent.keyboard(keys);
    await settleAsync();
  }

  for (const { shape, textSize } of [new TabLook(null, 100), new TabLook("pill", 100), new TabLook(null, 200), new TabLook("pill", 200)])
    describe(`with the ${shape ?? "default"} shape at ${textSize}% text size`, () => {
      beforeEach(async () => {
        document.documentElement.style.fontSize = `${textSize}%`;
        if (Object.isNull(shape))
          document.documentElement.removeAttribute("data-nol-tab-shape");
        else
          document.documentElement.setAttribute("data-nol-tab-shape", shape);
        await settleAsync();
      });

      it("opens a short name's field at a quarter of the largest width, and goes back to the old width on Escape", async () => {
        await startAsync("zsh", "200rem");
        const smallest = AppearanceFixture.measureLook("tab-max-width") / 4;
        const [opened, parts] = [widthOf(tab()), partWidths()];

        expect(measureText("zsh")).toBeLessThan(smallest);
        AppearanceFixture.expectPixels(widthOf(field()), smallest);

        await typeAsync(middle);
        expect(widthOf(tab())).toBeGreaterThan(opened);
        await typeAsync("{Escape}");
        const old = widthOf(tab());
        host.editing.set(true);
        await settleAsync();

        AppearanceFixture.expectPixels(widthOf(tab()) - old, smallest - measureText("zsh"));
        expect(partWidths()).toEqual(parts);
      });

      it("is as wide as the typed text, spaces included, without scrolling it, and keeps that width on Enter", async () => {
        await startAsync("zsh", "200rem");
        const parts = partWidths();
        const rest = widthOf(tab()) - widthOf(field());

        for (const text of [middle, `${middle}  `, "Release notes"]) {
          await typeAsync(`{ControlOrMeta>}a{/ControlOrMeta}${text}`);
          AppearanceFixture.expectPixels(widthOf(field()), measureText(text));
          AppearanceFixture.expectPixels(widthOf(tab()) - widthOf(field()), rest);
          expect([field().value, field().scrollLeft, field().scrollWidth > field().clientWidth]).toEqual([text, 0, false]);
        }
        expect(partWidths()).toEqual(parts);
        const typed = widthOf(tab());
        await typeAsync("{Enter}");

        expect(host.labels()).toEqual(["Release notes"]);
        AppearanceFixture.expectPixels(widthOf(tab()), typed);
      });

      it("stops at the largest width with a long name, whose text scrolls in the field", async () => {
        await startAsync("zsh", "200rem");
        await typeAsync(long);

        AppearanceFixture.expectPixels(widthOf(tab()), AppearanceFixture.measureLook("tab-max-width"));
        expect(field().scrollLeft).toBeGreaterThan(0);
        expect(row().scrollWidth).toBe(row().clientWidth);
      });

      it("keeps an emptied field's smallest width and its height", async () => {
        await startAsync(middle, "200rem");
        const [height, line] = [tab().getBoundingClientRect().height, field().getBoundingClientRect().height];
        await typeAsync("{Backspace}");

        expect(field().value).toBe("");
        AppearanceFixture.expectPixels(widthOf(field()), AppearanceFixture.measureLook("tab-max-width") / 4);
        AppearanceFixture.expectPixels(tab().getBoundingClientRect().height, height);
        AppearanceFixture.expectPixels(field().getBoundingClientRect().height, line);
      });

      it("moves no tab on Enter while the row has room", async () => {
        host.renamed = 1;
        host.labels.set([middle, "zsh", middle]);
        row().style.width = "200rem";
        await settleAsync();
        host.editing.set(true);
        await settleAsync();
        await typeAsync(middle);
        const typed = places();
        await typeAsync("{Enter}");

        expect(host.labels()).toEqual([middle, middle, middle]);
        expect(places()).toEqual(typed);
      });

      it("keeps its room in a full row whose other tabs give way, goes back on Escape, and shares it again in one move on Enter", async () => {
        host.renamed = 2;
        host.labels.set([middle, middle, "zsh", middle, middle]);
        row().style.width = "calc(var(--nol-tab-max-width) * 2.25)";
        await settleAsync();
        const old = places();
        host.editing.set(true);
        await settleAsync();
        const other = DomFixture.at(DomFixture.all(row(), "nol-tab"), 0);
        const before = widthOf(other);
        await typeAsync(middle);

        AppearanceFixture.expectPixels(widthOf(field()), measureText(middle));
        expect(widthOf(other)).toBeLessThan(before);
        expectWhole();
        await typeAsync("{Escape}");
        expect(places()).toEqual(old);

        host.editing.set(true);
        await settleAsync();
        await typeAsync(`${middle}{Enter}`);
        for (const each of DomFixture.all(row(), "nol-tab"))
          AppearanceFixture.expectPixels(widthOf(each), widthOf(row()) / 5);
      });

      it("leaves the other tabs the room of their icon, badge and close button in a narrow row, which then scrolls", async () => {
        host.renamed = 2;
        host.labels.set([middle, middle, "zsh", middle, middle]);
        row().style.cssText = "display: flex; overflow-x: auto; width: 200rem";
        await settleAsync();
        const roomy = partEdges(DomFixture.one(row(), "nol-tab"));
        row().style.width = "28rem";
        await settleAsync();
        host.editing.set(true);
        await settleAsync();
        await typeAsync(long);

        AppearanceFixture.expectPixels(widthOf(tab()), AppearanceFixture.measureLook("tab-max-width"));
        expect(row().scrollWidth).toBeGreaterThan(row().clientWidth);
        expectWhole();
        for (const each of DomFixture.all(row(), "nol-tab").filter(t => t !== tab())) {
          const edges = partEdges(each);
          AppearanceFixture.expectPixels(edges.start, roomy.start);
          AppearanceFixture.expectPixels(edges.end, roomy.end);
        }
        const parts = DomFixture.all(row(), ".nol-tab-icon, nol-view-badge, .nol-tab-action").map(t => t.getBoundingClientRect()).flatMap(t => [t.left, t.right]);
        expect(parts).toEqual(parts.toSorted((first, second) => first - second));
      });

      it("keeps the spaces inside a name, and its width, on Enter", async () => {
        await startAsync("zsh", "200rem");
        await typeAsync("Release    notes");
        const typed = widthOf(tab());
        await typeAsync("{Enter}");

        expect(host.labels()).toEqual(["Release    notes"]);
        AppearanceFixture.expectPixels(widthOf(tab()), typed);
      });

      it("keeps a title with a line break on one line, at rest and in the field", async () => {
        await startAsync("Release notes draft", "200rem");
        host.editing.set(false);
        await settleAsync();
        const plain = tab().getBoundingClientRect();
        host.labels.set(["Release notes\r\ndraft"]);
        await settleAsync();
        const resting = tab().getBoundingClientRect();
        host.editing.set(true);
        await settleAsync();

        expect(field().value).toBe("Release notes draft");
        for (const box of [resting, tab().getBoundingClientRect()]) {
          AppearanceFixture.expectPixels(box.width, plain.width);
          AppearanceFixture.expectPixels(box.height, plain.height);
        }
      });

      it("stays whole in view in a row that scrolls", async () => {
        host.renamed = 3;
        host.labels.set([middle, middle, middle, "zsh", middle]);
        row().style.cssText = "display: flex; overflow-x: auto; width: calc(var(--nol-tab-max-width) * 1.25)";
        await settleAsync();
        for (const each of DomFixture.all(row(), "nol-tab"))
          each.style.flexShrink = "0";
        host.editing.set(true);
        await settleAsync();
        expectWhole();
        const scrolled = row().scrollLeft;
        await typeAsync(long);

        expect(row().scrollLeft).toBeGreaterThan(scrolled);
        expectWhole();
      });
    });

  it("grows with right-to-left text", async () => {
    const text = "הערות לגרסה הבאה של המסוף";
    await startAsync("zsh", "200rem");
    await typeAsync(text);

    expect(field().value).toBe(text);
    AppearanceFixture.expectPixels(widthOf(field()), measureText(text));
  });

  it("grows with an input method's unfinished text", async () => {
    const text = "リリースノートの下書き";
    await startAsync("zsh", "200rem");
    await cdp().send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
    await settleAsync();

    expect(field().value).toBe(text);
    expect(measureText(text)).toBeGreaterThan(AppearanceFixture.measureLook("tab-max-width") / 4);
    AppearanceFixture.expectPixels(widthOf(field()), measureText(text));
  });

  it("shows no tooltip with the old title over a long one", async () => {
    await startAsync(long, "200rem");
    await userEvent.hover(tab());
    await settleAsync();
    await new Promise(resolve => requestAnimationFrame(resolve));

    expect(document.querySelector(".cdk-overlay-container nol-tooltip")).toBeNull();
    expect(tab().getAttribute("aria-label")).toContain(long);
  });
});
