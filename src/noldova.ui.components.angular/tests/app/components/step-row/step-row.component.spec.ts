/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { StepRowComponent } from "../../../../src/app/components/step-row/step-row.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

class ShownRow {
  public readonly label: string;
  public readonly excerpt: string | null;
  public readonly hasMore: boolean;
  public readonly end: string | null;

  public constructor(label: string, excerpt: string | null = null, hasMore: boolean = true, end: string | null = null) {
    this.label = label;
    this.excerpt = excerpt;
    this.hasMore = hasMore;
    this.end = end;
  }
}

@Component({
  imports: [StepRowComponent],
  template: `
    <div [style.width]="width()">
      <ol style="margin: 0; padding: 0 0 0 0.75rem; list-style: none">
        @for (row of rows(); track $index) {
          <li>
            <nol-step-row [label]="row.label" [excerpt]="row.excerpt" [hasMore]="row.hasMore" [live]="live()">
              @if (row.end; as end) { <span nolStepRowEnd style="white-space: nowrap">{{ end }}</span> }
              <p style="margin: 0">The body</p>
            </nol-step-row>
          </li>
        }
      </ol>
    </div>
  `
})
class StepRowHostComponent {
  public readonly width: WritableSignal<string> = signal("60rem");
  public readonly live: WritableSignal<boolean> = signal(false);
  public readonly rows: WritableSignal<readonly ShownRow[]> = signal([]);
}

describe("StepRowComponent", () => {
  const long = "Please check the three release downloads, tell me which of them is missing, and then compare their names with the manifest";
  let fixture: ComponentFixture<StepRowHostComponent>;
  let host: StepRowHostComponent;

  beforeEach(() => {
    AppearanceFixture.apply();
  });

  afterEach(() => {
    AppearanceFixture.reset();
  });

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the step rows", () => all(".nol-step-row, .nol-step-row-title, .nol-step-row-arrow")
      .map(t => `${t.className} ${t.getBoundingClientRect().left} ${t.getBoundingClientRect().width}`).join(), async () => {
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  async function renderAsync(rows: readonly ShownRow[], width: string = "60rem"): Promise<void> {
    fixture = TestBed.createComponent(StepRowHostComponent);
    host = fixture.componentInstance;
    host.rows.set(rows);
    host.width.set(width);
    await settleAsync();
  }

  function all(selector: string): readonly HTMLElement[] {
    return DomFixture.all(DomFixture.host(fixture), selector);
  }

  function rowAt(index: number): HTMLElement {
    return DomFixture.at(all("li > .nol-step-row"), index);
  }

  function partOf(row: HTMLElement, selector: string): HTMLElement {
    return DomFixture.one(row, selector);
  }

  function arrows(): readonly number[] {
    return all("li .nol-step-row-arrow").filter(t => getComputedStyle(t).visibility === "visible" && t.offsetWidth > 0)
      .map(t => Math.round(t.getBoundingClientRect().right));
  }

  it("puts each arrow right after its own words", async () => {
    await renderAsync([new ShownRow("Read"), new ShownRow("Check the release downloads"), new ShownRow("From Carol", "Two of three pass.")]);

    const gaps = all(".nol-step-row-arrow").map(t => t.getBoundingClientRect().left - (DomFixture.present(t.previousElementSibling?.lastElementChild).getBoundingClientRect().right));

    expect(gaps.map(t => t >= 0 && t < 6)).toEqual([true, true, true]);
  });

  it("cuts the label in a narrow row, so what follows the arrow keeps its width", async () => {
    await renderAsync([new ShownRow("Check the release downloads once more", null, true, "Failed, exit 1")]);
    const state = partOf(rowAt(0), "[nolStepRowEnd]").getBoundingClientRect().width;

    host.width.set("18rem");
    await settleAsync();

    const end = partOf(rowAt(0), "[nolStepRowEnd]").getBoundingClientRect();
    const title = partOf(rowAt(0), ".nol-step-row-title");
    expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
    expect(end.width).toBeCloseTo(state, 0);
    expect(end.right).toBeLessThanOrEqual(rowAt(0).getBoundingClientRect().right + 1);
  });

  it("moves what follows the arrow below the label where both don't fit", async () => {
    await renderAsync([new ShownRow("Run the tests", null, true, "Move to the background now")], "14rem");

    const row = rowAt(0);

    expect(partOf(row, "[nolStepRowEnd]").getBoundingClientRect().top).toBeGreaterThanOrEqual(partOf(row, ".nol-step-row-toggle").getBoundingClientRect().bottom);
    expect(partOf(row, ".nol-step-row-title").scrollWidth).toBe(partOf(row, ".nol-step-row-title").clientWidth);
  });

  it("keeps its arrow where it was when a row opens, and shows its whole label and its body", async () => {
    await renderAsync([new ShownRow(long), new ShownRow("Read")], "24rem");
    const before = arrows();
    const closed = rowAt(0).getBoundingClientRect().height;

    partOf(rowAt(0), "button").click();
    await settleAsync();

    const title = partOf(rowAt(0), ".nol-step-row-title");
    expect(arrows().map((t, index) => Math.abs(t - DomFixture.at(before, index)) <= 1)).toEqual([true, true]);
    expect(partOf(rowAt(0), "button").getAttribute("aria-expanded")).toBe("true");
    expect(partOf(rowAt(0), ".nol-step-row-body").hidden).toBe(false);
    expect(partOf(rowAt(0), ".nol-step-row-body").getBoundingClientRect().left).toBeCloseTo(title.getBoundingClientRect().left, 0);
    expect(rowAt(0).getBoundingClientRect().height).toBeGreaterThan(closed + 18);
  });

  it("gives a short message no arrow, lets it use the line, and gives it one once it's cut", async () => {
    await renderAsync([new ShownRow("To Dan", long, false)], "70rem");
    const isButton = (): boolean => partOf(rowAt(0), ".nol-step-row-toggle").tagName === "BUTTON";
    const whole = isButton();
    const shown = arrows().length;

    host.width.set("30rem");
    await settleAsync();
    const cut = isButton();
    host.width.set("70rem");
    await settleAsync();

    expect([whole, cut, isButton()]).toEqual([false, true, false]);
    expect(shown).toBe(0);
  });

  it("closes an open row with nothing more to show once its words fit again, and not before", async () => {
    await renderAsync([new ShownRow(long, null, false), new ShownRow("To Dan", long, false), new ShownRow(long, null, false, "Done"), new ShownRow("To Dan", long, false, "Done")], "30rem");
    const states = (): string => [0, 1, 2, 3].map(t => partOf(rowAt(t), ".nol-step-row-toggle").getAttribute("aria-expanded") ?? "static").join();
    for (const index of [0, 1, 2, 3])
      partOf(rowAt(index), "button").click();
    await settleAsync();
    const opened = states();

    host.width.set("36rem");
    await settleAsync();
    const wider = states();
    host.width.set("80rem");
    await settleAsync();

    expect([opened, wider, states()]).toEqual(["true,true,true,true", "true,true,true,true", "static,static,static,static"]);
    expect(arrows()).toEqual([]);
  });

  it("settles at every width while a cut row is open", async () => {
    await renderAsync([new ShownRow("To Dan", long, false, "Done")], "30rem");
    partOf(rowAt(0), "button").click();
    const tags: string[] = [];

    for (let width = 30; width <= 70; width += 0.5) {
      host.width.set(`${width}rem`);
      await settleAsync();
      tags.push(partOf(rowAt(0), ".nol-step-row-toggle").tagName);
    }

    expect([tags[0], tags.at(-1), tags.indexOf("SPAN") > tags.lastIndexOf("BUTTON")]).toEqual(["BUTTON", "SPAN", true]);
  });

  it("keeps the keyboard focus on a row that gains or loses its arrow", async () => {
    await renderAsync([new ShownRow("To Dan", long, false), new ShownRow("Read")], "30rem");
    const focused = (): string => `${document.activeElement?.tagName} ${document.activeElement === partOf(rowAt(0), ".nol-step-row-toggle")}`;
    partOf(rowAt(0), "button").focus();
    const seen = [focused()];

    for (const width of ["70rem", "30rem"]) {
      host.width.set(width);
      await settleAsync();
      seen.push(focused());
    }
    partOf(rowAt(1), "button").focus();
    host.width.set("70rem");
    await settleAsync();

    expect(seen).toEqual(["BUTTON true", "SPAN true", "BUTTON true"]);
    expect(document.activeElement).toBe(partOf(rowAt(1), "button"));
  });

  it("gives a message with a line break an arrow, however short it is", async () => {
    await renderAsync([new ShownRow("To Dan", "One\nTwo", false)]);

    expect(partOf(rowAt(0), ".nol-step-row-toggle").tagName).toBe("BUTTON");
  });

  it("cuts the excerpt before the label, and leaves it out while the row is open, with the arrow right after the label", async () => {
    await renderAsync([new ShownRow("From Carol", long)], "20rem");
    const title = partOf(rowAt(0), ".nol-step-row-title");
    const excerpt = partOf(rowAt(0), ".nol-step-row-excerpt");
    const cut = [title, excerpt].map(t => t.scrollWidth > t.clientWidth);

    partOf(rowAt(0), "button").click();
    await settleAsync();

    expect(cut).toEqual([false, true]);
    expect(getComputedStyle(partOf(rowAt(0), ".nol-step-row-excerpt")).visibility).toBe("hidden");
    const arrow = partOf(rowAt(0), ".nol-step-row-arrow").getBoundingClientRect();
    expect(arrow.left + arrow.width / 2 - title.getBoundingClientRect().right).toBeCloseTo(12, 0);
  });

  it("marks a live row with a dot centered on the list's start", async () => {
    await renderAsync([new ShownRow("Run the tests")]);
    const before = all(".nol-step-row-dot").length;

    host.live.set(true);
    await settleAsync();

    const dot = DomFixture.one(DomFixture.host(fixture), ".nol-step-row-dot").getBoundingClientRect();
    expect(before).toBe(0);
    expect(dot.left + dot.width / 2).toBeCloseTo(DomFixture.one(DomFixture.host(fixture), "ol").getBoundingClientRect().left, 0);
  });
});
