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
import { MessageCode } from "../../../../src/app/models/message-code";
import { MessageSlot } from "../../../../src/app/models/message-slot";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [MessageComponent, MessageSlotDirective],
  template: `
    <nol-message style="width: 40rem" [layout]="layout()" [author]="author" [time]="time" [blocks]="blocks()" [continuation]="continuation()" labelId="label">
      <ng-template nolMessageSlot="plain"><p style="margin: 0; line-height: 1.25rem">The work went on for 2m.</p></ng-template>
      <ng-template nolMessageSlot="margins"><p style="margin: 1rem 0; line-height: 1.25rem">With margins of its own.</p></ng-template>
      <ng-template nolMessageSlot="line" [nolMessageSlotLine]="true"><p style="margin: 0">Worked for 2m</p></ng-template>
      <ng-template nolMessageSlot="attached" [nolMessageSlotAttached]="true"><p style="margin: 0">Under the part before</p></ng-template>
      <ng-template nolMessageSlot="apart" [nolMessageSlotAttached]="true" nolMessageSlotAttachedGap="0.8125rem"><p style="margin: 0">Under it with a gap of its own</p></ng-template>
      <ng-template nolMessageSlot="attached-line" [nolMessageSlotAttached]="true" [nolMessageSlotLine]="true"><p style="margin: 0">A line under it</p></ng-template>
      <ng-template nolMessageSlot="nothing"></ng-template>
      <ng-template nolMessageSlot="live">
        @if (isLive()) {
          <p style="margin: 0; line-height: 1.25rem">Running</p>
        }
      </ng-template>
      <ng-template nolMessageSlot="live-line" [nolMessageSlotLine]="true">
        @if (isLive()) {
          <p style="margin: 0">Running for 2s</p>
        }
      </ng-template>
    </nol-message>
  `
})
class PartsHostComponent {
  public readonly layout: WritableSignal<MessageLayout> = signal(MessageLayout.Gutter);
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent, null, null, null, AvatarColor.Teal);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly blocks: WritableSignal<readonly MessageBlock[]> = signal([]);
  public readonly continuation: WritableSignal<boolean> = signal(false);
  public readonly isLive: WritableSignal<boolean> = signal(false);
}

class PartsFixture {
  public static readonly kinds: readonly string[] = ["text", "fence", "code", "attachment", "plain", "margins", "line", "attached", "apart", "attached-line", "nothing"];
  public readonly host: PartsHostComponent;
  private readonly fixture: ComponentFixture<PartsHostComponent>;

  private constructor(fixture: ComponentFixture<PartsHostComponent>) {
    this.fixture = fixture;
    this.host = fixture.componentInstance;
  }

  public get display(): string {
    return getComputedStyle(this.content).display;
  }

  public get textGap(): number {
    return Number.parseFloat(getComputedStyle(this.content).getPropertyValue("--nol-message-text-gap"));
  }

  private get content(): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), ".nol-message-content");
  }

  public static async renderAsync(kinds: readonly string[]): Promise<PartsFixture> {
    const shown = new PartsFixture(TestBed.createComponent(PartsHostComponent));
    await shown.changeAsync(t => t.blocks.set(kinds.map(kind => PartsFixture.blockOf(kind))));
    await expect.poll(() => [...DomFixture.host(shown.fixture).querySelectorAll(".nol-message-run-content")].every(t => t.querySelector("strong, nol-code-block") !== null)).toBe(true);
    return shown;
  }

  public static blockOf(kind: string): MessageBlock {
    switch (kind) {
      case "text":
        return new MessageText("The reader opens **every row** of the table.");
      case "fence":
        return new MessageText("```\nconst rows = 3;\n```");
      case "code":
        return new MessageCode("const rows = 3;");
      case "attachment":
        return new MessageAttachment("report", "report.txt", 2048, "text/plain");
      default:
        return new MessageSlot(kind);
    }
  }

  public async changeAsync(change: (host: PartsHostComponent) => void): Promise<void> {
    change(this.host);
    await this.fixture.whenStable();
  }

  public places(): readonly string[] {
    const top = DomFixture.host(this.fixture).getBoundingClientRect().top;
    return [...DomFixture.host(this.fixture).querySelectorAll(".nol-message-main > *, .nol-message-part")].map(t => {
      const box = t.getBoundingClientRect();
      return `${t.classList[0] ?? t.localName} ${box.top - top} ${box.left} ${box.width} ${box.height}`;
    });
  }

  public placesInColumn(): readonly string[] {
    this.content.style.display = "flex";
    const places = this.places();
    this.content.style.removeProperty("display");
    return places;
  }
}

describe("MessageComponent's parts", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
  });

  afterEach(() => AppearanceFixture.reset());

  for (const kind of PartsFixture.kinds)
    for (const continuation of [false, true])
      it(`stand where a flex column puts them, first, last and next to every other kind, with ${kind} parts in a ${continuation ? "continuation" : "message with a name line"}`, async () => {
        const shown = await PartsFixture.renderAsync([kind, ...PartsFixture.kinds.flatMap(t => [t, kind])]);
        await shown.changeAsync(t => t.continuation.set(continuation));

        expect(shown.display).toBe("flow-root");
        expect(shown.textGap).toBeGreaterThan(0);
        expect(shown.places()).toEqual(shown.placesInColumn());
      });

  it.each(AppearanceFixture.themes)("stay where a flex column puts them while one of them shows and hides, as a block and as a line, in $name", async theme => {
    AppearanceFixture.apply(theme);
    const shown = await PartsFixture.renderAsync(["live-line", "text", "live", "line", "live-line", "text", "live", "live-line"]);
    for (const isLive of [false, true, false, true]) {
      await shown.changeAsync(t => t.isLive.set(isLive));

      expect(shown.display).toBe("flow-root");
      expect(shown.places()).toEqual(shown.placesInColumn());
    }
  });

  it("are named in each rule that asks for a part's place among the others, since a rule for any element there styles the whole message again with each new part", async () => {
    await PartsFixture.renderAsync(["line", "text", "line"]);
    const selectorsOf = (rules: CSSRuleList): string[] => [...rules].flatMap(t => t instanceof CSSStyleRule ? [t.selectorText] : t instanceof CSSGroupingRule ? selectorsOf(t.cssRules) : []);
    const selectors = [...document.styleSheets].flatMap(t => selectorsOf(t.cssRules)).filter(t => t.includes("nol-message"));

    expect(selectors.filter(t => t.includes("~")).length).toBeGreaterThan(0);
    expect(selectors.filter(t => /[~+]\s*\*/.test(t)), "A rule that ends in ~ * or + * makes the browser style the whole message again with each part put before another: name the part's class instead of *.").toEqual([]);
  });

  it("are a flex column while only one of them shows, and outside a gutter", async () => {
    const shown = await PartsFixture.renderAsync(["nothing", "text", "live"]);
    const displays = [shown.display];
    await shown.changeAsync(t => t.isLive.set(true));
    displays.push(shown.display);
    await shown.changeAsync(t => t.isLive.set(false));
    displays.push(shown.display);
    await shown.changeAsync(t => t.isLive.set(true));
    await shown.changeAsync(t => t.layout.set(MessageLayout.Row));
    displays.push(shown.display);

    expect(displays).toEqual(["flex", "flow-root", "flex", "flex"]);
  });
});
