/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { MessageFooterEndDirective } from "../../../../src/app/components/message/message-footer-end.directive";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { MessageSelectionLook } from "../../../../src/app/enums/message-selection-look";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [IconButtonComponent, MessageComponent, MessageFooterEndDirective],
  template: `
    <div style="display: grid; gap: var(--nol-space-2); width: 24rem; margin: 2rem" [attr.dir]="direction()">
      <nol-message [layout]="layout()" [padded]="padded()" [author]="author" [time]="time" [blocks]="blocks" [continuation]="continuation()" [selected]="selected()"
        [selectionLook]="selectionLook()" [flashStart]="flashStart()">
        @if (hasEnd()) {
          <button type="button" nol-icon-button nolMessageFooterEnd icon="query_stats" label="Show stats"></button>
        }
      </nol-message>
      @if (hasNext()) {
        <nol-message [padded]="padded()" [author]="author" [time]="time" [blocks]="blocks" [selected]="selected()" />
      }
    </div>
  `
})
class UnpaddedHostComponent {
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada, who has a name as long as the whole line of a narrow panel", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly blocks: readonly MessageBlock[] = [new MessageText("Hello **there**\n\nAnd one more paragraph, so the text is taller than the avatar")];
  public readonly layout: WritableSignal<MessageLayout> = signal(MessageLayout.Row);
  public readonly padded: WritableSignal<boolean> = signal(false);
  public readonly continuation: WritableSignal<boolean> = signal(false);
  public readonly selected: WritableSignal<boolean> = signal(false);
  public readonly selectionLook: WritableSignal<MessageSelectionLook> = signal(MessageSelectionLook.Bar);
  public readonly flashStart: WritableSignal<Date | null> = signal(null);
  public readonly hasEnd: WritableSignal<boolean> = signal(false);
  public readonly hasNext: WritableSignal<boolean> = signal(false);
  public readonly direction: WritableSignal<string | null> = signal(null);
}

describe("MessageComponent as a row with no padding of its own", () => {
  let fixture: ComponentFixture<UnpaddedHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
  });

  afterEach(async () => {
    await ForcedColorsFixture.resetAsync();
    AppearanceFixture.reset();
  });

  async function renderAsync(change: (host: UnpaddedHostComponent) => void = () => undefined): Promise<void> {
    fixture = TestBed.createComponent(UnpaddedHostComponent);
    await changeAsync(change);
  }

  async function changeAsync(change: (host: UnpaddedHostComponent) => void): Promise<void> {
    change(fixture.componentInstance);
    await fixture.whenStable();
  }

  function find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), selector);
  }

  function box(selector: string): DOMRect {
    return find(selector).getBoundingClientRect();
  }

  function message(): CSSStyleDeclaration {
    return getComputedStyle(find("nol-message"));
  }

  function around(part: string): CSSStyleDeclaration {
    return getComputedStyle(find("nol-message"), part);
  }

  function expectAround(part: string): void {
    const style = around(part);
    const [above, beside] = [AppearanceFixture.toPixels(0.25), AppearanceFixture.toPixels(0.5)];
    for (const [side, reach] of [[style.top, above], [style.bottom, above], [style.left, beside], [style.right, beside]] as const)
      AppearanceFixture.expectPixels(Number.parseFloat(side), -reach);
  }

  function color(token: string): string {
    return AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, token);
  }

  for (const mode of AppearanceFixture.modes)
    for (const panelSize of [13, 18])
      it(`starts the avatar at the message's own corner and the text 0.5rem after it, in ${mode} mode at the panel size ${panelSize}`, async () => {
        AppearanceFixture.apply(DefaultTheme.theme, mode, panelSize);
        await renderAsync();
        const own = box("nol-message");
        const avatar = box(".nol-message-avatar");
        const text = own.left + AppearanceFixture.measureLook("avatar") + AppearanceFixture.toPixels(0.5, panelSize);

        AppearanceFixture.expectPixels(avatar.left, own.left);
        AppearanceFixture.expectPixels(avatar.top, own.top);
        AppearanceFixture.expectPixels(avatar.width, AppearanceFixture.measureLook("avatar"));
        AppearanceFixture.expectPixels(box(".nol-message-header").left, text);
        AppearanceFixture.expectPixels(box(".nol-message-header").top, own.top);
        AppearanceFixture.expectPixels(box(".nol-message-content").left, text);
        AppearanceFixture.expectPixels(box(".nol-message-content").right, own.right);
        AppearanceFixture.expectPixels(box(".nol-message-content").bottom, own.bottom);
      });

  it("starts a continuation's text at its top, in line with the text above it", async () => {
    await renderAsync();
    const left = box(".nol-message-content").left;
    await changeAsync(t => t.continuation.set(true));

    AppearanceFixture.expectPixels(box(".nol-message-content").left, left);
    AppearanceFixture.expectPixels(box(".nol-message-content").top, box("nol-message").top);
  });

  for (const [hasEnd, holder] of [[false, ".nol-message-actions"], [true, ".nol-message-tools"]] as const)
    it(`keeps its ${hasEnd ? "tools" : "actions"} at its top end corner, clear of a long header`, async () => {
      await renderAsync(t => t.hasEnd.set(hasEnd));
      await DomChangeFixture.untilAsync(() => expect(find("nol-message").style.getPropertyValue("--nol-message-tools-width") !== "").toBe(hasEnd));
      const actions = box(holder);

      AppearanceFixture.expectPixels(actions.right, box("nol-message").right);
      AppearanceFixture.expectPixels(actions.top, box("nol-message").top);
      expect(box(".nol-message-header > .nol-message-time").right).toBeLessThan(actions.left);
    });

  for (const isForced of [false, true])
    it(`draws the fill and the flash behind the text and over the panel, and lets the pointer through${isForced ? ", also under forced colors" : ""}`, async () => {
      if (isForced)
        await ForcedColorsFixture.activateAsync();
      await renderAsync();
      const read = (): string[] => [message().isolation, around("::before").content, around("::before").position, around("::before").zIndex, around("::before").pointerEvents];
      const behind = ["isolate", "\"\"", "absolute", "-1", "none"];
      const seen: string[][] = [];
      await changeAsync(t => t.flashStart.set(new Date()));
      seen.push(read());
      await changeAsync(t => t.flashStart.set(null));
      for (const look of [MessageSelectionLook.Bar, MessageSelectionLook.Raised]) {
        await changeAsync(t => {
          t.selected.set(true);
          t.selectionLook.set(look);
        });
        seen.push(read());
      }

      expect(seen).toEqual([behind, behind, behind]);
    });

  for (const direction of ["ltr", "rtl"])
    it(`fills a selected message 0.25rem beyond it above and below and 0.5rem at its sides, its accent bar at the start, and moves nothing, in ${direction}`, async () => {
      await renderAsync(t => t.direction.set(direction));
      const read = (): readonly unknown[] => ["div", "nol-message", ".nol-message-avatar", ".nol-message-header", ".nol-message-content"].map(t => box(t).toJSON());
      const places = read();
      await changeAsync(t => t.selected.set(true));
      const bar = `${AppearanceFixture.measureLook("border-width") * 3}px`;

      expect(read()).toEqual(places);
      expectAround("::before");
      expect([around("::before").backgroundColor, around("::before").borderInlineStartColor, around("::before").borderInlineStartWidth, message().backgroundColor])
        .toEqual([color("selected"), color("accent"), bar, "rgba(0, 0, 0, 0)"]);
      expect([around("::before").borderLeftWidth, around("::before").borderRightWidth]).toEqual(direction === "ltr" ? [bar, "0px"] : ["0px", bar]);
    });

  it("fills a selected message in the Raised look with rounded corners and no bar", async () => {
    await renderAsync(t => {
      t.selected.set(true);
      t.selectionLook.set(MessageSelectionLook.Raised);
    });

    expectAround("::before");
    expect([around("::before").backgroundColor, around("::before").borderInlineStartColor, message().backgroundColor]).toEqual([color("raised"), "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"]);
    AppearanceFixture.expectPixels(Number.parseFloat(around("::before").borderTopLeftRadius), AppearanceFixture.measureLook("radius-large"));
  });

  it("leaves two selected messages' fills beside each other, with none over the other, 0.5rem apart", async () => {
    await renderAsync(t => {
      t.selected.set(true);
      t.hasNext.set(true);
    });
    const messages = DomFixture.all(DomFixture.host(fixture), "nol-message");
    const [first, second] = [DomFixture.at(messages, 0), DomFixture.at(messages, 1)];
    const end = first.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(first, "::before").bottom);
    const start = second.getBoundingClientRect().top + Number.parseFloat(getComputedStyle(second, "::before").top);

    AppearanceFixture.expectPixels(end, start);
  });

  it("marks a selected message under forced colors with a Highlight bar, and in the Raised look with a Highlight outline of its fill", async () => {
    await ForcedColorsFixture.activateAsync();
    await renderAsync(t => t.selected.set(true));
    const highlight = ForcedColorsFixture.resolve("Highlight");
    const width = AppearanceFixture.measureLook("border-width") * 2;
    const bar = [around("::before").borderInlineStartColor, around("::before").outlineStyle, message().outlineStyle];
    await changeAsync(t => t.selectionLook.set(MessageSelectionLook.Raised));

    expect(bar).toEqual([highlight, "none", "none"]);
    expect([around("::before").borderInlineStartColor, message().outlineStyle]).toEqual([ForcedColorsFixture.resolve("Canvas"), "none"]);
    expect([around("::before").outlineStyle, around("::before").outlineWidth, around("::before").outlineColor, around("::before").outlineOffset])
      .toEqual(["solid", `${width}px`, highlight, `-${width}px`]);
  });

  it("flashes in the fill's shape, under forced colors as an outline of it", async () => {
    await renderAsync(t => t.flashStart.set(new Date()));
    const animations = [message().animationName, around("::before").animationName];
    expectAround("::before");
    await ForcedColorsFixture.activateAsync();

    expect([animations, message().animationName, around("::before").animationName, around("::after").animationName])
      .toEqual([["none", "nol-message-flash"], "none", "none", "nol-message-flash-outline"]);
    expectAround("::after");
  });

  for (const layout of [MessageLayout.Column, MessageLayout.Bubble, MessageLayout.Gutter])
    it(`changes nothing in the layout ${layout}`, async () => {
      await renderAsync(t => {
        t.layout.set(layout);
        t.selected.set(true);
      });
      const read = (): readonly unknown[] => [message().padding, message().borderInlineStartWidth, message().columnGap, message().boxShadow, box("nol-message").height, box(".nol-message-content").left];
      const unpadded = read();
      await changeAsync(t => t.padded.set(true));

      expect(unpadded).toEqual(read());
    });
});
