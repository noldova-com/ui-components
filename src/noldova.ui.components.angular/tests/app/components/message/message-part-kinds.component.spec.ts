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
import { MessageSlotDirective } from "../../../../src/app/components/message/message-slot.directive";
import { AvatarColor } from "../../../../src/app/enums/avatar-color";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { MessageAttachment } from "../../../../src/app/models/message-attachment";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageSlot } from "../../../../src/app/models/message-slot";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [MessageComponent, MessageSlotDirective],
  template: `
    <nol-message class="outer" [layout]="outerLayout()" [author]="author" [time]="time" [blocks]="blocks()" labelId="label">
      <ng-template nolMessageSlot="plain"><p>Worked for 2m.</p></ng-template>
      <ng-template nolMessageSlot="line" [nolMessageSlotLine]="isLine()"><p>Worked for 2m</p></ng-template>
      <ng-template nolMessageSlot="card" [nolMessageSlotKind]="kind()"><p>A plan</p></ng-template>
      <ng-template nolMessageSlot="live" nolMessageSlotKind="step" [nolMessageSlotLine]="true">
        @if (isLive()) {
          <p>Running</p>
        }
      </ng-template>
      <ng-template nolMessageSlot="said" nolMessageSlotKind="said">
        @for (name of said(); track name) {
          <div><nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="words" [labelId]="name" /></div>
        }
      </ng-template>
    </nol-message>
  `
})
class KindsHostComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly words: readonly MessageBlock[] = [new MessageText("Also check the tests.")];
  public readonly outerLayout: WritableSignal<MessageLayout> = signal(MessageLayout.Gutter);
  public readonly blocks: WritableSignal<readonly MessageBlock[]> = signal([]);
  public readonly kind: WritableSignal<string | null> = signal("card");
  public readonly isLine: WritableSignal<boolean> = signal(true);
  public readonly isLive: WritableSignal<boolean> = signal(false);
  public readonly said: WritableSignal<readonly string[]> = signal([]);
}

class KindsFixture {
  private readonly fixture: ComponentFixture<KindsHostComponent>;

  private constructor(fixture: ComponentFixture<KindsHostComponent>) {
    this.fixture = fixture;
  }

  // Each part's kind between those of its shown neighbours, in order, then the kind the list ends with.
  public get written(): readonly string[] {
    const content = DomFixture.one(DomFixture.host(this.fixture), ".outer > .nol-message-main > .nol-message-content");
    return [...[...content.children].map(t => ["data-nol-previous", "data-nol-part", "data-nol-next"].map(name => t.getAttribute(name) ?? "-").join(" ")),
      `${content.getAttribute("data-nol-ends") ?? "-"}${content.classList.contains("nol-message-ends-in-line") ? ", a line" : ""}`];
  }

  // How many of the classes that only a gutter's parts and their list have are set.
  public get marks(): number {
    return ["part-prose-before", "part-prose-after", "part-last-shown", "part-pictured-end", "several-parts", "ends-in-line"]
      .reduce((count, t) => count + DomFixture.host(this.fixture).querySelectorAll(`.nol-message-${t}`).length, 0);
  }

  public get isHolder(): boolean {
    return DomFixture.one(DomFixture.host(this.fixture), ".outer").classList.contains("nol-message-holder");
  }

  public get holders(): number {
    return DomFixture.host(this.fixture).querySelectorAll(".nol-message-holder").length;
  }

  public static async renderAsync(blocks: readonly MessageBlock[]): Promise<KindsFixture> {
    const shown = new KindsFixture(TestBed.createComponent(KindsHostComponent));
    await shown.changeAsync(t => t.blocks.set(blocks));
    return shown;
  }

  public async changeAsync(change: (host: KindsHostComponent) => void): Promise<void> {
    change(this.fixture.componentInstance);
    await this.fixture.whenStable();
  }
}

describe("MessageComponent's part kinds", () => {
  const text = new MessageText("The reader opens every row.");
  const slot = (id: string): MessageBlock => new MessageSlot(id);

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
  });

  afterEach(() => AppearanceFixture.reset());

  it("are written on each part with its shown neighbours', the kit's own where the app names none", async () => {
    const shown = await KindsFixture.renderAsync([text, new MessageAttachment("report", "report.txt", 2048, "text/plain"), slot("plain"), slot("line"), slot("card")]);

    expect(shown.written).toEqual(["- text attachment", "text attachment slot", "attachment slot line", "slot line card", "line card -", "card"]);
  });

  it("follow a part that comes and goes", async () => {
    const shown = await KindsFixture.renderAsync([text, slot("line")]);
    const before = shown.written;
    await shown.changeAsync(t => t.blocks.set([text, slot("line"), slot("card")]));
    const added = shown.written;
    await shown.changeAsync(t => t.blocks.set([text, slot("card")]));
    const removed = shown.written;
    await shown.changeAsync(t => t.blocks.set([]));

    expect(before).toEqual(["- text line", "text line -", "line, a line"]);
    expect(added).toEqual(["- text line", "text line card", "line card -", "card"]);
    expect(removed).toEqual(["- text card", "text card -", "card"]);
    expect(shown.written.at(-1)).toBe("-");
  });

  it("pass over a part that draws nothing, and follow it while it shows and hides", async () => {
    const shown = await KindsFixture.renderAsync([text, slot("live"), slot("card"), slot("live")]);
    const hidden = ["- text card", "- - -", "text card -", "- - -", "card"];
    const states = [shown.written];
    for (const isLive of [true, false]) {
      await shown.changeAsync(t => t.isLive.set(isLive));
      states.push(shown.written);
    }

    expect(states).toEqual([hidden, ["- text step", "text step card", "step card step", "card step -", "step, a line"], hidden]);
  });

  it("follow a part whose kind changes, with nothing drawn anew", async () => {
    const shown = await KindsFixture.renderAsync([text, slot("card"), slot("line")]);
    await shown.changeAsync(t => t.kind.set("files"));
    const renamed = shown.written;
    await shown.changeAsync(t => t.kind.set(null));
    const unnamed = shown.written;
    await shown.changeAsync(t => t.isLine.set(false));

    expect(renamed).toEqual(["- text files", "text files line", "files line -", "line, a line"]);
    expect(unnamed).toEqual(["- text slot", "text slot line", "slot line -", "line, a line"]);
    expect(shown.written).toEqual(["- text slot", "text slot slot", "slot slot -", "slot"]);
  });

  it("go with the gutter, with every other mark of it, and come back with it", async () => {
    const shown = await KindsFixture.renderAsync([text, slot("card"), slot("line")]);
    const before = [shown.written, shown.marks];
    await shown.changeAsync(t => t.outerLayout.set(MessageLayout.Row));
    const gone = [shown.written, shown.marks];
    await shown.changeAsync(t => t.blocks.set([text, slot("line"), slot("card")]));
    const changed = [shown.written, shown.marks];
    await shown.changeAsync(t => t.outerLayout.set(MessageLayout.Gutter));

    expect(before).toEqual([["- text card", "text card line", "card line -", "line, a line"], 3]);
    expect([gone, changed]).toEqual([[["- - -", "- - -", "- - -", "-"], 0], [["- - -", "- - -", "- - -", "-"], 0]]);
    expect(shown.written).toEqual(["- text line", "text line card", "line card -", "card"]);
  });

  it("mark the message that holds others until the last of them goes, and none of those inside", async () => {
    const shown = await KindsFixture.renderAsync([text, slot("said")]);
    const states = [shown.isHolder];
    for (const said of [["one"], ["one", "two"], ["two"], [], ["three", "four"], []]) {
      await shown.changeAsync(t => t.said.set(said));
      states.push(shown.isHolder);

      expect(shown.holders).toBe(said.length > 0 ? 1 : 0);
    }

    expect(states).toEqual([false, true, true, true, false, true, false]);
  });
});
