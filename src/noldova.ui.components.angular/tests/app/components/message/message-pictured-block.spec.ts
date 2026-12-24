/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MessageImageDirective } from "../../../../src/app/components/message/message-image.directive";
import { MessageSlotDirective } from "../../../../src/app/components/message/message-slot.directive";
import { MessageComponent } from "../../../../src/app/components/message/message.component";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import type { ILinkReferenceSource } from "../../../../src/app/interfaces/i-link-reference-source";
import { LinkReference } from "../../../../src/app/models/link-reference";
import { LinkReferenceImage } from "../../../../src/app/models/link-reference-image";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessageSlot } from "../../../../src/app/models/message-slot";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

class KnownReference implements ILinkReferenceSource {
  private readonly known: Signal<LinkReference | null> = signal(new LinkReference("example/app#42", "Issue", new LinkReferenceImage("")));

  public find(url: string): Signal<LinkReference | null> | null {
    return url.endsWith("/42") ? this.known : null;
  }
}

// A kind of block, with an @ where its picture stands.
class BlockCase {
  public readonly name: string;
  public readonly text: string;

  public constructor(name: string, text: string) {
    this.name = name;
    this.text = text;
  }
}

class ShownCase {
  public readonly text: string;
  public readonly draws: boolean;

  public constructor(text: string, draws: boolean) {
    this.text = text;
    this.draws = draws;
  }
}

@Component({
  imports: [MessageComponent, MessageImageDirective],
  template: `
    <nol-message [author]="author" [time]="time" [blocks]="blocks()" [layout]="layout" [references]="references">
      @if (draws()) {<ng-template nolMessageImage><b class="picture" style="display: inline-block; width: 3rem; height: 3rem"></b></ng-template>}
    </nol-message>
  `
})
class PicturedBlockHostComponent {
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 60_000);
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly references: ILinkReferenceSource = new KnownReference();
  public readonly blocks = signal<readonly MessageBlock[]>([]);
  public readonly draws = signal(true);
}

@Component({
  imports: [MessageComponent, MessageImageDirective, MessageSlotDirective],
  template: `
    <nol-message [author]="author" [time]="time" [blocks]="blocks" [layout]="layout">
      <ng-template nolMessageSlot="said">
        <nol-message class="inner" [author]="author" [time]="time" [blocks]="words" [layout]="layout">
          <ng-template nolMessageImage><b class="picture" style="display: inline-block; width: 3rem; height: 3rem"></b></ng-template>
        </nol-message>
      </ng-template>
    </nol-message>
  `
})
class HeldPictureHostComponent {
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 60_000);
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly blocks: readonly MessageBlock[] = [new MessageText("Look at this."), new MessageSlot("said")];
  public readonly words: readonly MessageBlock[] = [new MessageText("The page: ![p](p.png)")];
}

describe("MessageComponent's trimmed blocks with a picture", () => {
  let fixture: ComponentFixture<PicturedBlockHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
  });

  afterEach(() => AppearanceFixture.reset());

  async function renderAsync(text: string, draws: boolean = true): Promise<void> {
    fixture = TestBed.createComponent(PicturedBlockHostComponent);
    fixture.componentInstance.draws.set(draws);
    await showAsync(text);
  }

  async function showAsync(text: string): Promise<void> {
    fixture.componentInstance.blocks.set([new MessageText(text)]);
    await fixture.whenStable();
  }

  function pictures(): number {
    return DomFixture.all(DomFixture.host(fixture), ".picture").length;
  }

  // How each block of the text is trimmed. A block in another one is never trimmed itself.
  function trims(): readonly string[] {
    return DomFixture.all(DomFixture.host(fixture), ".nol-markdown-blocks > *, .nol-markdown-block-run > *")
      .filter(t => !t.classList.contains("nol-markdown-block-run"))
      .map(t => getComputedStyle(t).getPropertyValue("text-box-trim"));
  }

  const picture = "![p](p.png)";
  const kinds = [
    new BlockCase("a paragraph", "a @ b"),
    new BlockCase("a heading", "## a @ b"),
    new BlockCase("a bullet list", "- a\n- b\n  - c **@**"),
    new BlockCase("a numbered list", "1. a\n2. @"),
    new BlockCase("a quote", "> a\n>\n> > @")
  ];

  for (const kind of kinds)
    it(`trims ${kind.name} as a message's first, last and only block, but never one that shows a picture`, async () => {
      const seen: (readonly string[])[] = [];
      for (const mark of ["x", picture]) {
        const text = kind.text.replace("@", mark);
        await renderAsync(text);
        seen.push(trims());
        await showAsync(`${text}\n\n---\n\n${text}`);
        seen.push(trims());
      }

      expect([seen, pictures()]).toEqual([[["trim-both"], ["trim-start", "none", "trim-end"], ["none"], ["none", "none", "none"]], 2]);
    });

  it("marks a text's part while its last block shows a picture, in each kind of block", async () => {
    const isMarked = (): boolean => DomFixture.one(DomFixture.host(fixture), ".nol-message-part").classList.contains("nol-message-part-pictured-end");
    const seen: (readonly boolean[])[] = [];
    for (const kind of kinds) {
      const [plain, pictured] = [kind.text.replace("@", "x"), kind.text.replace("@", picture)];
      const marks: boolean[] = [];
      await renderAsync(plain);
      marks.push(isMarked());
      for (const text of [pictured, `${pictured}\n\n---\n\n${plain}`, `${plain}\n\n---\n\n${pictured}`, plain]) {
        await showAsync(text);
        marks.push(isMarked());
      }
      seen.push(marks);
    }

    expect(seen).toEqual(kinds.map(() => [false, true, false, true, false]));
  });

  it("doesn't mark the part of a slot that holds a message whose text ends in a picture", async () => {
    const held = TestBed.createComponent(HeldPictureHostComponent);
    await held.whenStable();
    const marked = DomFixture.all(DomFixture.host(held), ".nol-message-part-pictured-end");

    expect(DomFixture.all(DomFixture.host(held), ".picture").length).toBe(1);
    expect(marked.map(t => DomFixture.present(t.closest(".nol-message")).classList.contains("inner"))).toEqual([true]);
  });

  it("stops trimming a block once a picture streams into it, and trims it again without one", async () => {
    await renderAsync("- a\n- b");
    const before = trims();
    await showAsync(`- a\n- b\n- ${picture}`);
    const pictured = trims();
    await showAsync("- a\n- b\n- c");

    expect([before, pictured, trims()]).toEqual([["trim-both"], ["none"], ["trim-both"]]);
  });

  it("trims a block whose picture shows as text alone: in a link shown as a reference, in a mention, or with no template of the app's", async () => {
    const shown = [
      new ShownCase(`[${picture}](https://example.com/41)`, true),
      new ShownCase(`[${picture}](https://example.com/42)`, true),
      new ShownCase(`[${picture}](mention:ada)`, true),
      new ShownCase(picture, false)
    ];
    const seen: unknown[] = [];
    for (const { text, draws } of shown) {
      await renderAsync(`a ${text}`, draws);
      seen.push([trims(), pictures()]);
    }

    expect(seen).toEqual([[["none"], 1], [["trim-both"], 0], [["trim-both"], 0], [["trim-both"], 0]]);
  });
});
