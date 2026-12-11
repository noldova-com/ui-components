/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { ChipComponent } from "../../../../src/app/components/chip/chip.component";
import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { MessageActionDirective } from "../../../../src/app/components/message/message-action.directive";
import { MessageFooterEndDirective } from "../../../../src/app/components/message/message-footer-end.directive";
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
import { MessageText } from "../../../../src/app/models/message-text";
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
  imports: [ChipComponent, IconButtonComponent, MessageActionDirective, MessageComponent, MessageFooterEndDirective],
  template: `
    <div class="article" role="article" tabindex="-1" style="width: 40rem" [attr.dir]="direction()">
      <nol-message [layout]="layout" [author]="author()" [time]="time" [blocks]="blocks()" [status]="status()" [continuation]="continuation()" [selected]="selected()" [header]="header()"
        [flashStart]="flashStart()" [timeFormat]="clock" labelId="label">
        <nol-chip nolMessageHeader class="state" [kind]="chipKind">Reviewing</nol-chip>
        <button type="button" nol-icon-button nolMessageAction class="rewind" icon="history" label="Rewind to here"></button>
        @if (stats()) {
          <button type="button" nol-icon-button nolMessageFooterEnd class="stats" icon="query_stats" label="Show stats"></button>
        }
      </nol-message>
    </div>
  `
})
class GutterHostComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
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
  public readonly flashStart: WritableSignal<Date | null> = signal(null);
  public readonly direction: WritableSignal<string | null> = signal(null);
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
}

describe("MessageComponent in a gutter", () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  it("lays out a message as its normal avatar in a gutter, then a name line of its name, the app's header content and the time, then its blocks, with its actions at its top end and no footer", async () => {
    const shown = await GutterMessageFixture.renderAsync();
    const main = [...shown.find(".nol-message-main").children].filter(t => !t.hasAttribute("hidden")).map(t => GutterMessageFixture.nameOf(t));

    expect([shown.childNames("nol-message"), [...shown.find(".nol-message-gutter").children].map(t => t.localName), shown.find("nol-avatar").classList.contains("nol-avatar-small"), main,
      [...shown.find(".nol-message-header").children].map(t => t.localName), shown.all(".nol-message-footer").length,
      [...shown.find(".nol-message-actions").children].map(t => t.classList.contains("rewind") ? "rewind" : t.classList.contains("nol-message-copy") ? "copy" : t.localName),
      shown.find("nol-message").classList.contains("nol-message-guttered"), shown.find("nol-message").classList.contains("nol-message-column")])
      .toEqual([["nol-message-gutter", "nol-message-main"], ["nol-avatar"], false, ["nol-message-header", "nol-message-content", "nol-message-actions"], ["span", "nol-chip", "time"], 0,
        ["rewind", "copy"], true, false]);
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

  it("starts 1rem down with a name line at least the avatar's height and the text 0.75rem after the gutter, and a continuation starts 0.25rem down with no name line or avatar", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync();
    const top = shown.rect(".nol-message-main").top - shown.rect("nol-message").top;
    const headerHeight = shown.rect(".nol-message-header").height;
    const gap = shown.rect(".nol-message-main").left - shown.rect(".nol-message-gutter").right;
    const gutterWidth = shown.rect(".nol-message-gutter").width;
    await shown.changeAsync(t => t.continuation.set(true));

    AppearanceFixture.expectPixels(top, AppearanceFixture.measureLook("space-4"));
    expect(headerHeight).toBeGreaterThanOrEqual(AppearanceFixture.measureLook("avatar") - 0.5);
    AppearanceFixture.expectPixels(gap, AppearanceFixture.measureLook("space-3"));
    AppearanceFixture.expectPixels(gutterWidth, AppearanceFixture.measureLook("avatar"));
    AppearanceFixture.expectPixels(shown.rect(".nol-message-main").top - shown.rect("nol-message").top, AppearanceFixture.measureLook("space-1"));
    expect([shown.all(".nol-message-header").length, shown.all("nol-avatar").length, shown.find("nol-message").classList.contains("nol-message-headless")]).toEqual([0, 0, true]);
  });

  it("shows a continuation's time in its gutter, on one line centered on the gutter and the first line, only on hover or focus", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.continuation.set(true));
    const park = await AppearanceFixture.parkPointerAsync();
    const resting = await RestingOpacityFixture.atAsync(shown.gutterTime, "0");
    shown.find(".article").focus();
    const focused = await RestingOpacityFixture.atAsync(shown.gutterTime, "1");
    shown.find(".article").blur();
    park.remove();
    await userEvent.hover(shown.find(".nol-message-content"));
    const hovered = await RestingOpacityFixture.atAsync(shown.gutterTime, "1");
    const firstLine = shown.find(".nol-message-content p").getBoundingClientRect();
    const box = shown.rect(".nol-message-gutter > time");
    const gutter = shown.rect(".nol-message-gutter");
    await GutterMessageFixture.leavePointerAsync();

    expect([resting, focused, hovered]).toEqual(["0", "1", "1"]);
    AppearanceFixture.expectPixels(box.top + box.height / 2, firstLine.top + firstLine.height / 2);
    AppearanceFixture.expectPixels(box.left + box.width / 2, gutter.left + gutter.width / 2);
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

  it("fills with the see-through toolbar hover fill on hover, while a selected message keeps the selected fill and a 3px accent bar inside its start edge, also in right to left", async () => {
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

    expect([resting, hovered, fill, ltr, rtl]).toEqual([GutterMessageFixture.colorOf("transparent"), GutterMessageFixture.colorOf("var(--nol-toolbar-hover)"),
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

  it("outlines a hovered message 1px dashed in Highlight inside its edges under forced colors, where its hover fill is dropped", async () => {
    AppearanceFixture.apply();
    await ForcedColorsFixture.activateAsync();
    const shown = await GutterMessageFixture.renderAsync();
    await userEvent.hover(shown.find(".nol-message-content"));
    const style = getComputedStyle(shown.find("nol-message"));
    const found = [style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset];
    await GutterMessageFixture.leavePointerAsync();
    const width = AppearanceFixture.measureLook("border-width");

    expect(found).toEqual(["dashed", `${width}px`, ForcedColorsFixture.resolve("Highlight"), `-${width}px`]);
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

  it("holds the app's footer-end items with its actions in one box at its top end", async () => {
    AppearanceFixture.apply();
    const shown = await GutterMessageFixture.renderAsync(t => t.stats.set(true));
    const message = shown.rect("nol-message");
    const tools = shown.rect(".nol-message-tools");

    expect([shown.childNames(".nol-message-tools"), shown.find(".nol-message-footer-end .stats").getAttribute("aria-label"), shown.all(".nol-message-footer").length])
      .toEqual([["nol-message-actions", "nol-message-footer-end"], "Show stats", 0]);
    AppearanceFixture.expectPixels(tools.top - message.top, AppearanceFixture.measureLook("space-1"));
    AppearanceFixture.expectPixels(message.right - tools.right, AppearanceFixture.measureLook("space-2"));
  });
});
