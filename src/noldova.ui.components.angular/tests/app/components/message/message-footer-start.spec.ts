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

import { ButtonComponent } from "../../../../src/app/components/button/button.component";
import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MessageActionDirective } from "../../../../src/app/components/message/message-action.directive";
import { MessageFooterEndDirective } from "../../../../src/app/components/message/message-footer-end.directive";
import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { ButtonSize } from "../../../../src/app/enums/button-size";
import { ButtonVariant } from "../../../../src/app/enums/button-variant";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [ButtonComponent, IconButtonComponent, MessageActionDirective, MessageComponent, MessageFooterEndDirective],
  template: `
    <div class="article" style="width: 40rem; margin-inline: 6rem" [attr.dir]="direction()">
      <nol-message [layout]="layout()" [author]="author()" [time]="time" [blocks]="blocks" [copyable]="buttons().includes('copy')">
        @if (buttons().includes("rewind")) {
          <button type="button" nol-icon-button nolMessageAction class="rewind" icon="history" label="Rewind to here"></button>
        }
        <span nolMessageFooterStart class="work">Worked for 39s</span>
        @if (buttons().includes("tokens")) {
          <button type="button" nol-button nolMessageFooterEnd class="tokens" [variant]="text" [size]="compact">1.2K in · 300 out</button>
        }
        @if (buttons().includes("stats")) {
          <button type="button" nol-icon-button nolMessageFooterEnd class="stats" icon="query_stats" label="Show stats"></button>
        }
      </nol-message>
    </div>
  `
})
class FooterStartHostComponent {
  public readonly text: ButtonVariant = ButtonVariant.Text;
  public readonly compact: ButtonSize = ButtonSize.Compact;
  public readonly time: Date = new Date(2026, 11, 14, 12, 0);
  public readonly blocks: readonly MessageBlock[] = [new MessageText("The build passed.")];
  public readonly layout: WritableSignal<MessageLayout> = signal(MessageLayout.Gutter);
  public readonly author: WritableSignal<MessageAuthor> = signal(new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent));
  public readonly direction: WritableSignal<"ltr" | "rtl"> = signal("ltr");
  public readonly buttons: WritableSignal<readonly string[]> = signal([]);
}

class FirstButton {
  public readonly name: string;
  public readonly selector: string;
  public readonly buttons: readonly string[];

  public constructor(name: string, selector: string, buttons: readonly string[]) {
    this.name = name;
    this.selector = selector;
    this.buttons = buttons;
  }
}

describe("MessageComponent with footer-start content", () => {
  let fixture: ComponentFixture<FooterStartHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(FooterStartHostComponent);
  });

  afterEach(() => AppearanceFixture.reset());

  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const fillInsetOf = (button: HTMLElement): number => {
    const fill = Number.parseFloat(getComputedStyle(button, "::before").width);
    return Number.isNaN(fill) ? 0 : (button.getBoundingClientRect().width - fill) / 2;
  };
  const gapBefore = (selector: string): number => {
    const button = find(selector);
    const [box, work] = [button.getBoundingClientRect(), find(".work").getBoundingClientRect()];
    return (fixture.componentInstance.direction() === "rtl" ? work.left - box.right : box.left - work.right) + fillInsetOf(button);
  };

  const firsts = [new FirstButton("an action", ".rewind", ["rewind", "copy", "stats"]), new FirstButton("Copy", ".nol-message-copy", ["copy", "stats"]),
    new FirstButton("a footer-end icon button", ".stats", ["stats"]), new FirstButton("a footer-end text button", ".tokens", ["tokens", "stats"])];

  for (const first of firsts)
    for (const direction of ["ltr", "rtl"] as const)
      it(`ends 0.5rem before the fill of ${first.name} when that comes first, ${direction}`, async () => {
        fixture.componentInstance.buttons.set(first.buttons);
        fixture.componentInstance.direction.set(direction);
        await fixture.whenStable();

        AppearanceFixture.expectPixels(gapBefore(first.selector), AppearanceFixture.measureLook("space-2"));
      });

  it("ends 0.5rem before the first fill under a person's bubble too", async () => {
    fixture.componentInstance.buttons.set(["copy"]);
    fixture.componentInstance.layout.set(MessageLayout.Column);
    fixture.componentInstance.author.set(new MessageAuthor("me", "You", MessageAuthorKind.Person));
    await fixture.whenStable();

    expect(find("nol-message").classList.contains("nol-message-bubble")).toBe(true);
    AppearanceFixture.expectPixels(gapBefore(".nol-message-copy"), AppearanceFixture.measureLook("space-2"));
  });

  for (const [name, end] of [["icon", "stats"], ["text", "tokens"]] as const)
    for (const direction of ["ltr", "rtl"] as const)
      it(`ends 0.5rem before the time under a person's bubble whose only button is a footer-end ${name} button, which follows the time, ${direction}`, async () => {
        fixture.componentInstance.buttons.set([end]);
        fixture.componentInstance.direction.set(direction);
        fixture.componentInstance.layout.set(MessageLayout.Column);
        fixture.componentInstance.author.set(new MessageAuthor("me", "You", MessageAuthorKind.Person));
        await fixture.whenStable();
        const [time, button] = [find(".nol-message-footer > time").getBoundingClientRect(), find(`.${end}`).getBoundingClientRect()];

        expect(find("nol-message").classList.contains("nol-message-bubble")).toBe(true);
        AppearanceFixture.expectPixels(gapBefore(".nol-message-footer > time"), AppearanceFixture.measureLook("space-2"));
        expect(direction === "rtl" ? time.left - button.right : button.left - time.right).toBeGreaterThanOrEqual(-0.5);
      });

  it("moves nothing when the footer line shows, and keeps its buttons touching", async () => {
    fixture.componentInstance.buttons.set(["tokens", "stats"]);
    await fixture.whenStable();
    const places = (): readonly number[] => [".work", ".tokens", ".stats"].flatMap(t => [find(t).getBoundingClientRect().left, find(t).getBoundingClientRect().right]);
    const resting = places();
    await userEvent.hover(find(".stats"));
    const hovered = places();
    await userEvent.unhover(find(".stats"));

    expect(hovered).toEqual(resting);
    AppearanceFixture.expectPixels(find(".stats").getBoundingClientRect().left, find(".tokens").getBoundingClientRect().right);
  });
});
