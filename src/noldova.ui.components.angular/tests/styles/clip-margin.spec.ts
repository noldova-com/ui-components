/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { ChipComponent } from "../../src/app/components/chip/chip.component";
import { MarkdownViewComponent } from "../../src/app/components/markdown-view/markdown-view.component";
import { MessageComponent } from "../../src/app/components/message/message.component";
import { MessageAuthorKind } from "../../src/app/enums/message-author-kind";
import { MessageAuthor } from "../../src/app/models/message-author";
import { MessageText } from "../../src/app/models/message-text";
import { provideMarkdown } from "../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../fixtures/dom-change.fixture";
import { DomFixture } from "../fixtures/dom.fixture";

@Component({
  imports: [ChipComponent, MarkdownViewComponent, MessageComponent],
  template: `
    @for (scope of scopes; track scope) {
      <div [class]="scope" [style.--nol-type-scale]="scale">
        <nol-chip>Reviewing</nol-chip>
        <nol-markdown-view text="So $x^2$ grows." [math]="true" />
        <nol-message [author]="author" [time]="time" [blocks]="blocks" [labelId]="'message-' + scope" />
      </div>
    }
  `
})
class ClipMarginHostComponent {
  public static readonly SCALE: number = 1.5;

  public readonly scopes: readonly string[] = ["plain", "nol-type-scope"];
  public readonly scale: number = ClipMarginHostComponent.SCALE;
  public readonly author: MessageAuthor = new MessageAuthor("builder", "Builder", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(2026, 9, 13, 14, 5);
  public readonly blocks: readonly MessageText[] = [new MessageText("Every stop is listed.")];
}

describe("The room a clipped text leaves for what is drawn outside it", () => {
  let fixture: ComponentFixture<ClipMarginHostComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(ClipMarginHostComponent);
    await fixture.whenStable();
    await DomChangeFixture.untilAsync(() => expect(DomFixture.host(fixture).querySelectorAll(".nol-markdown-math .katex")).toHaveLength(2));
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  it.each([".nol-chip-text", ".nol-markdown-math", ".nol-message-collapsed"])("is taken by the browser for %s, and grows with the text in a type scope", selector => {
    const margins = [...DomFixture.host(fixture).querySelectorAll<HTMLElement>(selector)].map(t => getComputedStyle(t).overflowClipMargin.replace("padding-box ", ""));
    const room = AppearanceFixture.measureLook("space-1");

    expect(room).toBeGreaterThan(0);
    expect(margins).toEqual([`${room}px`, `${room * ClipMarginHostComponent.SCALE}px`]);
  });
});
