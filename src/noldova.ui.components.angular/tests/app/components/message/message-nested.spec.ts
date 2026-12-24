/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, computed, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MessageActionDirective } from "../../../../src/app/components/message/message-action.directive";
import { MessageFooterEndDirective } from "../../../../src/app/components/message/message-footer-end.directive";
import { MessageSlotDirective } from "../../../../src/app/components/message/message-slot.directive";
import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageSlot } from "../../../../src/app/models/message-slot";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { RestingOpacityFixture } from "../../../fixtures/resting-opacity.fixture";

// Where a layout keeps a message's actions, which show and hide as one.
class PartsCase {
  public readonly name: string;
  public readonly layout: MessageLayout;
  public readonly insideLayout: MessageLayout;
  public readonly inside: MessageAuthorKind;
  public readonly hasFooter: boolean;
  public readonly hasEnd: boolean;
  public readonly holder: string;

  public constructor(name: string, layout: MessageLayout, insideLayout: MessageLayout, inside: MessageAuthorKind, hasFooter: boolean, hasEnd: boolean, holder: string) {
    this.name = name;
    this.layout = layout;
    this.insideLayout = insideLayout;
    this.inside = inside;
    this.hasFooter = hasFooter;
    this.hasEnd = hasEnd;
    this.holder = holder;
  }
}

@Component({
  imports: [IconButtonComponent, MessageActionDirective, MessageComponent, MessageFooterEndDirective, MessageSlotDirective],
  template: `
    <div class="article" role="article" tabindex="-1" style="width: 40rem; margin: 4rem 6rem" [class.nol-virtual-list-scrolling]="isScrolling()">
      <nol-message class="outer" [author]="agent" [time]="time" [blocks]="blocks" [layout]="parts().layout" [footer]="parts().hasFooter" [actionsShown]="shown() === 'outer'">
        <button type="button" nol-icon-button nolMessageAction class="outer-menu" icon="more_horiz" label="More" [attr.aria-expanded]="open() === 'outer'"></button>
        @if (parts().hasEnd) {
          <button type="button" nol-icon-button nolMessageFooterEnd icon="query_stats" label="Show stats"></button>
        }
        <ng-template nolMessageSlot="said">
          <div class="line">
            <button type="button" class="beside" [attr.aria-expanded]="open() === 'step'">Show more</button>
            <nol-message class="inner" [author]="said()" [time]="time" [blocks]="words" [layout]="parts().insideLayout" [footer]="parts().hasFooter" [actionsShown]="shown() === 'inner'">
              <button type="button" nol-icon-button nolMessageAction class="inner-menu" icon="more_horiz" label="More" [attr.aria-expanded]="open() === 'inner'"></button>
              @if (parts().hasEnd) {
                <button type="button" nol-icon-button nolMessageFooterEnd icon="query_stats" label="Show stats"></button>
              }
            </nol-message>
          </div>
        </ng-template>
      </nol-message>
    </div>
    <button type="button" class="elsewhere">Elsewhere</button>
  `
})
class NestedMessagesHostComponent {
  public readonly agent: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly blocks: readonly MessageBlock[] = [new MessageText("Working on it."), new MessageSlot("said"), new MessageText("Done.")];
  public readonly words: readonly MessageBlock[] = [new MessageText("Also check the tests.")];
  public readonly parts = signal(new PartsCase("", MessageLayout.Gutter, MessageLayout.Column, MessageAuthorKind.Person, true, false, ""));
  public readonly said = computed(() => new MessageAuthor("sam", "Sam", this.parts().inside));
  public readonly open = signal("");
  public readonly shown = signal("");
  public readonly isScrolling = signal(false);
}

describe("MessageComponent inside another message's slot", () => {
  let created: ComponentFixture<NestedMessagesHostComponent>;
  let holder: string;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
  });

  afterEach(() => AppearanceFixture.reset());

  function find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(created), selector);
  }

  async function renderAsync(parts: PartsCase): Promise<void> {
    holder = parts.holder;
    created = TestBed.createComponent(NestedMessagesHostComponent);
    created.componentInstance.parts.set(parts);
    created.autoDetectChanges();
    await created.whenStable();
    await leaveAsync();
  }

  function partsOf(name: string): HTMLElement {
    return find(`.${name} > .nol-message-main > ${holder}`);
  }

  // The opacity each message's parts come to rest at, the outer one's and then the inner one's.
  async function restingAsync(outer: string, inner: string): Promise<readonly string[]> {
    return [await RestingOpacityFixture.atAsync(() => partsOf("outer"), outer), await RestingOpacityFixture.atAsync(() => partsOf("inner"), inner)];
  }

  function places(): readonly number[] {
    return [...DomFixture.host(created).querySelectorAll(".nol-message, .nol-message-part, .nol-message-actions")].flatMap(t => {
      const box = t.getBoundingClientRect();
      return [box.top, box.left, box.width, box.height];
    });
  }

  async function leaveAsync(): Promise<void> {
    (await AppearanceFixture.parkPointerAsync()).remove();
  }

  async function setAsync(change: (host: NestedMessagesHostComponent) => void): Promise<void> {
    change(created.componentInstance);
    await created.whenStable();
  }

  function nest(element: HTMLElement, place: HTMLElement, depth: number): void {
    let around = place;
    for (let index = 0; index < depth; index++)
      around = around.appendChild(document.createElement("div"));
    around.append(element);
  }

  const outerText = ".outer > .nol-message-main > .nol-message-content > .nol-message-part:last-child";
  const innerText = ".inner .nol-message-content";
  const cases = [
    new PartsCase("a footer", MessageLayout.Gutter, MessageLayout.Column, MessageAuthorKind.Person, true, false, ".nol-message-footer"),
    new PartsCase("actions in the header", MessageLayout.Column, MessageLayout.Column, MessageAuthorKind.Agent, false, false, ".nol-message-header > .nol-message-actions"),
    new PartsCase("actions at the top end", MessageLayout.Row, MessageLayout.Row, MessageAuthorKind.Agent, true, false, ".nol-message-actions"),
    new PartsCase("tools with a footer end", MessageLayout.Row, MessageLayout.Row, MessageAuthorKind.Agent, true, true, ".nol-message-tools")
  ];

  for (const parts of cases) {
    it(`shows ${parts.name} of the message the pointer is on alone, moving nothing`, async () => {
      await renderAsync(parts);
      const away = await restingAsync("0", "0");
      const resting = places();
      await userEvent.hover(find(outerText));
      const outer = await restingAsync("1", "0");
      const outerPlaces = places();
      await userEvent.hover(find(innerText));
      const inner = await restingAsync("0", "1");
      const innerPlaces = places();
      await leaveAsync();

      expect([away, outer, inner]).toEqual([["0", "0"], ["1", "0"], ["0", "1"]]);
      expect([outerPlaces, innerPlaces]).toEqual([resting, resting]);
    });

    it(`shows ${parts.name} of the message with the focus alone`, async () => {
      await renderAsync(parts);
      find(".article").focus();
      const article = await restingAsync("1", "0");
      find(".outer-menu").focus();
      const outer = await restingAsync("1", "0");
      find(".beside").focus();
      const beside = await restingAsync("1", "0");
      find(".inner-menu").focus();
      const inner = await restingAsync("0", "1");
      find(".elsewhere").focus();
      const elsewhere = await restingAsync("0", "0");

      expect([article, outer, beside, inner, elsewhere]).toEqual([["1", "0"], ["1", "0"], ["1", "0"], ["0", "1"], ["0", "0"]]);
    });

    it(`keeps ${parts.name} of the message with an open menu in sight alone`, async () => {
      await renderAsync(parts);
      await setAsync(t => t.open.set("outer"));
      const outer = await restingAsync("1", "0");
      await setAsync(t => t.open.set("inner"));
      const inner = await restingAsync("0", "1");

      expect([outer, inner]).toEqual([["1", "0"], ["0", "1"]]);
    });

    it(`keeps ${parts.name} in sight with actionsShown for the message that sets it alone`, async () => {
      await renderAsync(parts);
      await setAsync(t => t.shown.set("outer"));
      const outer = await restingAsync("1", "0");
      await setAsync(t => t.shown.set("inner"));
      const inner = await restingAsync("0", "1");

      expect([outer, inner]).toEqual([["1", "0"], ["0", "1"]]);
    });

    it(`hides ${parts.name} under the pointer while a virtual list scrolls, also with a step opened in its message, unless that has the focus, an open menu or actionsShown`, async () => {
      await renderAsync(parts);
      await setAsync(t => t.isScrolling.set(true));
      const seen: (readonly string[])[] = [];
      await userEvent.hover(find(outerText));
      seen.push(await restingAsync("0", "0"));
      await setAsync(t => t.open.set("step"));
      seen.push(await restingAsync("0", "0"));
      await setAsync(t => t.open.set(""));
      find(".outer-menu").focus();
      seen.push(await restingAsync("1", "0"));
      find(".inner-menu").focus();
      seen.push(await restingAsync("0", "1"));
      find(".elsewhere").focus();
      await userEvent.hover(find(innerText));
      seen.push(await restingAsync("0", "0"));
      await setAsync(t => t.open.set("inner"));
      seen.push(await restingAsync("0", "1"));
      await setAsync(t => t.open.set("outer"));
      seen.push(await restingAsync("1", "0"));
      await setAsync(t => {
        t.open.set("");
        t.shown.set("inner");
      });
      seen.push(await restingAsync("0", "1"));
      await leaveAsync();

      expect(seen).toEqual([["0", "0"], ["0", "0"], ["1", "0"], ["0", "1"], ["0", "0"], ["0", "1"], ["1", "0"], ["0", "1"]]);
    });
  }

  for (const parts of cases)
    for (const depth of [0, 1, 2])
      it(`tells a message ${depth} elements deep in its slot from the one around it, and finds an open menu ${Math.min(depth, 1)} deep in its place, with ${parts.name}, also while a virtual list scrolls`, async () => {
        await renderAsync(parts);
        nest(find(".inner"), DomFixture.present(find(".line").closest<HTMLElement>(".nol-message-part")), depth);
        nest(find(".outer-menu"), DomFixture.present(find(".outer-menu").parentElement), Math.min(depth, 1));
        await userEvent.hover(find(innerText));
        const hovered = await restingAsync("0", "1");
        await leaveAsync();
        const kept: (readonly string[])[] = [];
        for (const isScrolling of [false, true]) {
          await setAsync(t => t.isScrolling.set(isScrolling));
          find(".inner-menu").focus();
          kept.push(await restingAsync("0", "1"));
          find(".elsewhere").focus();
          await setAsync(t => t.open.set("outer"));
          kept.push(await restingAsync("1", "0"));
          await setAsync(t => t.open.set(""));
        }

        expect([hovered, kept]).toEqual([["0", "1"], [["0", "1"], ["1", "0"], ["0", "1"], ["1", "0"]]]);
      });

  for (const name of ["outer", "inner"])
    it(`gives a hovered icon its own color in the footer that actionsShown keeps in sight, for the ${name === "outer" ? "message in the gutter" : "person's bubble"}`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Dark);
      await renderAsync(new PartsCase("a footer", MessageLayout.Gutter, MessageLayout.Column, MessageAuthorKind.Person, true, false, ".nol-message-footer"));
      await setAsync(t => t.shown.set(name));
      await userEvent.hover(find(`.${name}-menu`));
      const icon = getComputedStyle(find(`.${name}-menu`));
      const message = getComputedStyle(find(`.${name}`));
      const color = icon.getPropertyValue("--nol-icon-color");
      const [own, text] = [message.getPropertyValue("--nol-message-icon-color"), message.getPropertyValue("--nol-text")];
      await leaveAsync();

      expect([color, color === text]).toEqual([own, false]);
    });
});
