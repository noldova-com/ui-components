/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, signal, viewChildren } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { ChipComponent } from "../../../../src/app/components/chip/chip.component";
import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { MessageActionDirective } from "../../../../src/app/components/message/message-action.directive";
import { MessageFooterEndDirective } from "../../../../src/app/components/message/message-footer-end.directive";
import { MessageImageDirective } from "../../../../src/app/components/message/message-image.directive";
import { MessageSlotDirective } from "../../../../src/app/components/message/message-slot.directive";
import { AvatarColor } from "../../../../src/app/enums/avatar-color";
import { ChipKind } from "../../../../src/app/enums/chip-kind";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { MessageStatus } from "../../../../src/app/enums/message-status";
import { MessageTimeFormat } from "../../../../src/app/enums/message-time-format";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageCode } from "../../../../src/app/models/message-code";
import { MessageSlot } from "../../../../src/app/models/message-slot";
import { MessageText } from "../../../../src/app/models/message-text";
import { OverlaySide } from "../../../../src/app/models/overlay-side";
import { TimeFormats } from "../../../../src/app/models/time-formats";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { provideTimeFormats } from "../../../../src/app/services/provide-time-formats";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { GalleryFixture } from "../../../fixtures/gallery.fixture";
import { RestingOpacityFixture } from "../../../fixtures/resting-opacity.fixture";

@Component({
  imports: [ChipComponent, IconButtonComponent, MessageActionDirective, MessageComponent, MessageFooterEndDirective, MessageImageDirective, MessageSlotDirective],
  template: `
    <div class="article" role="article" tabindex="-1" style="width: 40rem; margin-inline: 6rem" [attr.dir]="direction()" [class.nol-virtual-list-scrolling]="scrolling()"
      [style.--nol-message-footer-gap]="footerGap()">
      <nol-message [layout]="layout()" [hanging]="hanging()" [author]="author()" [time]="time" [blocks]="blocks()" [status]="status()" [continuation]="continuation()" [selected]="selected()" [header]="header()"
        [flashStart]="flashStart()" [timeFormat]="clock" [timeTooltipSide]="timeSide()" [footer]="footer()" [copyable]="copyable()" labelId="label">
        <nol-chip nolMessageHeader class="state" [kind]="chipKind">Reviewing</nol-chip>
        <ng-template nolMessageImage><span class="picture" style="display: inline-block; width: 3rem; height: 2rem"></span></ng-template>
        <ng-template nolMessageSlot="note"><p class="note" style="margin: 0; line-height: 1.25rem">The work went on for 2m after this message.</p></ng-template>
        <ng-template nolMessageSlot="steps" [nolMessageSlotLine]="true"><p class="steps" style="margin: 0">Worked for 2m · 3 steps</p></ng-template>
        <ng-template nolMessageSlot="nothing"></ng-template>
        <ng-template nolMessageSlot="quiet" [nolMessageSlotLine]="true"></ng-template>
        <button type="button" nol-icon-button nolMessageAction class="rewind" icon="history" label="Rewind to here"></button>
        @if (work()) {
          <span nolMessageFooterStart class="work">Worked for 30s</span>
        }
        @if (stats()) {
          <button type="button" nol-icon-button nolMessageFooterEnd class="stats" icon="query_stats" label="Show stats"></button>
        }
      </nol-message>
    </div>
  `
})
class GutterHostComponent {
  public readonly layout: WritableSignal<MessageLayout> = signal(MessageLayout.Gutter);
  public readonly chipKind: ChipKind = ChipKind.Status;
  public readonly clock: MessageTimeFormat = MessageTimeFormat.Clock;
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly author: WritableSignal<MessageAuthor> = signal(new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal));
  public readonly blocks: WritableSignal<readonly MessageBlock[]> = signal([new MessageText("Hello **there**")]);
  public readonly status: WritableSignal<MessageStatus> = signal(MessageStatus.Complete);
  public readonly continuation: WritableSignal<boolean> = signal(false);
  public readonly selected: WritableSignal<boolean> = signal(false);
  public readonly header: WritableSignal<boolean> = signal(true);
  public readonly stats: WritableSignal<boolean> = signal(false);
  public readonly work: WritableSignal<boolean> = signal(false);
  public readonly flashStart: WritableSignal<Date | null> = signal(null);
  public readonly direction: WritableSignal<string | null> = signal(null);
  public readonly hanging: WritableSignal<boolean> = signal(true);
  public readonly scrolling: WritableSignal<boolean> = signal(false);
  public readonly footerGap: WritableSignal<string | null> = signal(null);
  public readonly footer: WritableSignal<boolean> = signal(true);
  public readonly copyable: WritableSignal<boolean> = signal(true);
  public readonly timeSide: WritableSignal<OverlaySide> = signal(OverlaySide.above);
}

@Component({
  imports: [MessageComponent, MessageSlotDirective],
  template: `
    <nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="blocks()" labelId="label">
      @for (id of ids; track id; let index = $index) {
        <ng-template [nolMessageSlot]="id" [nolMessageSlotLine]="index % 2 === 0"><p class="slotted" style="margin: 0">{{ id }}</p></ng-template>
      }
    </nol-message>
  `
})
class ManySlotsHostComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly ids: readonly string[] = Array.from({ length: 40 }, (_, index) => `slot-${index}`);
  public readonly blocks: WritableSignal<readonly MessageBlock[]> = signal(this.blocksOf());
  public readonly slots: Signal<readonly MessageSlotDirective[]> = viewChildren(MessageSlotDirective);

  public blocksOf(): readonly MessageBlock[] {
    return this.ids.flatMap(t => [new MessageText(`Before ${t}`), new MessageSlot(t)]);
  }
}

@Component({
  imports: [MessageComponent, MessageSlotDirective],
  template: `
    <nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="blocks" labelId="label">
      <ng-template nolMessageSlot="steps" [nolMessageSlotLine]="isLine()"><p style="margin: 0">Worked for 2m</p></ng-template>
    </nol-message>
  `
})
class LineHostComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly blocks: readonly MessageBlock[] = [new MessageText("Before"), new MessageSlot("steps"), new MessageText("After")];
  public readonly isLine: WritableSignal<boolean> = signal(false);
}

class CapitalsBand {
  public readonly top: number;
  public readonly bottom: number;

  public constructor(top: number, bottom: number) {
    this.top = top;
    this.bottom = bottom;
  }
}

class EmptySlotCase {
  public readonly slot: string;
  public readonly gap: "text" | "block";

  public constructor(slot: string, gap: "text" | "block") {
    this.slot = slot;
    this.gap = gap;
  }
}

class GutterMessageFixture {
  public readonly fixture: ComponentFixture<GutterHostComponent>;
  public readonly host: GutterHostComponent;
  public readonly gutterTime = (): Element => this.find(".nol-message-gutter > time");

  private constructor(fixture: ComponentFixture<GutterHostComponent>) {
    this.fixture = fixture;
    this.host = fixture.componentInstance;
  }

  public static async renderAsync(change: (host: GutterHostComponent) => void = GutterMessageFixture.keep): Promise<GutterMessageFixture> {
    const shown = new GutterMessageFixture(TestBed.createComponent(GutterHostComponent));
    change(shown.host);
    await shown.fixture.whenStable();
    return shown;
  }

  public static nameOf(element: Element): string {
    return element.classList[0] ?? element.localName;
  }

  public static colorOf(value: string): string {
    return GalleryFixture.colorOf(document.body, "background-color", value);
  }

  public static async leavePointerAsync(): Promise<void> {
    (await AppearanceFixture.parkPointerAsync()).remove();
  }

  private static keep(): void {
    return undefined;
  }

  public async changeAsync(change: (host: GutterHostComponent) => void): Promise<void> {
    change(this.host);
    await this.fixture.whenStable();
  }

  public find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), selector);
  }

  public all(selector: string): HTMLElement[] {
    return [...DomFixture.host(this.fixture).querySelectorAll<HTMLElement>(selector)];
  }

  public rect(selector: string): DOMRect {
    return this.find(selector).getBoundingClientRect();
  }

  public childNames(selector: string): string[] {
    return [...this.find(selector).children].map(t => GutterMessageFixture.nameOf(t));
  }

  public textGap(): number {
    return Number.parseFloat(getComputedStyle(this.find("nol-message")).getPropertyValue("--nol-message-text-gap"));
  }

  public baselineOf(element: Element, atEnd: boolean): number {
    const probe = document.createElement("span");
    probe.style.display = "inline-block";
    if (atEnd)
      element.append(probe);
    else
      element.prepend(probe);
    const baseline = probe.getBoundingClientRect().bottom;
    probe.remove();
    return baseline;
  }

  public centredCapsOf(element: Element): CapitalsBand {
    const box = element.getBoundingClientRect();
    const middle = box.top + box.height / 2;
    const cap = this.capOf(element);
    return new CapitalsBand(middle - cap / 2, middle + cap / 2);
  }

  public capOf(element: Element): number {
    const probe = document.createElement("span");
    probe.style.display = "inline-block";
    probe.style.setProperty("text-box", "trim-both cap alphabetic");
    probe.textContent = "H";
    element.append(probe);
    const cap = probe.getBoundingClientRect().height;
    probe.remove();
    return cap;
  }
}

describe("MessageComponent in a gutter", () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  it("lays out a hanging message as its normal avatar in a gutter, then a name line of its name, the app's header content and the time, then its blocks, then a footer line of the app's footer-start content, its actions and its footer-end items", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => {
      t.work.set(true);
      t.stats.set(true);
    });
    const main = [...shown.find(".nol-message-main").children].filter(t => !t.hasAttribute("hidden")).map(t => GutterMessageFixture.nameOf(t));

    expect([shown.childNames("nol-message"), [...shown.find(".nol-message-gutter").children].map(t => t.localName), shown.find("nol-avatar").classList.contains("nol-avatar-small"), main,
      [...shown.find(".nol-message-header").children].map(t => t.localName), shown.childNames(".nol-message-footer"),
      [...shown.find(".nol-message-actions").children].map(t => t.classList.contains("rewind") ? "rewind" : t.classList.contains("nol-message-copy") ? "copy" : t.localName),
      shown.all(".nol-message-footer time").length, shown.all(".nol-message-tools").length,
      shown.find("nol-message").classList.contains("nol-message-guttered"), shown.find("nol-message").classList.contains("nol-message-column")])
      .toEqual([["nol-message-gutter", "nol-message-main"], ["nol-avatar"], false, ["nol-message-header", "nol-message-content", "nol-message-footer"], ["span", "nol-chip", "time"],
        ["work", "nol-message-actions", "nol-message-footer-end"], ["rewind", "copy"], 0, 0, true, false]);
  });

  it("draws the person's message like any other, with its avatar and name line and no bubble", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.author.set(new MessageAuthor("me", "You", MessageAuthorKind.Person)));

    expect([shown.find("nol-message").classList.contains("nol-message-bubble"), shown.all(".nol-message-gutter nol-avatar").length, shown.find(".nol-message-author").textContent?.trim()])
      .toEqual([false, 1, "You"]);
  });

  it("leaves the gutter of an app's own message empty, keeping its name line", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.author.set(new MessageAuthor("app", "App", MessageAuthorKind.System)));

    expect([shown.find(".nol-message-gutter").children.length, shown.find(".nol-message-author").textContent?.trim()]).toEqual([0, "App"]);
  });

  it("starts 0.5rem down with its text on its own edges, the avatar ending 0.75rem before them in a lane twice its width, a 24px name line whose centered capitals stand the text gap above the text, and a continuation starts at its top with no name line or avatar", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync();
    const message = shown.rect("nol-message");
    const main = shown.rect(".nol-message-main");
    const top = main.top - message.top;
    const headerHeight = shown.rect(".nol-message-header").height;
    const nameToText = shown.rect(".nol-message-content").top - shown.rect(".nol-message-header").bottom
      + (AppearanceFixture.measureLook("pointer-target") - shown.capOf(shown.find(".nol-message-header"))) / 2;
    const avatarMiddle = (shown.rect("nol-avatar").top + shown.rect("nol-avatar").bottom) / 2 - (shown.rect(".nol-message-header").top + shown.rect(".nol-message-header").bottom) / 2;
    const gap = main.left - shown.rect(".nol-message-gutter").right;
    const gutterWidth = shown.rect(".nol-message-gutter").width;
    const avatarEnd = shown.rect(".nol-message-gutter").right - shown.rect("nol-avatar").right;
    await shown.changeAsync(t => t.continuation.set(true));

    AppearanceFixture.expectPixels(top, AppearanceFixture.measureLook("message-sender-gap"));
    AppearanceFixture.expectPixels(headerHeight, AppearanceFixture.measureLook("pointer-target"));
    AppearanceFixture.expectPixels(nameToText, shown.textGap());
    AppearanceFixture.expectPixels(avatarMiddle, 0);
    AppearanceFixture.expectPixels(gap, AppearanceFixture.measureLook("space-3"));
    AppearanceFixture.expectPixels(gutterWidth, AppearanceFixture.measureLook("avatar") * 2);
    AppearanceFixture.expectPixels(avatarEnd, 0);
    AppearanceFixture.expectPixels(main.left, message.left);
    AppearanceFixture.expectPixels(main.right, message.right);
    AppearanceFixture.expectPixels(shown.rect(".nol-message-main").top - shown.rect("nol-message").top, 0);
    expect([shown.all(".nol-message-header").length, shown.all("nol-avatar").length, shown.find("nol-message").classList.contains("nol-message-headless")]).toEqual([0, 0, true]);
  });

  it("never shows a continuation's time, at rest, on hover or with the focus inside, keeping it inside the lane for its tooltip and out of the tab order", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.continuation.set(true));
    const park = await AppearanceFixture.parkPointerAsync();
    const resting = await RestingOpacityFixture.atAsync(shown.gutterTime, "0");
    shown.find(".article").focus();
    const focused = await RestingOpacityFixture.atAsync(shown.gutterTime, "0");
    shown.find(".article").blur();
    park.remove();
    await userEvent.hover(shown.find(".nol-message-content"));
    const hovered = await RestingOpacityFixture.atAsync(shown.gutterTime, "0");
    const box = shown.rect(".nol-message-gutter > time");
    const gutter = shown.rect(".nol-message-gutter");
    await GutterMessageFixture.leavePointerAsync();

    const time = shown.find(".nol-message-gutter > time");

    expect([resting, focused, hovered, box.left >= gutter.left - 0.5, box.right <= gutter.right + 0.5, time.hasAttribute("tabindex"), time.tabIndex, time.getAttribute("aria-label") === time.textContent?.trim()])
      .toEqual(["0", "0", "0", true, true, false, -1, false]);
  });

  it("drops a 12-hour clock's day period from a continuation's gutter time, and keeps it with the date in the time's tooltip and accessible name and on a name line", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.continuation.set(true));
    const label = shown.gutterTime().getAttribute("aria-label") ?? String.empty;
    const gutter = shown.gutterTime().textContent.trim();
    await shown.changeAsync(t => t.continuation.set(false));
    const named = shown.find(".nol-message-header time").textContent.trim();

    expect([/^\d{1,2}:\d{2}$/u.test(gutter), /^\d{1,2}:\d{2}\s[AP]M$/u.test(named), named.startsWith(gutter), label.includes(named), label.includes(String(shown.host.time.getFullYear()))])
      .toEqual([true, true, true, true, true]);
  });

  it("shows an app's own clock in a continuation's gutter as the app writes it, its day period included, and the app's full date and time as the time's tooltip and accessible name", async () => {
    const full = "Thursday, December 10, 2026 at 1:06 PM";
    TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce, provideTimeFormats(() => signal(new TimeFormats(() => "1:06 PM", () => full)))] });
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.continuation.set(true));
    const time = shown.gutterTime();

    await userEvent.hover(time);
    await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")?.textContent?.trim()).toBe(full));
    expect([time.textContent.trim(), time.getAttribute("aria-label")]).toEqual(["1:06 PM", full]);
    await GutterMessageFixture.leavePointerAsync();
  });

  it("starts without a name line but with its avatar when the app turns its header off", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.header.set(false));

    expect([shown.all(".nol-message-header").length, shown.all(".nol-message-gutter nol-avatar").length, shown.all(".nol-message-gutter > time").length]).toEqual([0, 1, 0]);
  });

  it("shows no status row while it streams, is cancelled or fails, and never folds a long message behind Show more", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([new MessageText(Array.from({ length: 200 }, (_, i) => `Line ${i}.`).join("\n\n"))]));
    const rows: number[] = [];
    for (const status of [MessageStatus.Streaming, MessageStatus.Cancelled, MessageStatus.Error]) {
      await shown.changeAsync(t => t.status.set(status));
      rows.push(shown.all(".nol-message-status, .nol-message-error").length);
    }

    expect([rows, shown.all(".nol-message-more").length]).toEqual([[0, 0, 0], 0]);
  });

  it("keeps no fill on hover, while a selected message keeps the selected fill and a 3px accent bar inside its start edge, also in right to left", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync();
    const park = await AppearanceFixture.parkPointerAsync();
    const resting = getComputedStyle(shown.find("nol-message")).backgroundColor;
    park.remove();
    await userEvent.hover(shown.find(".nol-message-content"));
    const hovered = getComputedStyle(shown.find("nol-message")).backgroundColor;
    await shown.changeAsync(t => t.selected.set(true));
    const selected = getComputedStyle(shown.find("nol-message"));
    const fill = selected.backgroundColor;
    const ltr = selected.boxShadow;
    await shown.changeAsync(t => t.direction.set("rtl"));
    const rtl = getComputedStyle(shown.find("nol-message")).boxShadow;
    await GutterMessageFixture.leavePointerAsync();
    const bar = AppearanceFixture.measureLook("border-width") * 3;
    const accent = AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "accent");

    expect([resting, hovered, fill, ltr, rtl]).toEqual([GutterMessageFixture.colorOf("transparent"), GutterMessageFixture.colorOf("transparent"),
      GutterMessageFixture.colorOf("var(--nol-selected)"), `${accent} ${bar}px 0px 0px 0px inset`, `${accent} -${bar}px 0px 0px 0px inset`]);
  });

  it("outlines a selected message 2px in Highlight inside its edges under forced colors, where its accent bar is dropped", async () => {
    AppearanceFixture.apply();
    await ForcedColorsFixture.activateAsync();
    const shown = await GutterMessageFixture.renderAsync(t => t.selected.set(true));
    const style = getComputedStyle(shown.find("nol-message"));
    const width = AppearanceFixture.measureLook("border-width") * 2;

    expect([style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset]).toEqual(["solid", `${width}px`, ForcedColorsFixture.resolve("Highlight"), `-${width}px`]);
  });

  it("draws no outline on a hovered message under forced colors", async () => {
    AppearanceFixture.apply();
    await ForcedColorsFixture.activateAsync();
    const shown = await GutterMessageFixture.renderAsync();
    await userEvent.hover(shown.find(".nol-message-content"));
    const style = getComputedStyle(shown.find("nol-message"));
    const found = style.outlineStyle;
    await GutterMessageFixture.leavePointerAsync();

    expect(found).toBe("none");
  });

  it("flashes a Highlight outline on its own box under forced colors, from its start edge in either direction", async () => {
    AppearanceFixture.apply();
    await ForcedColorsFixture.activateAsync();
    const found: unknown[] = [];
    for (const direction of [null, "rtl"]) {
      const shown = await GutterMessageFixture.renderAsync(t => {
        t.direction.set(direction);
        t.flashStart.set(new Date());
      });
      const box = shown.rect("nol-message");
      const style = getComputedStyle(shown.find("nol-message"), "::after");

      AppearanceFixture.expectPixels(Number.parseFloat(style.width), box.width);
      found.push([style.insetInlineStart, style.outlineStyle, style.outlineColor]);
    }

    expect(found).toEqual([["0px", "solid", ForcedColorsFixture.resolve("Highlight")], ["0px", "solid", ForcedColorsFixture.resolve("Highlight")]]);
  });

  it.each([
    { name: "a plain message", blocks: [new MessageText("Hello **there**")], last: ".nol-message-content p", gap: null, step: null },
    { name: "a message whose last row is a note", blocks: [new MessageText("Hello **there**"), new MessageSlot("note")], last: ".note", gap: null, step: null },
    { name: "a message whose app sets the footer gap", blocks: [new MessageText("Hello **there**")], last: ".nol-message-content p", gap: "0.5rem", step: "space-2" }
  ])("stands its footer line the footer gap below the last row of $name, its icons centered on it", async ({ blocks, last, gap, step }) => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => {
      t.blocks.set(blocks);
      t.footerGap.set(gap);
    });
    const bottom = shown.all(last).at(-1)?.getBoundingClientRect().bottom ?? Number.NaN;
    const expected = Object.isNull(step) ? shown.textGap() : AppearanceFixture.measureLook(step);

    const footer = shown.rect(".nol-message-footer");
    const middle = (rect: DOMRect): number => (rect.top + rect.bottom) / 2;

    AppearanceFixture.expectPixels(footer.top - bottom, expected);
    AppearanceFixture.expectPixels(middle(shown.rect(".rewind .nol-icon-button-glyph")), middle(footer));
    AppearanceFixture.expectPixels(middle(shown.rect(".nol-message-copy .nol-icon-button-glyph")), middle(footer));
  });

  it.each([
    { name: "the default footer gap", gap: null, step: null },
    { name: "a footer gap its app sets", gap: "0.5rem", step: "space-2" }
  ])("puts its footer's start text capitals $name under its last text's baseline, its icon glyphs centered on those capitals", async ({ gap: set, step }) => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => {
      t.work.set(true);
      t.footerGap.set(set);
    });
    const text = shown.all(".nol-message-content p").at(-1) ?? shown.find(".nol-message-content");
    const baseline = shown.baselineOf(text, true);
    const work = shown.find(".work");
    const gap = Object.isNull(step) ? shown.textGap() : AppearanceFixture.measureLook(step);

    AppearanceFixture.expectPixels(text.getBoundingClientRect().bottom, baseline);
    AppearanceFixture.expectPixels(shown.baselineOf(work, false) - shown.capOf(work) - baseline, gap);
    AppearanceFixture.expectPixels(work.getBoundingClientRect().top - baseline, gap);
    const glyph = shown.rect(".rewind .nol-icon-button-glyph");
    AppearanceFixture.expectPixels((glyph.top + glyph.bottom) / 2, shown.baselineOf(work, false) - shown.capOf(work) / 2);
  });

  it("trims the last line of each text run to its baseline, so the next part counts its gap from it, and keeps a last line with an image whole", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([new MessageText("Hello **there**"), new MessageSlot("note"), new MessageText("Here is ![a chart](chart.png) inline.")]));
    const first = shown.all(".nol-message-content p").at(0) ?? shown.find(".nol-message-content");
    const pictured = shown.all(".nol-message-content p").at(-1) ?? shown.find(".nol-message-content");

    AppearanceFixture.expectPixels(first.getBoundingClientRect().bottom, shown.baselineOf(first, true));
    AppearanceFixture.expectPixels(shown.rect(".note").top - first.getBoundingClientRect().bottom, AppearanceFixture.measureLook("message-block-gap"));
    expect(shown.rect(".picture").bottom).toBeLessThanOrEqual(pictured.getBoundingClientRect().bottom + 0.5);
  });

  it("puts its footer's start text under its last text by the same gap as between two of its paragraphs, baseline to capitals", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => {
      t.blocks.set([new MessageText("Hello **there**\n\nAnd **again**")]);
      t.work.set(true);
    });
    const [first, last] = [shown.all(".nol-message-content p").at(0), shown.all(".nol-message-content p").at(-1)];
    const paragraphs = Object.isUndefined(first) || Object.isUndefined(last) ? Number.NaN : shown.baselineOf(last, false) - shown.capOf(last) - shown.baselineOf(first, true);
    const footer = shown.rect(".work").top - (last?.getBoundingClientRect().bottom ?? Number.NaN);

    AppearanceFixture.expectPixels(footer, paragraphs);
    AppearanceFixture.expectPixels(shown.textGap(), paragraphs);
  });

  it("trims a text run after a slot to its capitals at the top and its baseline at the bottom, so its gaps count to them", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([new MessageText("Hello **there**"), new MessageSlot("note"), new MessageText("After **the note**")]));
    const after = shown.all(".nol-message-content p").at(-1) ?? shown.find(".nol-message-content");
    const box = after.getBoundingClientRect();

    AppearanceFixture.expectPixels(box.top, shown.baselineOf(after, false) - shown.capOf(after));
    AppearanceFixture.expectPixels(box.bottom, shown.baselineOf(after, true));
    AppearanceFixture.expectPixels(box.top - shown.rect(".note").bottom, AppearanceFixture.measureLook("message-block-gap"));
  });

  for (const between of [0, 3]) {
    it(`keeps the text gap between a text run's glyphs and a muted line part's, either way, with ${between} parts that draw nothing on each side of the line part`, async () => {
      AppearanceFixture.apply();
      const nothing = [new MessageSlot("nothing"), new MessageSlot("missing"), new MessageSlot("nothing")].slice(0, between);
      const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([new MessageText("Hello **there**"), ...nothing, new MessageSlot("steps"), ...nothing,
        new MessageText("After **the steps**")]));
      const before = shown.all("nol-message-run p").at(0) ?? shown.find(".nol-message-content");
      const after = shown.all("nol-message-run p").at(-1) ?? shown.find(".nol-message-content");
      const caps = shown.centredCapsOf(shown.find(".steps"));

      expect(shown.all(".nol-message-part").length).toBe(3 + between * 2);
      AppearanceFixture.expectPixels(caps.top - shown.baselineOf(before, true), shown.textGap());
      AppearanceFixture.expectPixels(shown.baselineOf(after, false) - shown.capOf(after) - caps.bottom, shown.textGap());
    });
  }

  for (const fenced of [false, true])
    for (const between of [0, 2])
      it(`keeps the block gap between a muted line part's box and ${fenced ? "a Markdown fenced" : "a"} code block that ends the text run before it or starts the one after it, with ${between} parts that draw nothing on each side of the line part`, async () => {
        AppearanceFixture.apply();
        const nothing = [new MessageSlot("nothing"), new MessageSlot("missing")].slice(0, between);
        const before = fenced ? [new MessageText("Run this:\n\n```bash\nnpm test\n```")] : [new MessageText("Run this:"), new MessageCode("npm test", "bash")];
        const after = fenced ? [new MessageText("```bash\nnpm run build\n```\n\nThen **this**.")] : [new MessageCode("npm run build", "bash"), new MessageText("Then **this**.")];
        const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([...before, ...nothing, new MessageSlot("steps"), ...nothing, ...after]));
        const first = shown.all("nol-code-block").at(0) ?? shown.find(".nol-message-content");
        const last = shown.all("nol-code-block").at(-1) ?? shown.find(".nol-message-content");
        const steps = shown.rect(".steps");

        AppearanceFixture.expectPixels(steps.top - first.getBoundingClientRect().bottom, AppearanceFixture.measureLook("message-block-gap"));
        AppearanceFixture.expectPixels(last.getBoundingClientRect().top - steps.bottom, AppearanceFixture.measureLook("message-block-gap"));
      });

  for (const { slot, gap } of [new EmptySlotCase("quiet", "text"), new EmptySlotCase("nothing", "block")])
    it(`keeps the ${gap} gap between two text runs around a ${slot === "quiet" ? "line" : "plain"} slot that draws nothing, as before line parts were measured`, async () => {
      AppearanceFixture.apply();
      const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([new MessageText("Hello **there**"), new MessageSlot(slot), new MessageText("After **the slot**")]));
      const before = shown.all("nol-message-run p").at(0) ?? shown.find(".nol-message-content");
      const after = shown.all("nol-message-run p").at(-1) ?? shown.find(".nol-message-content");

      AppearanceFixture.expectPixels(shown.baselineOf(after, false) - shown.capOf(after) - shown.baselineOf(before, true),
        gap === "text" ? shown.textGap() : AppearanceFixture.measureLook("message-block-gap"));
    });

  it("clears its parts' neighbour marks once a part stops drawing, and marks none outside a gutter", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([new MessageText("Hello **there**"), new MessageSlot("steps"), new MessageText("After **the steps**")]));
    const marks = (): number => shown.all(".nol-message-part-prose-before, .nol-message-part-prose-after, .nol-message-part-last-shown").length;
    const marked = marks();
    shown.host.blocks.set([new MessageText("Hello **there**"), new MessageSlot("nothing"), new MessageText("After **the steps**")]);
    await shown.fixture.whenStable();
    const hidden = shown.all(".nol-message-part").at(1);
    const cleared = hidden?.classList.length;
    shown.host.layout.set(MessageLayout.Column);
    shown.host.blocks.set([new MessageText("Hello **there**"), new MessageSlot("steps"), new MessageText("After **the slot**")]);
    await shown.fixture.whenStable();

    expect([marked, cleared, shown.all(".nol-message-part-prose-before, .nol-message-part-prose-after").length]).toEqual([3, 1, 0]);
  });

  it("reads what a part draws again only when that part's content changed, and marks its neighbours after it", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([new MessageText("Hello **there**"), new MessageSlot("steps"), new MessageText("After **the steps**"), new MessageSlot("note")]));
    await expect.poll(() => shown.all(".nol-message-part strong").length).toBe(2);
    await shown.changeAsync(t => t.selected.set(true));
    const parts = shown.all(".nol-message-part");
    const reads: number[] = [];
    parts.forEach((part, index) => vi.spyOn(part, "querySelector").mockImplementation((selector: string): Element | null => {
      reads.push(index);
      return Element.prototype.querySelector.call(part, selector);
    }));
    const marksOf = (index: number): readonly boolean[] => ["before", "after"].map(t => parts[index]?.classList.contains(`nol-message-part-prose-${t}`) === true);
    const between = marksOf(1);
    await shown.changeAsync(t => t.selected.set(false));
    const unchanged = [...reads];
    const text = shown.all(".nol-message-run-content").at(-1);
    text?.prepend(document.createElement("nol-code-block"));
    await shown.changeAsync(t => t.selected.set(true));
    const inCode = marksOf(1);
    text?.firstElementChild?.remove();
    await shown.changeAsync(t => t.selected.set(false));
    const few = reads.splice(0);
    const afterFew = marksOf(1);
    Array.from({ length: 20 }, () => text?.prepend(document.createElement("nol-code-block")));
    await shown.changeAsync(t => t.selected.set(true));

    expect([between, unchanged, inCode, afterFew, few]).toEqual([[true, true], [], [true, false], [true, true], [2, 2]]);
    expect([marksOf(1), reads]).toEqual([[true, false], [0, 1, 2, 3]]);
  });

  it("marks the parts again when a slot becomes a line, with no part's elements changed", async () => {
    const fixture = TestBed.createComponent(LineHostComponent);
    await fixture.whenStable();
    const marks = (): number => DomFixture.host(fixture).querySelectorAll(".nol-message-part-prose-before, .nol-message-part-prose-after").length;
    const plain = marks();
    fixture.componentInstance.isLine.set(true);
    await fixture.whenStable();

    expect([plain, marks()]).toEqual([0, 3]);
  });

  it("reads its slots' settings again only when its slots change, not for every part on each render", async () => {
    const fixture = TestBed.createComponent(ManySlotsHostComponent);
    await fixture.whenStable();
    let reads = 0;
    for (const slot of fixture.componentInstance.slots()) {
      const id = slot.id;
      Object.defineProperty(slot, "id", { value: () => {
        reads += 1;
        return id();
      } });
    }
    fixture.componentInstance.blocks.set(fixture.componentInstance.blocksOf());
    await fixture.whenStable();
    const host = DomFixture.host(fixture);

    expect([reads, host.querySelectorAll(".slotted").length, host.querySelectorAll(".nol-message-part-line").length]).toEqual([0, 40, 20]);
  });

  it("puts its footer's start text the text gap under a muted line part that ends the message, past any number of parts that draw nothing", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => {
      t.blocks.set([new MessageText("Hello **there**"), new MessageSlot("steps"), new MessageSlot("nothing"), new MessageSlot("missing"), new MessageSlot("nothing")]);
      t.work.set(true);
    });

    AppearanceFixture.expectPixels(shown.rect(".work").top - shown.centredCapsOf(shown.find(".steps")).bottom, shown.textGap());
  });

  it("draws its footer line as tall as its label's capitals, the footer gap under its text, its icon buttons' glyphs centered on it and touching, the first fill on the text's edge, the footer-end items right after them, and footer-start content 0.5rem before the first fill", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.stats.set(true));
    const inset = (AppearanceFixture.measureLook("icon-button-target") - AppearanceFixture.measureLook("icon-button")) / 2;
    const content = shown.rect(".nol-message-content");
    const [footer, rewind, copy, stats] = [shown.rect(".nol-message-footer"), shown.rect(".rewind"), shown.rect(".nol-message-copy"), shown.rect(".stats")];
    await shown.changeAsync(t => t.work.set(true));
    const [work, after] = [shown.rect(".work"), shown.rect(".rewind")];

    AppearanceFixture.expectPixels(footer.height, shown.capOf(shown.find(".nol-message-footer")));
    AppearanceFixture.expectPixels(footer.top - content.bottom, shown.textGap());
    AppearanceFixture.expectPixels((rewind.top + rewind.bottom) / 2, (footer.top + footer.bottom) / 2);
    AppearanceFixture.expectPixels(rewind.left + inset, content.left);
    AppearanceFixture.expectPixels(copy.left - rewind.right, 0);
    AppearanceFixture.expectPixels(stats.left - copy.right, 0);
    AppearanceFixture.expectPixels(work.left, content.left);
    AppearanceFixture.expectPixels(after.left + inset - work.right, AppearanceFixture.measureLook("space-2"));
  });

  it("keeps its footer line's space at rest, shows it on hover without moving anything, and draws it in the faint text color, an icon taking its own color only on its own hover", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.work.set(true));
    const glyph = (): string => getComputedStyle(shown.find(".rewind .nol-icon-button-glyph")).color;
    const park = await AppearanceFixture.parkPointerAsync();
    const resting = await RestingOpacityFixture.atAsync(() => shown.find(".nol-message-footer"), "0");
    const [restFooter, restMessage] = [shown.rect(".nol-message-footer"), shown.rect("nol-message")];
    park.remove();
    await userEvent.hover(shown.find(".nol-message-content"));
    const hovered = await RestingOpacityFixture.atAsync(() => shown.find(".nol-message-footer"), "1");
    const [hoverFooter, hoverMessage] = [shown.rect(".nol-message-footer"), shown.rect("nol-message")];
    const [footerColor, quiet] = [getComputedStyle(shown.find(".nol-message-footer")).color, glyph()];
    await userEvent.hover(shown.find(".rewind"));
    const own = glyph();
    await GutterMessageFixture.leavePointerAsync();
    const faint = GalleryFixture.colorOf(document.body, "color", "var(--nol-text-faint)");

    expect([resting, hovered, footerColor, quiet, own === faint]).toEqual(["0", "1", faint, faint, false]);
    AppearanceFixture.expectPixels(hoverFooter.top, restFooter.top);
    AppearanceFixture.expectPixels(hoverMessage.height, restMessage.height);
  });

  it("opens its footer line's tooltips below it", async () => {
    TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] });
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync();
    await userEvent.hover(shown.find(".nol-message-content"));
    await userEvent.hover(shown.find(".nol-message-copy"));
    await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")).not.toBeNull());
    const tip = DomFixture.one(document, ".cdk-overlay-container nol-tooltip").getBoundingClientRect();
    const copy = shown.rect(".nol-message-copy");
    await GutterMessageFixture.leavePointerAsync();

    expect(tip.top >= copy.bottom - 0.5).toBe(true);
  });

  it.each([false, true])("opens its time's tooltip above it, or below it when the app asks, with the footer line's staying below, as a continuation: %s", async isContinuation => {
    TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] });
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.continuation.set(isContinuation));
    shown.find(".article").style.marginBlock = "6rem";
    const standsBelowAsync = async (selector: string): Promise<boolean> => {
      await userEvent.hover(shown.find(".nol-message-content"));
      await userEvent.hover(shown.find(selector));
      const tip = await DomChangeFixture.untilAsync(() => DomFixture.one(document, ".cdk-overlay-container nol-tooltip").getBoundingClientRect());
      const anchor = shown.rect(selector);
      const isBelow = tip.top >= anchor.bottom - 0.5;
      expect(isBelow || tip.bottom <= anchor.top + 0.5).toBe(true);
      await GutterMessageFixture.leavePointerAsync();
      await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")).toBeNull());
      return isBelow;
    };

    const atRest = [await standsBelowAsync(".nol-message-time"), await standsBelowAsync(".nol-message-copy")];
    await shown.changeAsync(t => t.timeSide.set(OverlaySide.below));
    const asked = [await standsBelowAsync(".nol-message-time"), await standsBelowAsync(".nol-message-copy")];

    expect([atRest, asked]).toEqual([[false, true], [true, true]]);
  });

  it("leads a name line with a small avatar and keeps no gutter when it doesn't hang, its text on its own edges and the same footer line under it", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => {
      t.hanging.set(false);
      t.stats.set(true);
    });
    const message = shown.rect("nol-message");
    const main = shown.rect(".nol-message-main");

    expect([shown.all(".nol-message-gutter").length, [...shown.find(".nol-message-header").children].map(t => t.localName),
      shown.find(".nol-message-header nol-avatar").classList.contains("nol-avatar-small"), shown.find("nol-message").classList.contains("nol-message-hanging"),
      shown.childNames(".nol-message-footer")])
      .toEqual([0, ["nol-avatar", "span", "nol-chip", "time"], true, false, ["nol-message-actions", "nol-message-footer-end"]]);
    AppearanceFixture.expectPixels(main.left, message.left);
    AppearanceFixture.expectPixels(main.right, message.right);
  });

  it("sets its paragraphs, list items and code blocks 0.5rem apart", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.blocks.set([new MessageText("First.\n\n- one\n- two\n\nLast.\n\n```ts\nconst a = 1;\n```")]));
    const boxes = shown.all(".nol-markdown-paragraph, .nol-markdown-item, nol-code-block").map(t => t.getBoundingClientRect());
    const gaps = boxes.slice(1).map((t, i) => t.top - (boxes[i] as DOMRect).bottom);

    expect(gaps.length).toBe(4);
    gaps.forEach(t => AppearanceFixture.expectPixels(t, AppearanceFixture.measureLook("message-block-gap")));
  });

  it("shows no footer line on hover inside a scrolling virtual list, until the pointer moves", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.scrolling.set(true));
    await userEvent.hover(shown.find(".nol-message-content"));
    const scrolling = await RestingOpacityFixture.atAsync(() => shown.find(".nol-message-footer"), "0");
    await shown.changeAsync(t => t.scrolling.set(false));
    const moved = await RestingOpacityFixture.atAsync(() => shown.find(".nol-message-footer"), "1");
    await GutterMessageFixture.leavePointerAsync();

    expect([scrolling, moved]).toEqual(["0", "1"]);
  });

  it("keeps its footer line where the pointer can't hover while a virtual list scrolls, by a rule only for a pointer that hovers", async () => {
    await GutterMessageFixture.renderAsync();
    const rules = [...document.styleSheets].flatMap(t => [...t.cssRules]).filter((t): t is CSSStyleRule => t instanceof CSSStyleRule && t.selectorText.includes(".nol-virtual-list-scrolling .nol-message"));
    const media = [...document.styleSheets].flatMap(t => [...t.cssRules]).filter((t): t is CSSMediaRule => t instanceof CSSMediaRule)
      .filter(t => [...t.cssRules].some(r => r instanceof CSSStyleRule && r.selectorText.includes(".nol-virtual-list-scrolling .nol-message")));

    expect([rules.length, media.map(t => t.conditionText)]).toEqual([0, ["(hover: hover)"]]);
  });

  it("draws no footer line when its app turns the footer off", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.footer.set(false));

    expect([shown.all(".nol-message-footer").length, shown.all(".nol-message-content").length]).toEqual([0, 1]);
  });

  it("leaves Copy out of its actions while it isn't copyable, and counts only the app's actions", async () => {
    const shown = await GutterMessageFixture.renderAsync(t => t.copyable.set(false));
    const count = (): string => shown.find("nol-message").style.getPropertyValue("--nol-message-action-count");
    const hidden = [shown.all(".nol-message-copy").length, shown.all(".rewind").length, count()];
    await shown.changeAsync(t => t.copyable.set(true));

    expect([hidden, [shown.all(".nol-message-copy").length, count()]]).toEqual([[0, 1, "1"], [1, "2"]]);
  });
});
