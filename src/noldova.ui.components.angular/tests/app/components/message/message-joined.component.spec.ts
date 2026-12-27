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
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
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
    <div style="width: 40rem; margin-inline: 6rem">
      <nol-message class="above" [layout]="layout()" [hanging]="true" [author]="author" [time]="time" [blocks]="above()" [footer]="footer()" [followed]="joined()">
        <ng-template nolMessageSlot="steps" [nolMessageSlotLine]="true"><p class="steps" style="margin: 0">Worked for 2m</p></ng-template>
        <ng-template nolMessageSlot="later" [nolMessageSlotLine]="true"><p class="later" style="margin: 0">Worked for 3m</p></ng-template>
        <ng-template nolMessageSlot="nothing"></ng-template>
        <ng-template nolMessageSlot="quiet" [nolMessageSlotLine]="true"></ng-template>
      </nol-message>
      <nol-message class="below" [layout]="layout()" [hanging]="true" [author]="author" [time]="time" [blocks]="below()" [continuation]="continuation()" [footer]="false"
        [followsText]="joined()">
        <ng-template nolMessageSlot="later" [nolMessageSlotLine]="true"><p class="later" style="margin: 0">Worked for 3m</p></ng-template>
      </nol-message>
    </div>
  `
})
class JoinedHostComponent {
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly layout: WritableSignal<MessageLayout> = signal(MessageLayout.Gutter);
  public readonly above: WritableSignal<readonly MessageBlock[]> = signal([new MessageText("One **line**\n\nAnd **another**")]);
  public readonly below: WritableSignal<readonly MessageBlock[]> = signal([new MessageText("Then **more**")]);
  public readonly joined: WritableSignal<boolean> = signal(true);
  public readonly continuation: WritableSignal<boolean> = signal(true);
  public readonly footer: WritableSignal<boolean> = signal(false);
}

@Component({
  imports: [MessageComponent, MessageSlotDirective],
  template: `
    <div style="width: 40rem; margin-inline: 6rem">
      <nol-message class="outer" [layout]="layouts.Gutter" [hanging]="true" [author]="author" [time]="time" [blocks]="outer" [continuation]="true" [footer]="false"
        [followsText]="joined()">
        <ng-template nolMessageSlot="said">
          <nol-message class="inner" [layout]="layout()" [hanging]="true" [author]="author" [time]="time" [blocks]="words" [continuation]="continuation()" [footer]="false" />
        </ng-template>
      </nol-message>
      <nol-message class="alone" [layout]="layout()" [hanging]="true" [author]="author" [time]="time" [blocks]="words" [continuation]="continuation()" [footer]="false" />
    </div>
  `
})
class NestedJoinedHostComponent {
  public readonly layouts: typeof MessageLayout = MessageLayout;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly outer: readonly MessageBlock[] = [new MessageText("Then **more**"), new MessageSlot("said")];
  public readonly words: readonly MessageBlock[] = [new MessageText("Also check the tests.")];
  public readonly layout: WritableSignal<MessageLayout> = signal(MessageLayout.Gutter);
  public readonly continuation: WritableSignal<boolean> = signal(false);
  public readonly joined: WritableSignal<boolean> = signal(false);
}

class JoinedFixture {
  public readonly fixture: ComponentFixture<JoinedHostComponent>;

  private constructor(fixture: ComponentFixture<JoinedHostComponent>) {
    this.fixture = fixture;
  }

  public static async renderAsync(change: (host: JoinedHostComponent) => void): Promise<JoinedFixture> {
    AppearanceFixture.apply();
    const shown = new JoinedFixture(TestBed.createComponent(JoinedHostComponent));
    await shown.changeAsync(change);
    return shown;
  }

  public async changeAsync(change: (host: JoinedHostComponent) => void): Promise<void> {
    change(this.fixture.componentInstance);
    await this.fixture.whenStable();
  }

  public find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), selector);
  }

  public last(selector: string): HTMLElement {
    const found = [...DomFixture.host(this.fixture).querySelectorAll<HTMLElement>(selector)].at(-1);
    return found ?? this.find(selector);
  }

  public paragraphGap(): number {
    const [first, second] = [this.find(".above p:first-child"), this.last(".above nol-message-run p")];
    return this.capitalsOf(second) - this.baselineOf(first);
  }

  public seenGap(before: HTMLElement, after: HTMLElement): number {
    return this.capitalsOf(after) - this.baselineOf(before);
  }

  private baselineOf(element: HTMLElement): number {
    const probe = document.createElement("span");
    probe.style.display = "inline-block";
    element.append(probe);
    const baseline = probe.getBoundingClientRect().bottom;
    probe.remove();
    return baseline;
  }

  private capitalsOf(element: HTMLElement): number {
    const probe = document.createElement("span");
    probe.style.display = "inline-block";
    probe.style.setProperty("text-box", "trim-both cap alphabetic");
    probe.textContent = "H";
    element.prepend(probe);
    const top = probe.getBoundingClientRect().top;
    probe.remove();
    return top;
  }
}

describe("MessageComponent read on from the one above it", () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(() => AppearanceFixture.reset());

  for (const endsInLine of [false, true])
    for (const startsInLine of [false, true])
      it(`keeps the gap from a ${endsInLine ? "muted line" : "text"} that ends the one above to a ${startsInLine ? "muted line" : "text"} that starts the one below as inside one message`, async () => {
        const above = [new MessageText("One **line**"), ...endsInLine ? [new MessageSlot("steps")] : [], new MessageSlot(endsInLine || startsInLine ? "nothing" : "quiet")];
        const below = [...startsInLine ? [new MessageSlot("later")] : [], new MessageText("Then **more**")];
        const before = endsInLine ? ".steps" : "nol-message-run p";
        const after = startsInLine ? ".later" : "nol-message-run p";
        const shown = await JoinedFixture.renderAsync(t => {
          t.above.set([...above, ...below]);
          t.below.set([]);
        });
        const inside = shown.seenGap(shown.find(`.above ${before}`), shown.last(`.above ${after}`));
        await shown.changeAsync(t => {
          t.above.set(above);
          t.below.set(below);
        });

        AppearanceFixture.expectPixels(shown.seenGap(shown.find(`.above ${before}`), shown.find(`.below ${after}`)), inside);
      });

  it("keeps the gap between two paragraphs from its text to the text below", async () => {
    const shown = await JoinedFixture.renderAsync(t => t.joined.set(true));

    AppearanceFixture.expectPixels(shown.seenGap(shown.last(".above nol-message-run p"), shown.find(".below nol-message-run p")), shown.paragraphGap());
  });

  it("starts at its top again, the message above ending with its line's box, once neither says so", async () => {
    const shown = await JoinedFixture.renderAsync(t => {
      t.above.update(blocks => [...blocks, new MessageSlot("steps")]);
      t.joined.set(false);
    });

    expect(getComputedStyle(shown.find(".below")).paddingTop).toBe("0px");
    AppearanceFixture.expectPixels(shown.find(".above").getBoundingClientRect().bottom, shown.find(".above .steps").getBoundingClientRect().bottom);
  });

  it("moves a continuation's time in the margin down with its text", async () => {
    const shown = await JoinedFixture.renderAsync(t => t.joined.set(false));
    const offset = (): number => shown.find(".below .nol-message-gutter").getBoundingClientRect().top - shown.find(".below nol-message-run p").getBoundingClientRect().top;
    const apart = offset();
    await shown.changeAsync(t => t.joined.set(true));

    AppearanceFixture.expectPixels(offset(), apart);
  });

  for (const layout of [MessageLayout.Gutter, MessageLayout.Row])
    for (const continues of layout === MessageLayout.Row ? [false] : [false, true])
      it(`leaves the ${continues ? "time" : "avatar"} of a message in its slot, in the layout ${layout}, where it stands in a message alone`, async () => {
        AppearanceFixture.apply();
        const created = TestBed.createComponent(NestedJoinedHostComponent);
        created.componentInstance.layout.set(layout);
        created.componentInstance.continuation.set(continues);
        const boxOf = (selector: string): DOMRect => DomFixture.one(DomFixture.host(created), selector).getBoundingClientRect();
        const offsetIn = (name: string): DOMPoint => {
          const message = boxOf(name);
          const shown = boxOf(`${name} > .nol-message-gutter > ${continues ? ".nol-message-time" : ".nol-message-avatar"}`);
          return new DOMPoint(shown.left - message.left, shown.top - message.top);
        };
        for (const joined of [false, true]) {
          created.componentInstance.joined.set(joined);
          await created.whenStable();
          const [inner, alone] = [offsetIn(".inner"), offsetIn(".alone")];

          AppearanceFixture.expectPixels(inner.x, alone.x);
          AppearanceFixture.expectPixels(inner.y, alone.y);
        }
      });

  it("changes nothing in a message with a name line, above a footer line or in another layout", async () => {
    const shown = await JoinedFixture.renderAsync(t => {
      t.above.update(blocks => [...blocks, new MessageSlot("steps")]);
      t.continuation.set(false);
      t.footer.set(true);
    });
    const heights = (): number[] => [shown.find(".above"), shown.find(".below")].map(t => t.getBoundingClientRect().height);
    const named = heights();
    await shown.changeAsync(t => t.joined.set(false));
    const namedApart = heights();
    await shown.changeAsync(t => {
      t.layout.set(MessageLayout.Column);
      t.continuation.set(true);
      t.footer.set(false);
    });
    const columnApart = heights();
    await shown.changeAsync(t => t.joined.set(true));

    expect([named, heights()]).toEqual([namedApart, columnApart]);
  });
});
