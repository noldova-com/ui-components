/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { LinkReferenceChipComponent } from "../../src/app/components/link-reference/link-reference-chip.component";
import { MarkdownViewComponent } from "../../src/app/components/markdown-view/markdown-view.component";
import { MessageComponent } from "../../src/app/components/message/message.component";
import { MessageAuthorKind } from "../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../src/app/enums/message-layout";
import { LinkReference } from "../../src/app/models/link-reference";
import { LinkReferenceImage } from "../../src/app/models/link-reference-image";
import { MessageAuthor } from "../../src/app/models/message-author";
import { MessageText } from "../../src/app/models/message-text";
import { provideMarkdown } from "../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../fixtures/dom-change.fixture";
import { DomFixture } from "../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../fixtures/forced-colors.fixture";

@Component({
  imports: [LinkReferenceChipComponent, MarkdownViewComponent],
  template: `
    <p>Read <a href="#plain" id="plain">the notes</a> first.</p>
    <p>To Reviewer <button type="button" id="text" class="nol-text-control" style="padding: 0; border: 0; background: none; font: inherit">in Trail notes</button> today.</p>
    <nol-markdown-view [fileLinks]="true" text="See [the guide](https://example.com/guide) and [guide.md](docs/guide.md) next." />
    <p>Fixed in <a nol-link-reference-chip href="#chip" [reference]="reference"></a> today.</p>
    <button type="button" id="padded" style="padding: 4px 8px; border: 0">Save</button>
    <a href="#padded" id="padded-link" class="card" style="display: inline-block; padding: 8px">Card</a>
    <div role="menuitem" id="row" tabindex="0" style="padding: 4px 8px">Row</div>
  `
})
class FocusRingHostComponent {
  public readonly reference: LinkReference = new LinkReference("example/app#12", "Pull request", new LinkReferenceImage("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>"));
}

@Component({
  imports: [MessageComponent],
  template: `
    @for (scope of scopes; track scope) {
      <div [class]="scope" style="--nol-type-scale: 1.5">
        @for (layout of layouts; track layout) {
          <nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="blocks" [labelId]="'ring-' + scope + $index" />
          <nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="folded" [collapsedHeight]="5" [labelId]="'folded-' + scope + $index" />
        }
      </div>
    }
  `
})
class MessageRingHostComponent {
  // Inside nol-type-scope the sizes are calc() values.
  public readonly scopes: readonly string[] = ["plain", "nol-type-scope"];
  public readonly layouts: readonly MessageLayout[] = [MessageLayout.Row, MessageLayout.Bubble];
  public readonly author: MessageAuthor = new MessageAuthor("builder", "Builder", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(2026, 9, 13, 14, 5);
  public readonly blocks: readonly MessageText[] = [new MessageText("[The guide](https://example.com/guide) lists every stop.")];
  public readonly folded: readonly MessageText[] = [new MessageText("[The guide](https://example.com/guide) lists every stop.\n\nBring water.\n\nBring a map.\n\nBring a coat.\n\nBring food.")];
}

describe("The focus ring", () => {
  let fixture: ComponentFixture<FocusRingHostComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(FocusRingHostComponent);
    await fixture.whenStable();
    await DomChangeFixture.untilAsync(() => expect(DomFixture.host(fixture).querySelectorAll(".nol-markdown-link")).toHaveLength(2));
  });

  afterEach(async () => {
    fixture.destroy();
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  function boxes(): string {
    return JSON.stringify([...DomFixture.host(fixture).querySelectorAll("*")].map(t => t.getBoundingClientRect()));
  }

  // Each control's ring as Tab shows it, with the room from its box to the ring's inner edge.
  async function ringsAsync(): Promise<readonly string[]> {
    const controls = [...DomFixture.host(fixture).querySelectorAll<HTMLElement>("a, button, [role=menuitem]")];
    const before = boxes();
    const rings: string[] = [];
    controls[0]?.focus();
    for (const control of controls) {
      if (control !== controls[0])
        await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(control);
      const style = getComputedStyle(control);
      rings.push(`${(control.querySelector(".nol-markdown-file-text, .nol-link-reference-chip-text") ?? control).textContent.trim()}: ${style.outlineStyle} ${style.outlineWidth}, room ${style.outlineOffset}`);
      expect(boxes()).toBe(before);
    }
    return rings;
  }

  it("stands clear of the letters of a link and a button without padding, and inside every other control, and moves nothing", async () => {
    await userEvent.keyboard("{Shift}");

    expect(await ringsAsync()).toEqual(["the notes: solid 1px, room 1px", "in Trail notes: solid 1px, room 1px", "the guide: solid 1px, room 1px", "guide.md: solid 1px, room 1px", "example/app#12: solid 1px, room 1px",
      "Save: solid 1px, room -1px", "Card: solid 1px, room -1px", "Row: solid 1px, room -1px"]);
  });

  it("stands clear of the same letters in forced colors, at twice the width", async () => {
    await ForcedColorsFixture.activateAsync();
    await userEvent.keyboard("{Shift}");

    expect(await ringsAsync()).toEqual(["the notes: solid 2px, room 1px", "in Trail notes: solid 2px, room 1px", "the guide: solid 2px, room 1px", "guide.md: solid 2px, room 1px", "example/app#12: solid 2px, room 1px",
      "Save: solid 2px, room -1px", "Card: solid 2px, room -1px", "Row: solid 2px, room -1px"]);
  });
});

describe("The focus ring of a link that starts a message's line", () => {
  let fixture: ComponentFixture<MessageRingHostComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(MessageRingHostComponent);
    await fixture.whenStable();
    await DomChangeFixture.untilAsync(() => expect(DomFixture.host(fixture).querySelectorAll(".nol-markdown-link, .nol-message-clipped")).toHaveLength(12));
  });

  afterEach(async () => {
    fixture.destroy();
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  // How far the ring reaches past the boxes that cut it, and how far the text stands from the start of its message. A mask cuts at the box itself.
  async function overrunsAsync(): Promise<readonly string[]> {
    const found: string[] = [];
    await userEvent.keyboard("{Shift}");
    for (const link of DomFixture.host(fixture).querySelectorAll<HTMLElement>(".nol-markdown-link")) {
      link.focus();
      const style = getComputedStyle(link);
      const reach = Number.parseFloat(style.outlineOffset) + Number.parseFloat(style.outlineWidth);
      const { left, top, bottom } = link.getBoundingClientRect();
      let cut = 0;
      for (let around = link.parentElement; around !== null; around = around.parentElement)
        if (getComputedStyle(around).overflow !== "visible") {
          const box = around.getBoundingClientRect();
          const { maskImage, overflowClipMargin } = getComputedStyle(around);
          const room = reach - (maskImage === "none" ? Number.parseFloat(overflowClipMargin.replace("padding-box ", "")) : 0);
          cut = Math.max(cut, box.left - (left - room), box.top - (top - room), bottom + room - box.bottom);
        }
      const message = DomFixture.closest(link, "nol-message");
      const run = DomFixture.one(message, ".nol-message-run").getBoundingClientRect();
      const text = DomFixture.one(message, ".nol-message-run-content").getBoundingClientRect();
      found.push(`ring ${style.outlineWidth}, cut ${cut}, text moved ${text.left - run.left} ${text.top - run.top} ${text.right - run.right}`);
    }
    return found;
  }

  it("is whole in a short and a folded message, also inside a type scope, and the text stays in its place", async () => {
    expect(DomFixture.host(fixture).querySelectorAll(".nol-message-collapsed")).toHaveLength(8);
    expect(await overrunsAsync()).toEqual(Array.from({ length: 8 }, () => "ring 1px, cut 0, text moved 0 0 0"));
  });

  it("is whole in forced colors, at twice the width", async () => {
    await ForcedColorsFixture.activateAsync();

    expect(await overrunsAsync()).toEqual(Array.from({ length: 8 }, () => "ring 2px, cut 0, text moved 0 0 0"));
  });
});
