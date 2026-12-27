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

import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MessageActionDirective } from "../../../../src/app/components/message/message-action.directive";
import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { MessageFooterEndDirective } from "../../../../src/app/components/message/message-footer-end.directive";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageFooterPlacement } from "../../../../src/app/enums/message-footer-placement";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [IconButtonComponent, MessageActionDirective, MessageComponent, MessageFooterEndDirective],
  template: `
    <div style="width: 24rem; margin: 2rem" [attr.dir]="direction()">
      <p class="before" style="margin: 0; height: 3rem">The message before it</p>
      <nol-message [author]="author" [time]="time" [blocks]="blocks" [continuation]="true" [padded]="padded()" [copyable]="copyable()" [actionsTop]="actionsTop()" [actionsShown]="actionsShown()">
        @if (hasAction()) {
          <button type="button" nol-icon-button nolMessageAction icon="history" label="Rewind to here" [attr.aria-expanded]="expanded()"></button>
        }
        @if (hasEnd()) {
          <button type="button" nol-icon-button nolMessageFooterEnd [nolMessageFooterEndPlacement]="placement()" icon="query_stats" label="Show stats"></button>
        }
      </nol-message>
    </div>
  `
})
class ContinuationHostComponent {
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly blocks: readonly MessageBlock[] = [new MessageText(`[${"link".repeat(60)}](https://example.com)`)];
  public readonly padded: WritableSignal<boolean> = signal(true);
  public readonly copyable: WritableSignal<boolean> = signal(true);
  public readonly hasAction: WritableSignal<boolean> = signal(true);
  public readonly hasEnd: WritableSignal<boolean> = signal(false);
  public readonly actionsShown: WritableSignal<boolean> = signal(false);
  public readonly actionsTop: WritableSignal<string | null> = signal(null);
  public readonly expanded: WritableSignal<boolean> = signal(false);
  public readonly placement: WritableSignal<MessageFooterPlacement> = signal(MessageFooterPlacement.AfterTime);
  public readonly direction: WritableSignal<string> = signal("ltr");
}

describe("MessageComponent as a row's continuation with actions", () => {
  let fixture: ComponentFixture<ContinuationHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
  });

  afterEach(() => AppearanceFixture.reset());

  async function renderAsync(change: (host: ContinuationHostComponent) => void): Promise<void> {
    fixture = TestBed.createComponent(ContinuationHostComponent);
    change(fixture.componentInstance);
    await fixture.whenStable();
  }

  function find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), selector);
  }

  function firstLine(): DOMRect {
    return DomFixture.at([...find("a.nol-markdown-link").getClientRects()], 0);
  }

  function hitAt(place: DOMRect): Element | null {
    return document.elementFromPoint(place.left + place.width / 2, place.top + place.height / 2);
  }

  function listRules(condition: string): readonly CSSStyleRule[] {
    return [...document.styleSheets].flatMap(t => [...t.cssRules])
      .filter((t): t is CSSMediaRule => t instanceof CSSMediaRule && t.conditionText === condition)
      .flatMap(t => [...t.cssRules])
      .filter((t): t is CSSStyleRule => t instanceof CSSStyleRule && t.selectorText.startsWith(".nol-message-continuation"));
  }

  function hover(): void {
    find("nol-message").setAttribute("data-nol-state", "Hover");
  }

  for (const padded of [true, false])
    for (const direction of ["ltr", "rtl"])
      for (const hasEnd of [false, true]) {
        const place = hasEnd ? "tools" : "actions";
        const look = `${padded ? "with" : "without"} padding in ${direction}`;

        async function renderPlaceAsync(actionsShown: boolean): Promise<HTMLElement> {
          await renderAsync(t => {
            t.padded.set(padded);
            t.direction.set(direction);
            t.hasEnd.set(hasEnd);
            t.actionsShown.set(actionsShown);
          });
          await DomChangeFixture.untilAsync(() => expect(find("nol-message").style.getPropertyValue("--nol-message-tools-width") !== "").toBe(hasEnd));
          return find(`.nol-message-${place}`);
        }

        it(`shows its ${place} above its first line on hover, on a surface of their own, ${look}`, async () => {
          const shown = await renderPlaceAsync(false);
          const message = find("nol-message").getBoundingClientRect();
          const button = find("[aria-label='Rewind to here']").getBoundingClientRect();
          const area = shown.getBoundingClientRect();
          const inset = direction === "ltr" ? message.right - area.right : area.left - message.left;
          const resting = [getComputedStyle(shown).opacity, hitAt(button)?.className];
          hover();

          expect(resting).toEqual(["0", "before"]);
          expect(getComputedStyle(shown).opacity).toBe("1");
          expect(find("[aria-label='Rewind to here']").contains(hitAt(button))).toBe(true);
          expect(area.bottom).toBeCloseTo(message.top, 1);
          expect(inset).toBeCloseTo(padded ? 8 : 0, 1);
          expect(getComputedStyle(shown).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
          expect(getComputedStyle(shown).borderTopWidth).toBe("1px");
          expect(getComputedStyle(find(".nol-message-content")).paddingInlineEnd).toBe("0px");
        });

        it(`ends its text before its ${place} where they always show, ${look}`, async () => {
          const actions = (await renderPlaceAsync(true)).getBoundingClientRect();
          const line = firstLine();
          const [gap, end] = direction === "ltr" ? [actions.left - line.right, line.right - 1] : [line.left - actions.right, line.left + 1];

          expect(line.width).toBeGreaterThan(find("nol-message").clientWidth / 2);
          expect(gap).toBeGreaterThan(0);
          expect(actions.top).toBeGreaterThanOrEqual(find("nol-message").getBoundingClientRect().top);
          expect(document.elementFromPoint(end, line.top + line.height / 2)).toBe(find("a.nol-markdown-link"));
        });
      }

  it("ends its text before its actions where the pointer can't hover, and moves them only where it can, by rules of its own stylesheet", async () => {
    await renderAsync(() => undefined);
    expect(listRules("(hover: none)").map(t => t.style.paddingInlineEnd)).toEqual([
      "calc(var(--nol-message-action-count, 1) * (var(--nol-icon-button-target) + var(--nol-space-1)))",
      "calc(var(--nol-message-tools-width, 0px) + var(--nol-space-1))"
    ]);
    expect(listRules("(hover: hover)")).not.toHaveLength(0);
  });

  it("keeps its actions shown while the pointer goes from its text up to them", async () => {
    await renderAsync(() => undefined);
    await userEvent.hover(find("a.nol-markdown-link"));
    const overText = getComputedStyle(find(".nol-message-actions")).opacity;
    await userEvent.hover(find("[aria-label='Rewind to here']"));

    expect([overText, getComputedStyle(find(".nol-message-actions")).opacity]).toEqual(["1", "1"]);
  });

  it("hides its actions at once in a list that scrolls", async () => {
    await renderAsync(() => undefined);
    hover();
    const shown = getComputedStyle(find(".nol-message-actions")).opacity;
    DomFixture.host(fixture).classList.add("nol-virtual-list-scrolling");
    const scrolling = getComputedStyle(find(".nol-message-actions")).opacity;
    DomFixture.host(fixture).classList.remove("nol-virtual-list-scrolling");

    expect([shown, scrolling]).toEqual(["1", "0"]);
  });

  it("keeps an action pressable without hover while it is expanded", async () => {
    await renderAsync(t => t.expanded.set(true));
    const button = find("[aria-label='Rewind to here']");

    expect(button.contains(hitAt(button.getBoundingClientRect()))).toBe(true);
  });

  it("stands its actions where actionsTop says", async () => {
    await renderAsync(t => t.actionsTop.set("6px"));

    expect(find(".nol-message-actions").getBoundingClientRect().top - find("nol-message").getBoundingClientRect().top).toBeCloseTo(6, 1);
  });

  it("keeps its tools in the corner while an item placed at the footer's end always shows, and ends its text before them", async () => {
    await renderAsync(t => {
      t.hasEnd.set(true);
      t.placement.set(MessageFooterPlacement.End);
    });
    await DomChangeFixture.untilAsync(() => expect(find("nol-message").style.getPropertyValue("--nol-message-tools-width")).not.toBe(""));
    const tools = find(".nol-message-tools");

    expect(getComputedStyle(tools).opacity).toBe("1");
    expect(tools.getBoundingClientRect().top).toBeGreaterThanOrEqual(find("nol-message").getBoundingClientRect().top);
    expect(firstLine().right).toBeLessThan(tools.getBoundingClientRect().left);
    expect(getComputedStyle(tools).borderTopWidth).toBe("0px");
  });

  it("keeps its text as wide as the message allows when it has no actions", async () => {
    await renderAsync(t => {
      t.copyable.set(false);
      t.hasAction.set(false);
      t.actionsShown.set(true);
    });

    expect(getComputedStyle(find(".nol-message-content")).paddingInlineEnd).toBe("0px");
  });
});
