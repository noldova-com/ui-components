/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { AvatarColor } from "../../../../src/app/enums/avatar-color";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [MessageComponent],
  template: `<nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="blocks" [flashStart]="flashStart()" />`
})
class FlashHostComponent {
  public readonly layout: MessageLayout = MessageLayout.Column;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly blocks: readonly MessageBlock[] = [new MessageText("Hello **there**")];
  public readonly flashStart: WritableSignal<Date | null> = signal(null);
}

describe("MessageComponent's reads of its flash", () => {
  let fixture: ComponentFixture<FlashHostComponent>;

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(() => {
    vi.restoreAllMocks();
    AppearanceFixture.reset();
  });

  async function changeAsync(change: () => void): Promise<void> {
    change();
    await fixture.whenStable();
  }

  it("reads no animations for a flash while it has no start: when it is drawn, when its start is cleared, and when a flash animation starts", async () => {
    AppearanceFixture.apply();
    const reads = vi.spyOn(Element.prototype, "getAnimations");
    fixture = TestBed.createComponent(FlashHostComponent);
    await fixture.whenStable();
    const message = DomFixture.one(DomFixture.host(fixture), "nol-message");
    const host = fixture.componentInstance;
    const drawn = reads.mock.contexts.filter(t => t === message).length;
    await changeAsync(() => host.flashStart.set(new Date()));
    const started = reads.mock.contexts.filter(t => t === message).length;
    await changeAsync(() => host.flashStart.set(null));
    const cleared = reads.mock.contexts.filter(t => t === message).length;
    message.dispatchEvent(new AnimationEvent("animationstart", { animationName: "nol-message-flash" }));
    const restarted = reads.mock.contexts.filter(t => t === message).length;

    expect([drawn, started > 0, cleared - started, restarted - cleared]).toEqual([0, true, 0, 0]);
  });
});
