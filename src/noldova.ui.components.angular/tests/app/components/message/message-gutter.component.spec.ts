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
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { GalleryFixture } from "../../../fixtures/gallery.fixture";
import { RestingOpacityFixture } from "../../../fixtures/resting-opacity.fixture";

@Component({
  imports: [ChipComponent, IconButtonComponent, MessageActionDirective, MessageComponent, MessageFooterEndDirective],
  template: `
    <div class="article" role="article" tabindex="-1" style="width: 40rem">
      <nol-message [layout]="layout" [author]="author()" [time]="time" [blocks]="blocks()" [status]="status()" [continuation]="continuation()" [selected]="selected()" [header]="header()" [timeFormat]="clock" labelId="label">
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
}

describe("MessageComponent in a gutter", () => {
  let fixture: ComponentFixture<GutterHostComponent>;
  let host: GutterHostComponent;

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(() => AppearanceFixture.reset());

  async function renderAsync(change: (host: GutterHostComponent) => void = () => undefined): Promise<void> {
    fixture = TestBed.createComponent(GutterHostComponent);
    host = fixture.componentInstance;
    change(host);
    await fixture.whenStable();
  }

  async function changeAsync(change: () => void): Promise<void> {
    change();
    await fixture.whenStable();
  }

  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const all = (selector: string): HTMLElement[] => [...DomFixture.host(fixture).querySelectorAll<HTMLElement>(selector)];
  const rect = (selector: string): DOMRect => find(selector).getBoundingClientRect();
  const nameOf = (element: Element): string => element.classList[0] ?? element.localName;
  const colorOf = (value: string): string => GalleryFixture.colorOf(document.body, "background-color", value);

  it("lays out a message as its normal avatar in a gutter, then a name line of its name, the app's header content and the time, then its blocks, with its actions at its top end and no footer", async () => {
    await renderAsync();
    const shown = [...find(".nol-message-main").children].filter(t => !t.hasAttribute("hidden")).map(nameOf);

    expect([[...find("nol-message").children].map(nameOf), [...find(".nol-message-gutter").children].map(t => t.localName), find("nol-avatar").classList.contains("nol-avatar-small"), shown,
      [...find(".nol-message-header").children].map(t => t.localName), all(".nol-message-footer").length,
      [...find(".nol-message-actions").children].map(t => t.classList.contains("rewind") ? "rewind" : t.classList.contains("nol-message-copy") ? "copy" : t.localName),
      find("nol-message").classList.contains("nol-message-guttered"), find("nol-message").classList.contains("nol-message-column")])
      .toEqual([["nol-message-gutter", "nol-message-main"], ["nol-avatar"], false, ["nol-message-header", "nol-message-content", "nol-message-actions"], ["span", "nol-chip", "time"], 0,
        ["rewind", "copy"], true, false]);
  });

  it("draws the person's message like any other, with its avatar and name line and no bubble", async () => {
    await renderAsync(t => t.author.set(new MessageAuthor("me", "You", MessageAuthorKind.Person)));

    expect([find("nol-message").classList.contains("nol-message-bubble"), all(".nol-message-gutter nol-avatar").length, find(".nol-message-author").textContent?.trim()]).toEqual([false, 1, "You"]);
  });

  it("leaves the gutter of an app's own message empty, keeping its name line", async () => {
    await renderAsync(t => t.author.set(new MessageAuthor("app", "App", MessageAuthorKind.System)));

    expect([find(".nol-message-gutter").children.length, find(".nol-message-author").textContent?.trim()]).toEqual([0, "App"]);
  });

  it("starts 1rem down with a name line at least the avatar's height and the text 0.75rem after the gutter, and a continuation starts 0.25rem down with no name line or avatar", async () => {
    AppearanceFixture.apply();
    await renderAsync();
    const top = rect(".nol-message-main").top - rect("nol-message").top;
    const headerHeight = rect(".nol-message-header").height;
    const gap = rect(".nol-message-main").left - rect(".nol-message-gutter").right;
    const gutterWidth = rect(".nol-message-gutter").width;
    await changeAsync(() => host.continuation.set(true));

    AppearanceFixture.expectPixels(top, AppearanceFixture.measureLook("space-4"));
    expect(headerHeight).toBeGreaterThanOrEqual(AppearanceFixture.measureLook("avatar") - 0.5);
    AppearanceFixture.expectPixels(gap, AppearanceFixture.measureLook("space-3"));
    AppearanceFixture.expectPixels(gutterWidth, AppearanceFixture.measureLook("avatar"));
    AppearanceFixture.expectPixels(rect(".nol-message-main").top - rect("nol-message").top, AppearanceFixture.measureLook("space-1"));
    expect([all(".nol-message-header").length, all("nol-avatar").length, find("nol-message").classList.contains("nol-message-headless")]).toEqual([0, 0, true]);
  });

  it("shows a continuation's time in its gutter, centered on the first line, only on hover or focus", async () => {
    AppearanceFixture.apply();
    await renderAsync(t => t.continuation.set(true));
    const time = (): Element => find(".nol-message-gutter > time");
    const park = await AppearanceFixture.parkPointerAsync();
    const resting = await RestingOpacityFixture.atAsync(time, "0");
    find(".article").focus();
    const focused = await RestingOpacityFixture.atAsync(time, "1");
    find(".article").blur();
    park.remove();
    await userEvent.hover(find(".nol-message-content"));
    const firstLine = find(".nol-message-content p").getBoundingClientRect();
    const shown = rect(".nol-message-gutter > time");

    const gutter = rect(".nol-message-gutter");

    expect([resting, focused, await RestingOpacityFixture.atAsync(time, "1")]).toEqual(["0", "1", "1"]);
    AppearanceFixture.expectPixels(shown.top + shown.height / 2, firstLine.top + firstLine.height / 2);
    AppearanceFixture.expectPixels(shown.left + shown.width / 2, gutter.left + gutter.width / 2);
  });

  it("starts without a name line but with its avatar when the app turns its header off", async () => {
    await renderAsync(t => t.header.set(false));

    expect([all(".nol-message-header").length, all(".nol-message-gutter nol-avatar").length, all(".nol-message-gutter > time").length]).toEqual([0, 1, 0]);
  });

  it("shows no status row while it streams, is cancelled or fails, and never folds a long message behind Show more", async () => {
    await renderAsync(t => t.blocks.set([new MessageText(Array.from({ length: 200 }, (_, i) => `Line ${i}.`).join("\n\n"))]));
    const rows: number[] = [];
    for (const status of [MessageStatus.Streaming, MessageStatus.Cancelled, MessageStatus.Error]) {
      await changeAsync(() => host.status.set(status));
      rows.push(all(".nol-message-status, .nol-message-error").length);
    }

    expect([rows, all(".nol-message-more").length]).toEqual([[0, 0, 0], 0]);
  });

  it("fills with the hover color on hover, while a selected message keeps the selected fill and a 3px accent bar inside its start edge", async () => {
    AppearanceFixture.apply();
    await renderAsync();
    const park = await AppearanceFixture.parkPointerAsync();
    const resting = getComputedStyle(find("nol-message")).backgroundColor;
    park.remove();
    await userEvent.hover(find(".nol-message-content"));
    const hovered = getComputedStyle(find("nol-message")).backgroundColor;
    await changeAsync(() => host.selected.set(true));
    const selected = getComputedStyle(find("nol-message"));

    expect([resting, hovered, selected.backgroundColor, selected.boxShadow.includes("3px 0px 0px 0px inset")])
      .toEqual([colorOf("transparent"), colorOf("var(--nol-hover)"), colorOf("var(--nol-selected)"), true]);
  });

  it("holds the app's footer-end items with its actions in one box at its top end", async () => {
    AppearanceFixture.apply();
    await renderAsync(t => t.stats.set(true));
    const message = rect("nol-message");
    const tools = rect(".nol-message-tools");

    expect([[...find(".nol-message-tools").children].map(nameOf), find(".nol-message-footer-end .stats").getAttribute("aria-label"), all(".nol-message-footer").length])
      .toEqual([["nol-message-actions", "nol-message-footer-end"], "Show stats", 0]);
    AppearanceFixture.expectPixels(tools.top - message.top, AppearanceFixture.measureLook("space-1"));
    AppearanceFixture.expectPixels(message.right - tools.right, AppearanceFixture.measureLook("space-2"));
  });
});
