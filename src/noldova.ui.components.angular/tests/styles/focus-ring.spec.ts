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

import { MarkdownViewComponent } from "../../src/app/components/markdown-view/markdown-view.component";
import { provideMarkdown } from "../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../fixtures/dom-change.fixture";
import { DomFixture } from "../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../fixtures/forced-colors.fixture";

@Component({
  imports: [MarkdownViewComponent],
  template: `
    <p>Read <a href="#plain" id="plain">the notes</a> first.</p>
    <p>To Reviewer <button type="button" id="text" class="nol-text-control" style="padding: 0; border: 0; background: none; font: inherit">in Trail notes</button> today.</p>
    <nol-markdown-view [fileLinks]="true" text="See [the guide](https://example.com/guide) and [guide.md](docs/guide.md) next." />
    <button type="button" id="padded" style="padding: 4px 8px; border: 0">Save</button>
    <a href="#padded" id="padded-link" class="card" style="display: inline-block; padding: 8px">Card</a>
    <div role="menuitem" id="row" tabindex="0" style="padding: 4px 8px">Row</div>
  `
})
class FocusRingHostComponent {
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
      rings.push(`${(control.querySelector(".nol-markdown-file-text") ?? control).textContent.trim()}: ${style.outlineStyle} ${style.outlineWidth}, room ${style.outlineOffset}`);
      expect(boxes()).toBe(before);
    }
    return rings;
  }

  it("stands clear of the letters of a link and a button without padding, and inside every other control, and moves nothing", async () => {
    await userEvent.keyboard("{Shift}");

    expect(await ringsAsync()).toEqual(["the notes: solid 1px, room 1px", "in Trail notes: solid 1px, room 1px", "the guide: solid 1px, room 1px", "guide.md: solid 1px, room 1px",
      "Save: solid 1px, room -1px", "Card: solid 1px, room -1px", "Row: solid 1px, room -1px"]);
  });

  it("stands clear of the same letters in forced colors, at twice the width", async () => {
    await ForcedColorsFixture.activateAsync();
    await userEvent.keyboard("{Shift}");

    expect(await ringsAsync()).toEqual(["the notes: solid 2px, room 1px", "in Trail notes: solid 2px, room 1px", "the guide: solid 2px, room 1px", "guide.md: solid 2px, room 1px",
      "Save: solid 2px, room -1px", "Card: solid 2px, room -1px", "Row: solid 2px, room -1px"]);
  });
});
