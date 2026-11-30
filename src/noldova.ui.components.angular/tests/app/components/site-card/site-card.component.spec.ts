/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, PLATFORM_ID, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { onTestFinished } from "vitest";
import { page } from "vitest/browser";

import { SiteCardGridComponent } from "../../../../src/app/components/site-card/site-card-grid.component";
import { SiteCardComponent } from "../../../../src/app/components/site-card/site-card.component";
import { SiteSectionComponent } from "../../../../src/app/components/site-section/site-section.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import type { IconName } from "../../../../src/app/models/icon-name";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { HangLimitFixture } from "../../../fixtures/hang-limit.fixture";

@Component({
  imports: [SiteCardComponent, SiteCardGridComponent, SiteSectionComponent],
  template: `
    <nol-site-section title="Features" headingId="features">
    <nol-site-card-grid>
      <nol-site-card [icon]="icon()" [index]="index()" [title]="title" [text]="text()"><div class="picture">Picture</div></nol-site-card>
      <nol-site-card icon="group" index="02" title="The right teammate." text="Give an agent a role." />
      <nol-site-card icon="difference" index="03" title="See the changes." text="Approve what they do." />
      <nol-site-card title="Take it back." [text]="null"><span nolSiteCardText>Press <kbd>Ctrl+Z</kbd> to take it back.</span><div class="picture">Second picture</div></nol-site-card>
    </nol-site-card-grid>
    </nol-site-section>
  `
})
class SiteCardHostComponent {
  public readonly title = "One chat,\nevery agent.";
  public readonly icon = signal<IconName | null>("forum");
  public readonly index = signal<string | null>("01");
  public readonly text = signal<string | null>("Each agent reads the same chat.");
}

// Seven cards in a grid of four columns, as a site's features: four and three on a wide screen.
@Component({
  imports: [SiteCardComponent, SiteCardGridComponent],
  template: `
    <nol-site-card-grid [columns]="4">
      @for (card of cards; track card) {
        <nol-site-card [title]="card" />
      }
    </nol-site-card-grid>
  `
})
class SiteCardColumnsHostComponent {
  public readonly cards: readonly string[] = ["One", "Two", "Three", "Four", "Five", "Six", "Seven"];
}

// Three cards with an action each in a three-column grid: on a tablet's two columns the first two share a row, a short
// text beside a long one, and the third spans the row alone.
@Component({
  imports: [SiteCardComponent, SiteCardGridComponent],
  template: `
    <nol-site-card-grid [columns]="3">
      <nol-site-card title="Short." text="Approve what they do."><div class="action">Download</div></nol-site-card>
      <nol-site-card title="Long." [text]="long"><div class="action">Download</div></nol-site-card>
      <nol-site-card title="Spanning." [text]="spanning()"><div class="action">Download</div></nol-site-card>
    </nol-site-card-grid>
  `
})
class SiteCardSpanHostComponent {
  public readonly long = "Every agent reads the same chat, so the one you ask next already knows what the last one did, which files it touched and "
    + "why, which answers you approved and which you sent back, and what is still waiting on you before the work goes on.";
  public readonly spanning = signal("Approve what they do.");
}

// Cards in the default grid, as many as a page gives, so it can take one away, or in as many columns as it sets.
@Component({
  imports: [SiteCardComponent, SiteCardGridComponent],
  template: `
    <nol-site-card-grid [columns]="columns()">
      @for (card of cards(); track card) {
        <nol-site-card [title]="card" text="Approve what they do." />
      }
    </nol-site-card-grid>
  `
})
class SiteCardDefaultHostComponent {
  public readonly cards = signal<readonly string[]>(["One", "Two", "Three"]);
  public readonly columns = signal<number | null>(null);
}

// Cards projecting blocks with their own margins, with text and without: a larger top margin than the space over it, a
// smaller one, and two blocks whose margins meet.
@Component({
  imports: [SiteCardComponent, SiteCardGridComponent],
  template: `
    <nol-site-card-grid [columns]="1">
      <nol-site-card title="Larger." text="Approve what they do."><div class="first" style="margin: 2rem 0 1rem">First</div><div class="second" style="margin-top: 1.5rem">Second</div></nol-site-card>
      <nol-site-card title="Smaller." text="Approve what they do."><div class="first" style="margin-top: 0.5rem">First</div></nol-site-card>
      <nol-site-card title="Larger, no text." [text]="null"><div class="first" style="margin-top: 2rem">First</div></nol-site-card>
      <nol-site-card title="Smaller, no text." [text]="null"><div class="first" style="margin-top: 0.25rem">First</div></nol-site-card>
    </nol-site-card-grid>
  `
})
class SiteCardMarginHostComponent {
}

// Cards in the default grid in a container of the page's own, outside any section, as a page's shell holds them.
@Component({
  imports: [SiteCardComponent, SiteCardGridComponent],
  template: `
    <div class="frame" style="container-type: inline-size">
      <nol-site-card-grid>
        <nol-site-card icon="forum" index="01" title="One." text="Each agent reads the same chat." />
        <nol-site-card icon="group" index="02" title="Two." text="Give an agent a role." />
      </nol-site-card-grid>
    </div>
  `
})
class SiteCardFrameHostComponent {
}

// A window width, the columns a four-column grid sets that wide and the columns its seventh card spans.
class GridWidth {
  public readonly width: number;
  public readonly columns: number;
  public readonly lastSpan: number;

  public constructor(width: number, columns: number, lastSpan: number) {
    this.width = width;
    this.columns = columns;
    this.lastSpan = lastSpan;
  }
}

describe("SiteCardComponent", () => {
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  let fixture: ComponentFixture<SiteCardHostComponent>;

  async function renderAsync(change: (host: SiteCardHostComponent) => void = () => undefined, mode: ThemeMode = ThemeMode.Light): Promise<void> {
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    fixture = TestBed.createComponent(SiteCardHostComponent);
    change(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const grid = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-site-card-grid");
  const cards = (): HTMLElement[] => DomFixture.all(grid(), "nol-site-card");
  const first = (): HTMLElement => DomFixture.at(cards(), 0);
  const part = (selector: string): HTMLElement => DomFixture.one(first(), selector);
  const box = (selector: string): DOMRect => part(selector).getBoundingClientRect();
  const rem = (value: number): number => AppearanceFixture.toPixels(value);
  const color = (mode: ThemeMode, key: string): string => AppearanceFixture.readColor(DefaultTheme.theme, mode, key);

  afterEach(async () => {
    AppearanceFixture.reset();
    await page.viewport(windowWidth, windowHeight);
  });

  for (const size of [new GridWidth(1280, 4, 2), new GridWidth(900, 2, 2), new GridWidth(375, 1, 1)]) {
    it(`sets seven cards in ${size.columns} equal columns 1.25rem apart, the last spanning ${size.lastSpan} to its row's end, in a four-column grid at ${size.width} pixels`, async () => {
      await page.viewport(size.width, 800);
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
      const other = TestBed.createComponent(SiteCardColumnsHostComponent);
      other.detectChanges();
      await other.whenStable();
      const area = DomFixture.one(DomFixture.host(other), "nol-site-card-grid").getBoundingClientRect();
      const boxes = DomFixture.all(DomFixture.host(other), "nol-site-card").map(t => t.getBoundingClientRect());
      const column = (area.width - rem(1.25) * (size.columns - 1)) / size.columns;
      const last = DomFixture.at(boxes, boxes.length - 1);

      expect(new Set(boxes.map(t => Math.round(t.left))).size).toBe(size.columns);
      for (const box of boxes.slice(0, -1))
        AppearanceFixture.expectPixels(box.width, column);
      AppearanceFixture.expectPixels(last.width, column * size.lastSpan + rem(1.25) * (size.lastSpan - 1));
      AppearanceFixture.expectPixels(last.right, area.right);
      AppearanceFixture.expectPixels(last.top, DomFixture.at(boxes, (boxes.length - 1) - ((boxes.length - 1) % size.columns)).top);
      other.destroy();
    });
  }

  describe("in the default grid", () => {
    let other: ComponentFixture<SiteCardDefaultHostComponent>;

    async function renderDefaultAsync(width: number): Promise<void> {
      await page.viewport(width, 800);
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
      other = TestBed.createComponent(SiteCardDefaultHostComponent);
      other.detectChanges();
      await other.whenStable();
    }

    // Each row's cards, by their left and right edges, from the grid's left edge.
    const rows = (): number[][][] => {
      other.detectChanges();
      const area = DomFixture.one(DomFixture.host(other), "nol-site-card-grid").getBoundingClientRect();
      const lines = new Map<number, number[][]>();
      for (const box of DomFixture.all(DomFixture.host(other), "nol-site-card").map(t => t.getBoundingClientRect()))
        lines.set(Math.round(box.top), [...lines.get(Math.round(box.top)) ?? [], [box.left - area.left, box.right - area.left]]);
      return [...lines.values()];
    };

    // A row of cards spanning these columns of equal tracks 1.25rem apart, from the row's start.
    const across = (tracks: number, spans: readonly number[]): number[][] => {
      const area = DomFixture.one(DomFixture.host(other), "nol-site-card-grid").getBoundingClientRect().width;
      const column = (area - rem(1.25) * (tracks - 1)) / tracks;
      let start = 0;
      return spans.map(t => {
        const left = start * (column + rem(1.25));
        start += t;
        return [left, left + column * t + rem(1.25) * (t - 1)];
      });
    };

    // The rows hold as many cards as the expected rows, each card's edges within layout rounding of its expected edges.
    const expectRows = (expected: readonly number[][][]): void => {
      const actual = rows();
      expect(actual.map(t => t.length)).toEqual(expected.map(t => t.length));
      actual.forEach((row, index) => row.forEach((edges, card) => edges.forEach((edge, side) =>
        AppearanceFixture.expectPixels(edge, DomFixture.at(DomFixture.at(DomFixture.at(expected, index), card), side)))));
    };

    afterEach(() => other.destroy());

    for (const width of [640, 768])
      it(`sets three cards in two columns, the third spanning the second row, at ${width / 16}rem`, async () => {
        await renderDefaultAsync(width);

        expectRows([across(2, [1, 1]), across(2, [2])]);
      });

    it("sets three cards in three columns on one row at 64rem", async () => {
      await renderDefaultAsync(1024);

      expectRows([across(3, [1, 1, 1])]);
    });

    it("spans the third card over the second row as the server renders it, with no script run, at 48rem", async () => {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: "server" }] });
      vi.stubGlobal("ngServerMode", true);
      onTestFinished(() => {
        vi.unstubAllGlobals();
      });
      await renderDefaultAsync(768);

      expectRows([across(2, [1, 1]), across(2, [2])]);
    });

    it("spans a fourth card over the second row of three columns at 64rem", async () => {
      await renderDefaultAsync(1024);
      other.componentInstance.cards.set(["One", "Two", "Three", "Four"]);
      other.detectChanges();
      await other.whenStable();

      expectRows([across(3, [1, 1, 1]), across(3, [3])]);
    });

    it("keeps a lone card one column wide, with its text's least height, at 48rem", async () => {
      await renderDefaultAsync(768);
      other.componentInstance.cards.set(["One"]);
      other.detectChanges();
      await other.whenStable();

      expectRows([across(1, [1])]);
      AppearanceFixture.expectPixels(DomFixture.one(DomFixture.host(other), ".nol-site-card-text").getBoundingClientRect().height, rem(4.625));
    });

    it("sets its columns again when the window narrows, from three cards on a row to the third spanning the second", async () => {
      await renderDefaultAsync(1024);
      await page.viewport(768, 800);

      await vi.waitFor(() => expectRows([across(2, [1, 1]), across(2, [2])]), HangLimitFixture.wait);
    });

    it("spans the last card again when a fourth card goes, at 48rem", async () => {
      await renderDefaultAsync(768);
      other.componentInstance.cards.set(["One", "Two", "Three", "Four"]);
      other.detectChanges();
      await other.whenStable();

      expectRows([across(2, [1, 1]), across(2, [1, 1])]);
      other.componentInstance.cards.set(["One", "Two", "Three"]);
      other.detectChanges();
      await other.whenStable();

      expectRows([across(2, [1, 1]), across(2, [2])]);
    });

    it("leaves the last card the span its columns give when a page changes its columns, at 1280 pixels", async () => {
      await renderDefaultAsync(1280);
      other.componentInstance.cards.set(["One", "Two", "Three", "Four", "Five", "Six", "Seven"]);
      other.componentInstance.columns.set(6);
      other.detectChanges();
      await other.whenStable();

      expectRows([across(6, [1, 1, 1, 1, 1, 1]), across(6, [6])]);
      other.componentInstance.columns.set(4);
      other.detectChanges();
      await other.whenStable();

      expectRows([across(4, [1, 1, 1, 1]), across(4, [1, 1, 2])]);
    });
  });

  describe("with an action under each card's text", () => {
    const spanningText = "Each agent reads the same chat, so the one you ask next already knows what the last one did. It sees which files "
      + "were touched and why, which answers you approved and which you sent back, and what is still waiting on you. You approve a "
      + "change before it lands, take back the one you regret, and hand the rest to whoever is free next, without saying it all again.";
    let span: ComponentFixture<SiteCardSpanHostComponent>;

    async function renderSpanAsync(width: number, spanning: string): Promise<HTMLElement[]> {
      await page.viewport(width, 800);
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
      span = TestBed.createComponent(SiteCardSpanHostComponent);
      span.componentInstance.spanning.set(spanning);
      span.detectChanges();
      await span.whenStable();
      return DomFixture.all(DomFixture.host(span), "nol-site-card");
    }

    const lineLengths = (element: HTMLElement): number[] => {
      const nodes: Node[] = [];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (walker.nextNode())
        nodes.push(walker.currentNode);
      const lines = new Map<number, number>();
      for (const node of nodes)
        for (let index = 0; index < (node.textContent ?? "").length; index++) {
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          for (const rect of [...range.getClientRects()].slice(0, 1))
            lines.set(Math.round(rect.top), (lines.get(Math.round(rect.top)) ?? 0) + 1);
        }
      return [...lines.values()];
    };

    afterEach(() => span.destroy());

    it("keeps a spanning card's text to a 36em measure, at most 75 characters a line, at 900 pixels", async () => {
      const card = DomFixture.at(await renderSpanAsync(900, spanningText), 2);
      const text = DomFixture.one(card, ".nol-site-card-text");
      const lines = lineLengths(text);

      expect(card.getBoundingClientRect().width).toBeGreaterThan(rem(29.25) * 1.5);
      AppearanceFixture.expectPixels(text.getBoundingClientRect().width, rem(0.8125 * 36));
      expect(lines.length).toBeGreaterThan(3);
      expect(Math.max(...lines)).toBeLessThanOrEqual(75);
    });

    it("draws a spanning card's short text with no least height over its action, and keeps it in a card beside another, at 900 pixels", async () => {
      const boxes = await renderSpanAsync(900, "Approve what they do.");
      const textToAction = (card: HTMLElement): number =>
        DomFixture.one(card, ".action").getBoundingClientRect().top - DomFixture.one(card, ".nol-site-card-text").getBoundingClientRect().top;

      AppearanceFixture.expectPixels(textToAction(DomFixture.at(boxes, 2)), rem(0.8125 * 1.8 + 0.8125));
      expect(textToAction(DomFixture.at(boxes, 0))).toBeGreaterThanOrEqual(rem(4.625 + 0.8125) - 1);
    });

    for (const size of [new GridWidth(900, 2, 2), new GridWidth(1280, 3, 1)])
      it(`ends each of the ${size.columns} cards of a row with its action on the card's bottom edge, a short card's room over the action, at ${size.width} pixels`, async () => {
        const boxes = (await renderSpanAsync(size.width, "Approve what they do.")).slice(0, size.columns);
        const actions = boxes.map(t => DomFixture.one(t, ".action").getBoundingClientRect());
        const texts = boxes.map(t => DomFixture.one(t, ".nol-site-card-text"));
        const ends = texts.map(t => {
          const range = document.createRange();
          range.selectNodeContents(t);
          return range.getBoundingClientRect().bottom;
        });

        expect(new Set(boxes.map(t => Math.round(t.getBoundingClientRect().top))).size).toBe(1);
        for (const [index, card] of boxes.entries())
          AppearanceFixture.expectPixels(DomFixture.at(actions, index).bottom,
            card.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(card).borderBottomWidth));
        expect(new Set(actions.map(t => Math.round(t.top))).size).toBe(1);
        expect(new Set(texts.map(t => Math.round(t.getBoundingClientRect().top))).size).toBe(1);
        expect(DomFixture.at(actions, 0).top - DomFixture.at(ends, 0)).toBeGreaterThan(DomFixture.at(actions, 1).top - DomFixture.at(ends, 1) + rem(1));
      });
  });

  it("keeps the larger of the space under the text or title and a projected block's top margin, and collapses the projected blocks' margins, at 1280 pixels", async () => {
    await page.viewport(1280, 800);
    AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
    const other = TestBed.createComponent(SiteCardMarginHostComponent);
    onTestFinished(() => other.destroy());
    other.detectChanges();
    await other.whenStable();
    const boxes = DomFixture.all(DomFixture.host(other), "nol-site-card");
    const edge = (index: number, selector: string): DOMRect => DomFixture.one(DomFixture.at(boxes, index), selector).getBoundingClientRect();
    const textEm = Number.parseFloat(getComputedStyle(DomFixture.one(DomFixture.at(boxes, 1), ".nol-site-card-text")).fontSize);

    AppearanceFixture.expectPixels(edge(0, ".first").top - edge(0, ".nol-site-card-text").bottom, rem(2));
    AppearanceFixture.expectPixels(edge(0, ".second").top - edge(0, ".first").bottom, rem(1.5));
    AppearanceFixture.expectPixels(edge(1, ".first").top - edge(1, ".nol-site-card-text").bottom, textEm);
    AppearanceFixture.expectPixels(edge(2, ".first").top - edge(2, "h3").bottom, rem(2));
    AppearanceFixture.expectPixels(edge(3, ".first").top - edge(3, "h3").bottom, rem(0.875));
  });

  for (const size of [new GridWidth(1180, 2, 1), new GridWidth(820, 2, 1)])
    it(`takes its title size and insets by the section's width, not the narrower default grid's, at ${size.width} pixels`, async () => {
      await page.viewport(size.width, 800);
      await renderAsync();
      // A grid inset from its section, as a site's shell sets it.
      grid().style.marginInline = "3rem";
      const section = DomFixture.one(DomFixture.host(fixture), "nol-site-section").getBoundingClientRect().width;
      const isWide = section >= rem(68.75);
      const isNarrow = !isWide && section >= rem(47.5);

      expect([isWide || isNarrow, grid().getBoundingClientRect().width < (isWide ? rem(68.75) : rem(47.5)), isWide]).toEqual([true, true, size.width === 1180]);
      AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(part("h3")).fontSize), rem(isWide ? 1.5 : 1.375));
      AppearanceFixture.expectPixels(box(".nol-site-card-icon").left - first().getBoundingClientRect().left, rem(isWide ? 1.6875 : 1.25) + 1);
      AppearanceFixture.expectPixels(box(".nol-site-card-icon").top - first().getBoundingClientRect().top, rem(1.6875) + 1);
      AppearanceFixture.expectPixels(box("h3").top - box(".nol-site-card-head").bottom, rem(2.125));
      expect(box(".nol-site-card-text").height).toBeGreaterThanOrEqual(rem(4.625) - 1 / 32);
    });

  for (const width of [1280, 375])
    it(`takes its spacing and title size by the width of the container it is in, outside any section, at ${width} pixels`, async () => {
      await page.viewport(width, 800);
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
      const other = TestBed.createComponent(SiteCardFrameHostComponent);
      onTestFinished(() => other.destroy());
      other.detectChanges();
      await other.whenStable();
      const frame = DomFixture.one(DomFixture.host(other), ".frame").getBoundingClientRect();
      const card = DomFixture.at(DomFixture.all(DomFixture.host(other), "nol-site-card"), 0);
      const inset = DomFixture.one(card, ".nol-site-card-icon").getBoundingClientRect().left - card.getBoundingClientRect().left;
      const isPhone = frame.width < rem(47.5);

      expect(isPhone).toBe(width === 375);
      AppearanceFixture.expectPixels(inset, (isPhone ? Math.min(rem(1.5625), frame.width * 0.06) : rem(1.6875)) + 1);
      AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(DomFixture.one(card, "h3")).fontSize), rem(isPhone ? 1.6875 : 1.5));
      AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(DomFixture.one(card, ".nol-site-card-text")).minHeight), isPhone ? 0 : rem(4.625));
    });

  for (const width of [1150, 800])
    it(`takes its spacing and title size by the width of the container around a grid inset from it, as a site's shell insets it, outside any section, at ${width} pixels`, async () => {
      await page.viewport(width, 800);
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
      const other = TestBed.createComponent(SiteCardFrameHostComponent);
      onTestFinished(() => other.destroy());
      const inset = DomFixture.one(DomFixture.host(other), "nol-site-card-grid");
      inset.style.marginInline = "2.5rem";
      other.detectChanges();
      await other.whenStable();
      const frame = DomFixture.one(DomFixture.host(other), ".frame").getBoundingClientRect().width;
      const card = DomFixture.at(DomFixture.all(DomFixture.host(other), "nol-site-card"), 0);
      const edge = card.getBoundingClientRect();
      const at = (selector: string): DOMRect => DomFixture.one(card, selector).getBoundingClientRect();
      const isWide = frame >= rem(68.75);
      const isNarrow = !isWide && frame >= rem(47.5);

      expect([isWide || isNarrow, inset.getBoundingClientRect().width < (isWide ? rem(68.75) : rem(47.5)), isWide]).toEqual([true, true, width === 1150]);
      AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(DomFixture.one(card, "h3")).fontSize), rem(isWide ? 1.5 : 1.375));
      AppearanceFixture.expectPixels(at(".nol-site-card-icon").left - edge.left, rem(isWide ? 1.6875 : 1.25) + 1);
      AppearanceFixture.expectPixels(at(".nol-site-card-icon").top - edge.top, rem(1.6875) + 1);
      AppearanceFixture.expectPixels(at("h3").top - at(".nol-site-card-head").bottom, rem(2.125));
      expect(at(".nol-site-card-text").height).toBeGreaterThanOrEqual(rem(4.625) - 1 / 32);
    });

  it("draws each card as an article with its icon, index, title, text and content, the icon hidden from assistive tech", async () => {
    await renderAsync();

    expect([first().getAttribute("role"), part(".nol-site-card-icon").textContent, part(".nol-site-card-icon").getAttribute("aria-hidden"), part(".nol-site-card-index").textContent,
      part("h3").innerText, part(".nol-site-card-text").textContent, part(".picture").textContent]).toEqual([
      "article", "forum", "true", "01", "One chat,\nevery agent.", "Each agent reads the same chat.", "Picture"]);
  });

  it("starts with the title when the card has no icon, index or text", async () => {
    await renderAsync(t => {
      t.icon.set(null);
      t.index.set(null);
      t.text.set(null);
    });

    expect([DomFixture.maybe(first(), ".nol-site-card-head"), getComputedStyle(part(".nol-site-card-text")).display]).toEqual([null, "none"]);
    AppearanceFixture.expectPixels(box("h3").top - first().getBoundingClientRect().top, rem(1.6875) + 1);
  });

  for (const mode of AppearanceFixture.modes) {
    it(`draws the text a site projects, in the card text's own style and place, before the card's content, ${mode}`, async () => {
      await renderAsync(undefined, mode);
      const card = DomFixture.at(cards(), 3);
      const text = DomFixture.one(card, ".nol-site-card-text");
      const style = getComputedStyle(text);

      expect([text.textContent, DomFixture.one(text, "[nolSiteCardText]").parentElement === text, style.color, style.fontSize, style.lineHeight]).toEqual([
        "Press Ctrl+Z to take it back.", true, color(mode, "text-muted"), getComputedStyle(part(".nol-site-card-text")).fontSize, getComputedStyle(part(".nol-site-card-text")).lineHeight]);
      AppearanceFixture.expectPixels(text.getBoundingClientRect().top - DomFixture.one(card, "h3").getBoundingClientRect().bottom,
        part(".nol-site-card-text").getBoundingClientRect().top - box("h3").bottom);
      expect(DomFixture.one(card, ".picture").getBoundingClientRect().top).toBeGreaterThanOrEqual(text.getBoundingClientRect().bottom);
    });
  }

  it("keeps the row over the title when the card has only an index", async () => {
    await renderAsync(t => t.icon.set(null));

    expect([DomFixture.maybe(first(), ".nol-site-card-icon"), part(".nol-site-card-index").textContent]).toEqual([null, "01"]);
  });

  for (const mode of AppearanceFixture.modes) {
    it(`draws on the panel color with a border, the icon in the accent color, the index and text muted and the title in the title color, ${mode}`, async () => {
      await renderAsync(undefined, mode);
      const card = getComputedStyle(first());

      expect([card.backgroundColor, card.borderTopColor, card.borderTopWidth, card.borderTopLeftRadius, getComputedStyle(part(".nol-site-card-icon")).color,
        getComputedStyle(part(".nol-site-card-index")).color, getComputedStyle(part("h3")).color, getComputedStyle(part(".nol-site-card-text")).color]).toEqual([
        color(mode, "panel"), color(mode, "border"), "1px", `${rem(0.75)}px`, color(mode, "accent"), color(mode, "text-muted"), color(mode, "setting-title"), color(mode, "text-muted")]);
    });

    it(`sets the cards side by side, as tall as each other, each with its icon and index on one row over the title, at 1280 pixels, ${mode}`, async () => {
      await page.viewport(1280, 800);
      await renderAsync(undefined, mode);
      // The three data cards share the first row; the fourth wraps to the next.
      const boxes = cards().slice(0, 3).map(t => t.getBoundingClientRect());
      const card = DomFixture.at(boxes, 0);
      const icon = box(".nol-site-card-icon");

      expect(new Set(boxes.map(t => Math.round(t.top))).size).toBe(1);
      expect(new Set(boxes.map(t => Math.round(t.height))).size).toBe(1);
      AppearanceFixture.expectPixels(DomFixture.at(boxes, 1).left - card.right, rem(1.25));
      AppearanceFixture.expectPixels(icon.left - card.left, rem(1.6875) + 1);
      AppearanceFixture.expectPixels(icon.top - card.top, rem(1.6875) + 1);
      AppearanceFixture.expectPixels(icon.width, rem(1.4375));
      AppearanceFixture.expectPixels(card.right - box(".nol-site-card-index").right, rem(1.6875) + 1);
      AppearanceFixture.expectPixels(box("h3").top - box(".nol-site-card-head").bottom, rem(2.125));
      AppearanceFixture.expectPixels(box("h3").left, icon.left);
      AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(part("h3")).fontSize), rem(1.5));
    });

    it(`stacks the cards across the grid at 375 pixels, ${mode}`, async () => {
      await page.viewport(375, 800);
      await renderAsync(undefined, mode);
      const boxes = cards().map(t => t.getBoundingClientRect());
      const outer = grid().getBoundingClientRect();
      const card = DomFixture.at(boxes, 0);

      expect(boxes.every(t => Math.abs(t.width - outer.width) < 1 / 32)).toBe(true);
      AppearanceFixture.expectPixels(DomFixture.at(boxes, 1).top - card.bottom, rem(1.25));
      // The card's spacing follows the width of the section it is in.
      const section = DomFixture.one(DomFixture.host(fixture), "nol-site-section").getBoundingClientRect();
      AppearanceFixture.expectPixels(box(".nol-site-card-icon").left - card.left, Math.min(rem(1.5625), section.width * 0.06) + 1);
      AppearanceFixture.expectPixels(box("h3").top - box(".nol-site-card-head").bottom, rem(1.5));
      AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(part("h3")).fontSize), rem(1.6875));
    });
  }
});
