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

import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

@Component({
  imports: [MessageComponent],
  template: `
    <div style="width: 30rem; margin: 2rem">
      <nol-message [author]="author" [time]="time" [blocks]="blocks" />
      <nol-message [author]="author" [time]="time" [blocks]="blocks" [continuation]="continuation()" />
      <nol-message [author]="author" [time]="time" [blocks]="blocks" [continuation]="true" />
      <nol-message [author]="author" [time]="time" [blocks]="blocks" />
    </div>
  `
})
class ChatHostComponent {
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(0);
  public readonly blocks: readonly MessageBlock[] = [new MessageText("One line.\n\nAnother line.\n\nA third line.\n\nThe last line.")];
  public readonly continuation: WritableSignal<boolean> = signal(true);
}

describe("The actions of a continuation while the pointer goes up to them", () => {
  let fixture: ComponentFixture<ChatHostComponent>;
  let time: TestTimeSource;
  let messages: readonly HTMLElement[];

  beforeEach(async () => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [provideMarkdown(), { provide: ClockTokens.timeSource, useValue: time }] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(ChatHostComponent);
    await fixture.whenStable();
    messages = DomFixture.all(DomFixture.host(fixture), "nol-message");
  });

  afterEach(() => AppearanceFixture.reset());

  // Moves the real pointer over a message, near its start, the given distance under its top, or over its bottom when negative.
  async function pointAsync(index: number, distance: number): Promise<void> {
    const box = DomFixture.at(messages, index).getBoundingClientRect();
    await userEvent.hover(document.documentElement, { position: { x: box.left + 80, y: distance < 0 ? box.bottom + distance : box.top + distance }, force: true });
  }

  function shown(): readonly number[] {
    return messages.map((_, index) => index).filter(t => getComputedStyle(DomFixture.one(DomFixture.at(messages, t), ".nol-message-actions")).opacity === "1");
  }

  it("keeps them while it crosses the message before, which shows its own only once the wait ends", async () => {
    await pointAsync(1, 20);
    const before = shown();
    await pointAsync(0, -8);
    const crossing = shown();
    time.advance(140);
    await pointAsync(0, -10);
    time.advance(140);
    await pointAsync(0, -12);
    const moving = shown();
    time.advance(20);

    expect([before, crossing, moving, shown()]).toEqual([[1], [1], [1], [0]]);
  });

  it("shows the crossed message's own once the pointer rests there", async () => {
    await pointAsync(1, 20);
    await pointAsync(0, -8);
    time.advance(149);
    const waiting = shown();
    time.advance(1);

    expect([waiting, shown()]).toEqual([[1], [0]]);
  });

  it("keeps them for good once the pointer reaches them", async () => {
    await pointAsync(1, 20);
    await pointAsync(0, -8);
    await userEvent.hover(DomFixture.one(DomFixture.at(messages, 1), ".nol-message-actions button"));
    const reached = shown();
    time.advance(1000);

    expect([reached, shown()]).toEqual([[1], [1]]);
  });

  it("leaves no trail behind a pointer that moves down or up a chat", async () => {
    const idle = time.timerCount;
    const seen: (readonly number[])[] = [];
    for (const index of [0, 1, 2, 3, 2, 1, 0]) {
      await pointAsync(index, 40);
      seen.push(shown());
    }

    expect([seen, time.timerCount]).toEqual([[[0], [1], [2], [3], [2], [1], [0]], idle]);
  });

  it("shows one message's at a time while the pointer goes up along the edges of the messages", async () => {
    await pointAsync(2, 20);
    await pointAsync(1, -8);
    const first = shown();
    await pointAsync(1, 20);
    const second = shown();
    await pointAsync(0, -8);

    expect([first, second, shown()]).toEqual([[2], [1], [1]]);
  });

  it("hides them at once when the pointer goes on above them", async () => {
    await pointAsync(1, 20);
    await pointAsync(0, -8);
    await pointAsync(0, 10);

    expect(shown()).toEqual([0]);
  });

  it("hides them at once when the pointer leaves downwards, and a message's with a header in any direction", async () => {
    await pointAsync(1, 40);
    await pointAsync(2, 8);
    const down = shown();
    await pointAsync(3, 8);
    await pointAsync(2, -8);

    expect([down, shown()]).toEqual([[2], [2]]);
  });

  it("ends the wait when something scrolls", async () => {
    await pointAsync(1, 20);
    await pointAsync(0, -8);
    const waiting = shown();
    document.dispatchEvent(new Event("scroll"));

    expect([waiting, shown()]).toEqual([[1], [0]]);
  });

  it("ends the wait of a message that is no continuation any more", async () => {
    await pointAsync(1, 20);
    await pointAsync(0, -8);
    const waiting = DomFixture.at(messages, 1).className;
    fixture.componentInstance.continuation.set(false);
    await fixture.whenStable();

    expect(waiting).toContain("nol-message-actions-waiting");
    expect(DomFixture.host(fixture).querySelectorAll(".nol-message-actions-waiting, .nol-message-actions-held")).toHaveLength(0);
  });
});
