/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { ButtonComponent } from "../../../../src/app/components/button/button.component";
import { ChipComponent } from "../../../../src/app/components/chip/chip.component";
import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { AvatarColor } from "../../../../src/app/enums/avatar-color";
import { ChipKind } from "../../../../src/app/enums/chip-kind";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { MessageTimeFormat } from "../../../../src/app/enums/message-time-format";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { PixelRatioFixture } from "../../../fixtures/pixel-ratio.fixture";

@Component({
  imports: [ButtonComponent, ChipComponent, IconButtonComponent, MessageComponent],
  template: `
    <div [style.width]="width()" [style.padding-top.px]="offset()" style="margin-inline-start: 4rem">
      <nol-message [layout]="layout" [hanging]="hanging()" [author]="author" [time]="time" [blocks]="blocks" [timeFormat]="clock" labelId="label">
        @if (labels()) {
          <span nolMessageHeader class="plain" style="font-size: var(--nol-text-small)">Worked for 3s</span>
        }
        @if (labels()) {
          <span nolMessageHeader class="large" style="font-size: 1rem">Large</span>
        }
        @if (labels()) {
          <div nolMessageHeader class="nested" style="display: flex; align-items: center; gap: 0.25rem; font-size: var(--nol-text-small)">
            <span class="dot" style="width: 0.5rem; height: 0.5rem"></span>
            <button type="button" class="steps" style="align-self: baseline; padding: 0; border: 0; font: inherit">3 steps</button>
          </div>
        }
        @if (kinds()) {
          <button type="button" nolMessageHeader class="flex-button">Open</button>
        }
        @if (kinds()) {
          <button type="button" nolMessageHeader class="flex-button target">Reply</button>
        }
        @if (kinds()) {
          <span nolMessageHeader class="grid">Grid</span>
        }
        @if (kinds()) {
          <div nolMessageHeader class="row"><span>Row</span><span class="mark"></span></div>
        }
        @if (kinds()) {
          <span nolMessageHeader class="marked">Sent</span>
        }
        @if (kinds()) {
          <nol-chip nolMessageHeader [kind]="onKind">Synced</nol-chip>
        }
        @if (kinds()) {
          <button type="button" nol-button nolMessageHeader>Retry</button>
        }
        @if (kinds()) {
          <button type="button" nol-button nolMessageHeader><span nolButtonIcon class="material-symbols-rounded">sync</span>Sync</button>
        }
        @if (lines()) {
          <span nolMessageHeader class="words" [style.font-size]="lines()">one two three four five six</span>
        }
        @if (lines()) {
          <span nolMessageHeader class="breaks" [style.font-size]="lines()">first<br>second<br>third</span>
        }
        @if (extras()) {
          <nol-chip nolMessageHeader class="state" [kind]="chipKind">Interrupted</nol-chip>
        }
        @if (extras()) {
          <button type="button" nol-icon-button nolMessageHeader icon="stop" label="Stop"></button>
        }
      </nol-message>
    </div>
  `,
  styles: `
    .flex-button { display: flex; align-items: center; padding: 0; border: 0; background: none; font-family: inherit; font-size: 0.875rem; }
    .target { position: relative; }
    .target::before { content: ""; position: absolute; inset: -0.25rem; }
    .grid { display: grid; place-items: center; font-size: 0.6875rem; }
    .row { display: flex; align-items: center; font-size: 0.875rem; }
    .mark { width: 1rem; height: 1rem; }
    .marked::before { content: "from "; font-size: 0.5rem; }
    .words { width: 4rem; }
  `
})
class HeaderHostComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly clock: MessageTimeFormat = MessageTimeFormat.Clock;
  public readonly chipKind: ChipKind = ChipKind.Status;
  public readonly onKind: ChipKind = ChipKind.On;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal);
  public readonly time: Date = new Date(2026, 11, 13, 12, 1);
  public readonly blocks: readonly MessageText[] = [new MessageText("Hello")];
  public readonly hanging: WritableSignal<boolean> = signal(true);
  public readonly labels: WritableSignal<boolean> = signal(true);
  public readonly extras: WritableSignal<boolean> = signal(true);
  public readonly kinds: WritableSignal<boolean> = signal(false);
  public readonly lines: WritableSignal<string | null> = signal(null);
  public readonly width: WritableSignal<string> = signal("60rem");
  public readonly offset: WritableSignal<number> = signal(0);
}

class HeaderText {
  public readonly text: string;
  public readonly baseline: number;

  public constructor(text: string, baseline: number) {
    this.text = text;
    this.baseline = baseline;
  }
}

class HeaderFixture {
  public readonly host: HeaderHostComponent;
  private readonly fixture: ComponentFixture<HeaderHostComponent>;

  private constructor(fixture: ComponentFixture<HeaderHostComponent>) {
    this.fixture = fixture;
    this.host = fixture.componentInstance;
  }

  public static async renderAsync(): Promise<HeaderFixture> {
    const shown = new HeaderFixture(TestBed.createComponent(HeaderHostComponent));
    await shown.fixture.whenStable();
    return shown;
  }

  public async changeAsync(change: (host: HeaderHostComponent) => void): Promise<void> {
    change(this.host);
    await this.fixture.whenStable();
  }

  public find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), selector);
  }

  public texts(): readonly HeaderText[] {
    const walker = document.createTreeWalker(this.find(".nol-message-header"), NodeFilter.SHOW_TEXT);
    const nodes: Node[] = [];
    while (walker.nextNode())
      nodes.push(walker.currentNode);
    return nodes.filter(t => t.textContent?.trim() !== "" && t.parentElement?.closest(".material-symbols-rounded, nol-avatar") === null)
      .map(t => new HeaderText(String(t.textContent).trim(), this.baselineOf(t)));
  }

  public middleOf(selector: string): number {
    const box = this.find(selector).getBoundingClientRect();
    return (box.top + box.bottom) / 2;
  }

  public linesOf(selector: string): readonly number[] {
    const range = document.createRange();
    range.selectNodeContents(this.find(selector));
    return [...new Set([...range.getClientRects()].filter(t => t.width > 0).map(t => t.top))].sort((a, b) => a - b);
  }

  public gapUnder(): number {
    return this.find(".nol-message-content").getBoundingClientRect().top - this.find(".nol-message-header").getBoundingClientRect().bottom;
  }

  private baselineOf(node: Node): number {
    const sample = document.createElement("div");
    const probe = document.createElement("span");
    const parent = node.parentElement;
    if (parent === null)
      throw new Error("The text has no parent.");
    sample.style.font = getComputedStyle(parent).font;
    sample.style.position = "absolute";
    probe.style.display = "inline-block";
    sample.append(node.cloneNode(), probe);
    document.body.append(sample);
    const ascent = probe.getBoundingClientRect().bottom - this.topOf(sample.childNodes[0] ?? sample);
    sample.remove();
    return this.topOf(node) + ascent;
  }

  private topOf(node: Node): number {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().top;
  }
}

describe("MessageComponent's name line", () => {
  const names = ["Ada", "Worked for 3s", "Large", "3 steps", "Interrupted"];

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(() => AppearanceFixture.reset());

  describe.each([1, 2])("at a pixel ratio of %s", ratio => {
    it.each([12, 13, 16, 18].flatMap(size => [true, false].map(hanging => [size, hanging] as const)))(
      "stands every text on one baseline at a panel size of %s, with a hanging avatar: %s", async (size, hanging) => {
        await PixelRatioFixture.emulateAsync(ratio);
        AppearanceFixture.apply(DefaultTheme.theme, undefined, size);
        const shown = await HeaderFixture.renderAsync();
        await shown.changeAsync(t => t.hanging.set(hanging));

        for (const offset of [0, 0.25, 0.5, 0.75]) {
          await shown.changeAsync(t => t.offset.set(offset));
          const texts = shown.texts();
          const name = Number(texts[0]?.baseline);

          expect(texts.map(t => t.text)).toEqual(expect.arrayContaining(names));
          expect(texts).toHaveLength(names.length + 1);
          expect(texts.filter(t => Math.abs(t.baseline - name) > 1 / 32)).toEqual([]);
        }
      });

    it.each([true, false])("stands every kind of app label on the name's baseline and changes none of them, with a hanging avatar: %s", async hanging => {
      await PixelRatioFixture.emulateAsync(ratio);
      AppearanceFixture.apply();
      const shown = await HeaderFixture.renderAsync();
      await shown.changeAsync(t => t.hanging.set(hanging));
      await shown.changeAsync(t => t.kinds.set(true));
      const styleOf = (label: Element): readonly string[] => [getComputedStyle(label).lineHeight, getComputedStyle(label, "::before").content];
      const labels = [".plain", ".large", ".flex-button", ".target", ".grid", ".row", ".marked"].map(t => shown.find(t));
      const inHeader = labels.map(styleOf);

      for (const offset of [0, 0.25, 0.5, 0.75]) {
        await shown.changeAsync(t => t.offset.set(offset));
        const texts = shown.texts();
        const name = Number(texts[0]?.baseline);

        expect(texts.map(t => t.text)).toEqual(expect.arrayContaining([...names, "Open", "Reply", "Grid", "Row", "Sent", "Synced", "Retry", "Sync"]));
        expect(texts.filter(t => Math.abs(t.baseline - name) > 1 / 32)).toEqual([]);
      }
      shown.find(".nol-message").classList.remove("nol-message-guttered");
      expect(inHeader).toEqual(labels.map(styleOf));
    });

    it.each([true, false].flatMap(hanging => ["0.75rem", "1rem", "1.25rem"].map(size => [size, hanging] as const)))(
      "keeps the line spacing of a label of %s that wraps or breaks inside itself, its first line on the name's baseline, with a hanging avatar: %s", async (size, hanging) => {
        await PixelRatioFixture.emulateAsync(ratio);
        AppearanceFixture.apply();
        const shown = await HeaderFixture.renderAsync();
        await shown.changeAsync(t => t.hanging.set(hanging));
        await shown.changeAsync(t => t.labels.set(false));
        const gap = shown.gapUnder();
        await shown.changeAsync(t => t.lines.set(size));
        const texts = shown.texts().filter(t => ["Ada", "one two three four five six", "first", "12:01 PM", "Interrupted"].includes(t.text));
        const name = Number(texts[0]?.baseline);

        for (const label of [".words", ".breaks"]) {
          const tops = shown.linesOf(label);
          const line = Number.parseFloat(getComputedStyle(shown.find(label)).lineHeight);

          expect(tops.length).toBeGreaterThanOrEqual(3);
          tops.slice(1).forEach((t, index) => AppearanceFixture.expectPixels(t - Number(tops[index]), line));
          AppearanceFixture.expectPixels(shown.find(label).getBoundingClientRect().height, tops.length * line);
        }
        expect(texts).toHaveLength(5);
        expect(texts.filter(t => Math.abs(t.baseline - name) > 1 / 32)).toEqual([]);
        expect(shown.gapUnder()).toBe(gap);
      });

    it("stands the texts of each line on one baseline when the line wraps", async () => {
      await PixelRatioFixture.emulateAsync(ratio);
      AppearanceFixture.apply();
      const shown = await HeaderFixture.renderAsync();
      await shown.changeAsync(t => t.width.set("11rem"));
      const baselines = shown.texts().map(t => t.baseline).sort((a, b) => a - b);
      const steps = baselines.slice(1).map((t, index) => t - Number(baselines[index]));

      expect(steps.filter(t => t > AppearanceFixture.measureLook("text-panel")).length).toBeGreaterThan(0);
      expect(steps.filter(t => t > 1 / 32 && t < AppearanceFixture.measureLook("text-panel"))).toEqual([]);
      expect(steps.filter(t => t <= 1 / 32).length).toBeGreaterThan(1);
    });
  });

  it("keeps its height and the gap under it whatever it holds, with its avatar, tag and button centered on it, and a tag's box and a label's dot on their text", async () => {
    AppearanceFixture.apply();
    const shown = await HeaderFixture.renderAsync();
    const measure = (): readonly number[] => {
      const header = shown.find(".nol-message-header").getBoundingClientRect();
      return [header.height, shown.find(".nol-message-content").getBoundingClientRect().top - header.bottom];
    };
    const full = measure();
    const textMiddles = [".nol-chip-text", ".steps"].map(t => shown.middleOf(t));
    const boxMiddles = [".state", ".dot"].map(t => shown.middleOf(t));
    await shown.changeAsync(t => t.extras.set(false));
    const labelled = measure();
    await shown.changeAsync(t => t.labels.set(false));
    const bare = measure();
    await shown.changeAsync(t => t.extras.set(true));
    const middles = ["nol-avatar", ".state", ".nol-icon-button"].map(t => shown.middleOf(t) - shown.middleOf(".nol-message-header"));

    textMiddles.forEach((t, index) => AppearanceFixture.expectPixels(t, Number(boxMiddles[index])));
    middles.forEach(t => AppearanceFixture.expectPixels(t, 0));
    AppearanceFixture.expectPixels(Number(full[0]), AppearanceFixture.measureLook("pointer-target"));
    expect([full, labelled, measure()]).toEqual([bare, bare, bare]);
  });

  it("keeps the small avatar, a tag and a button centered on the small texts at the start of the line when the avatar isn't hanging", async () => {
    AppearanceFixture.apply();
    const shown = await HeaderFixture.renderAsync();
    await shown.changeAsync(t => t.hanging.set(false));
    const start = shown.find(".nol-message-avatar").getBoundingClientRect().left - shown.find(".nol-message-header").getBoundingClientRect().left;

    expect(start).toBe(0);
    [".nol-message-avatar", ".state", ".nol-icon-button"].forEach(t => AppearanceFixture.expectPixels(shown.middleOf(t), shown.middleOf(".plain")));
  });

  it("keeps the height of each wrapped line", async () => {
    AppearanceFixture.apply();
    const shown = await HeaderFixture.renderAsync();
    await shown.changeAsync(t => t.extras.set(false));
    await shown.changeAsync(t => t.width.set("6rem"));
    const lines = new Set(shown.texts().map(t => t.baseline)).size;
    const gap = Number.parseFloat(getComputedStyle(shown.find(".nol-message-header")).rowGap);

    expect(lines).toBeGreaterThan(2);
    AppearanceFixture.expectPixels(shown.find(".nol-message-header").getBoundingClientRect().height, lines * AppearanceFixture.measureLook("line-panel") + (lines - 1) * gap);
  });
});
