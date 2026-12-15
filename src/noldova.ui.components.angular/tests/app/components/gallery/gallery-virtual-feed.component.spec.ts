/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { LiveAnnouncer } from "@angular/cdk/a11y";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { onTestFinished } from "vitest";

import { GalleryResources } from "../../../../src/app/components/gallery/gallery-resources";
import { GalleryVirtualFeedComponent } from "../../../../src/app/components/gallery/gallery-virtual-feed.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { Resources } from "../../../../src/resources";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { MotionFixture } from "../../../fixtures/motion.fixture";
import { PressFixture } from "../../../fixtures/press.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

class FeedStart {
  public readonly isFirstShown: boolean;
  public readonly busy: string | null;
  public readonly status: Element | null;

  public constructor(isFirstShown: boolean, busy: string | null, status: Element | null) {
    this.isFirstShown = isFirstShown;
    this.busy = busy;
    this.status = status;
  }
}

class NewestTop {
  public readonly scrollTop: number;
  public readonly time: string | undefined;
  public readonly size: string | null | undefined;

  public constructor(scrollTop: number, time: string | undefined, size: string | null | undefined) {
    this.scrollTop = scrollTop;
    this.time = time;
    this.size = size;
  }
}

describe("GalleryVirtualFeedComponent", () => {
  let fixture: ComponentFixture<GalleryVirtualFeedComponent>;

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the feeds' rows and scroll", () => JSON.stringify([...DomFixture.host(fixture).querySelectorAll<HTMLElement>(".nol-virtual-list-viewport")]
      .map(t => [t.querySelectorAll("[data-nol-row]").length, t.scrollHeight, t.scrollTop])), async () => {
      await fixture.whenStable();
      await new Promise<void>(t => requestAnimationFrame(() => setTimeout(t)));
    });
    await fixture.whenStable();
  }

  // Each list 6rem tall rather than 24rem, so a test renders a few rows of each list's messages, with Markdown and code, rather than a screen of them;
  // a test that reads only some cells hides the others, whose lists then lay out no rows.
  async function renderAsync(...cells: readonly string[]): Promise<void> {
    const style = document.createElement("style");
    const others = cells.length === 0 ? String.empty : `nol-gallery-cell:not(${cells.map(t => `[aria-label="${t}"]`).join(", ")}) { display: none !important; }`;
    style.textContent = `.nol-gallery-feed-list { height: 6rem !important; } ${others}`;
    document.head.append(style);
    onTestFinished(() => style.remove());
    AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
    fixture = TestBed.createComponent(GalleryVirtualFeedComponent);
    await settleAsync();
  }

  async function renderOnSourceAsync(...cells: readonly string[]): Promise<TestTimeSource> {
    const source = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: source }] });
    await renderAsync(...cells);
    return source;
  }

  const element = (): HTMLElement => DomFixture.host(fixture);
  const feed = (): HTMLElement => DomFixture.one(element(), "[role=feed]");
  const viewport = (): HTMLElement => DomFixture.one(element(), ".nol-virtual-list-viewport");
  const articles = (): HTMLElement[] => [...viewport().querySelectorAll<HTMLElement>("[role=article]")];
  const last = (): HTMLElement => DomFixture.present(articles().find(t => t.getAttribute("aria-posinset") === t.getAttribute("aria-setsize")));
  const stream = (): HTMLButtonElement => DomFixture.oneOf(element(), ".nol-gallery-feed > button", HTMLButtonElement);
  const textOf = (message: HTMLElement | undefined, selector: string): string | undefined => message?.querySelector(selector)?.textContent?.trim();

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(() => {
    AppearanceFixture.reset();
  });

  it("shows a conversation of 10,000 messages at its end, each named by its author and time, with code among them, its specimen filling the component's box", async () => {
    await renderAsync(GalleryResources.text.defaultState);
    const box = element().getBoundingClientRect();
    const specimen = DomFixture.one(element(), ":scope > nol-gallery-specimen").getBoundingClientRect();
    const name = document.getElementById(last().getAttribute("aria-labelledby") ?? String.empty);

    expect([feed().getAttribute("aria-label"), last().getAttribute("aria-setsize"), name?.textContent?.startsWith("Sample Author 8, ")]).toEqual(["Gallery conversation", "10000", true]);
    expect([!Object.isNull(feed().querySelector("nol-code-block")), articles().length < 40, Math.round(viewport().scrollHeight - viewport().clientHeight - viewport().scrollTop)]).toEqual([true, true, 0]);
    expect([specimen.top - box.top, box.bottom - specimen.bottom, specimen.left - box.left, box.right - specimen.right]).toEqual([0, 0, 0, 0]);
  });

  it("streams a reply word by word at its end, which the feed follows and marks busy meanwhile, and the message announces its end politely", async () => {
    await MotionFixture.reduceForTestAsync();
    const source = await renderOnSourceAsync(GalleryResources.text.defaultState);
    const announceAsync = vi.spyOn(TestBed.inject(LiveAnnouncer), "announce");
    const ticking = source.timerCount;

    PressFixture.click(stream());
    source.advance(3900);
    await settleAsync();
    const feed = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "[role=feed]");
    const streaming = [announceAsync.mock.calls.length, textOf(last(), ".nol-message-status > span"), feed().getAttribute("aria-busy")];
    source.advance(100);
    await settleAsync();
    const text = textOf(last(), "nol-markdown-view") ?? String.empty;

    expect([last().getAttribute("aria-setsize"), text.split(" ").length, last().querySelector(".nol-message-status"), source.timerCount - ticking]).toEqual(["10001", 40, null, 0]);
    expect([streaming, Math.round(viewport().scrollHeight - viewport().clientHeight - viewport().scrollTop), announceAsync.mock.calls]).toEqual([
      [0, "Writing", "true"], 0, [[`Assistant: ${Resources.messageCompleteText}`, "polite"]]
    ]);
    expect(feed().getAttribute("aria-busy")).toBe("false");
  });

  it("reads older messages at a local store's speed, and shows a slow source in a cell of its own, marked with a class of its own, whose feed stays busy without a loading line once a read has taken 250 ms", async () => {
    const source = await renderOnSourceAsync(GalleryResources.text.defaultState, GalleryResources.text.virtualFeedSlow);
    const cell = (caption: string): HTMLElement => DomFixture.one(element(), `.nol-gallery-specimen[aria-label="Virtual feed"] nol-gallery-cell[aria-label="${caption}"]`);
    const fast = cell("Default");
    const slow = cell("Slow source");
    const shown = (list: HTMLElement): FeedStart => new FeedStart(
      !Object.isNull(list.querySelector("[aria-posinset=\"1\"] nol-message")), DomFixture.one(list, "[role=feed]").getAttribute("aria-busy"), list.querySelector(".nol-virtual-list-status")
    );
    for (const list of [fast, slow]) {
      const feed = DomFixture.one(list, ".nol-virtual-list-viewport");
      feed.dispatchEvent(new WheelEvent("wheel"));
      feed.scrollTop = 0;
    }
    await settleAsync();

    source.advance(GalleryResources.feedReadDelay);
    await settleAsync();
    const quick = shown(fast);
    source.advance(Resources.virtualListSlowRead);
    await settleAsync();
    const waiting = [shown(fast), shown(slow)];
    source.advance(GalleryResources.feedSlowDelay);
    await settleAsync();

    expect([quick, waiting, shown(slow)]).toEqual([new FeedStart(true, "false", null), [new FeedStart(true, "false", null), new FeedStart(false, "true", null)], new FeedStart(true, "false", null)]);
    expect([fast.querySelector(".nol-gallery-feed-slow"), slow.querySelector("nol-virtual-list")?.classList.contains("nol-gallery-feed-slow")]).toEqual([null, true]);
  });

  it("shows a newest-first feed at its top, where a row added at the top shows", async () => {
    await renderAsync(GalleryResources.text.virtualFeedNewest);
    const cell = DomFixture.one(element(), ".nol-gallery-specimen[aria-label=\"Virtual feed\"] nol-gallery-cell[aria-label=\"Newest first\"]");
    const shown = (): NewestTop => {
      const first = cell.querySelector<HTMLElement>("[role=article][aria-posinset=\"1\"]");
      return new NewestTop(DomFixture.one(cell, ".nol-virtual-list-viewport").scrollTop, textOf(first ?? undefined, "time"), first?.getAttribute("aria-setsize"));
    };
    const opened = shown();

    PressFixture.click(DomFixture.oneOf(cell, ".nol-gallery-feed > button", HTMLButtonElement));
    await settleAsync();

    expect([opened.scrollTop, opened.time === "now", opened.size, cell.querySelector("nol-virtual-list")?.classList.contains("nol-gallery-feed-newest")]).toEqual([0, false, "200", true]);
    expect(shown()).toEqual(new NewestTop(0, "now", "201"));
  });

  it("fits each feed cell's feed, list and button in a cell narrower than the list's 30rem", async () => {
    await renderAsync();
    element().style.width = "20rem";
    await settleAsync();
    const cells = [...element().querySelectorAll<HTMLElement>("nol-gallery-cell")].filter(t => !Object.isNull(t.querySelector(".nol-gallery-feed-list")));
    const outside = cells.flatMap(cell => {
      const box = cell.getBoundingClientRect();
      return [...cell.querySelectorAll<HTMLElement>(".nol-gallery-feed, .nol-gallery-feed-list, .nol-gallery-feed > button")]
        .filter(t => t.getBoundingClientRect().left < box.left - 0.5 || t.getBoundingClientRect().right > box.right + 0.5)
        .map(t => `${cell.getAttribute("aria-label") ?? ""}: ${t.className}`);
    });

    expect(cells.length).toBe(5);
    expect(cells.every(t => t.getBoundingClientRect().width < AppearanceFixture.toPixels(30))).toBe(true);
    expect(cells.filter(t => !Object.isNull(t.querySelector(".nol-gallery-feed"))).length).toBe(2);
    expect(outside).toEqual([]);
  });

  it("stops a reply that is still streaming once it is destroyed", async () => {
    const source = await renderOnSourceAsync(GalleryResources.text.defaultState);
    const ticking = source.timerCount;

    PressFixture.click(stream());
    const streaming = source.timerCount - ticking;
    fixture.destroy();

    expect([streaming, source.timerCount]).toEqual([1, 0]);
  });
});
