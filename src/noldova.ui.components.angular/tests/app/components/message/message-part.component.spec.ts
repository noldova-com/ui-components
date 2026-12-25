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
import { MessageResources } from "../../../../src/app/components/message/message.resources";
import { MessageRunResources } from "../../../../src/app/components/message/message-run.resources";
import { MessageSlotDirective } from "../../../../src/app/components/message/message-slot.directive";
import { MessageAuthorKind } from "../../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { MessageStatus } from "../../../../src/app/enums/message-status";
import { ByteSize } from "../../../../src/app/models/byte-size";
import { MarkdownSelection } from "../../../../src/app/models/markdown-selection";
import { MessageAttachment } from "../../../../src/app/models/message-attachment";
import { MessageAuthor } from "../../../../src/app/models/message-author";
import type { MessageBlock } from "../../../../src/app/models/message-block";
import { MessagePart } from "../../../../src/app/models/message-part";
import { MessageSlot } from "../../../../src/app/models/message-slot";
import { MessageText } from "../../../../src/app/models/message-text";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [MessageComponent, MessageSlotDirective],
  template: `
    <nol-message style="width: 40rem" [layout]="layout" [author]="author" [time]="time" [blocks]="blocks()" [status]="status()" [fileLinks]="fileLinks()">
      @for (step of steps(); track step) {
        <ng-template [nolMessageSlot]="step"><details><summary>{{ step }}</summary>{{ words() }}</details></ng-template>
      }
    </nol-message>
  `
})
class GrowingHostComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly steps: WritableSignal<readonly string[]> = signal(["Read a file"]);
  public readonly words: WritableSignal<string> = signal("12 lines");
  public readonly text: WritableSignal<MessageText> = signal(new MessageText("The parser", false, "last"));
  public readonly later: WritableSignal<readonly MessageText[]> = signal([]);
  public readonly status: WritableSignal<MessageStatus> = signal(MessageStatus.Streaming);
  public readonly fileLinks: WritableSignal<boolean> = signal(false);

  public blocks(): readonly MessageBlock[] {
    return [new MessageAttachment("report", "report.txt", 2048, "text/plain"), new MessageText("I look at **the reader** in [src/reader.ts](src/reader.ts) first.", true, "first"),
      ...this.steps().map(t => new MessageSlot(t)), this.text(), ...this.later().flatMap(t => [new MessageSlot("between"), t])];
  }
}

class GrowingFixture {
  public readonly host: GrowingHostComponent;
  private readonly fixture: ComponentFixture<GrowingHostComponent>;

  private constructor(fixture: ComponentFixture<GrowingHostComponent>) {
    this.fixture = fixture;
    this.host = fixture.componentInstance;
  }

  public static async renderAsync(): Promise<GrowingFixture> {
    const shown = new GrowingFixture(TestBed.createComponent(GrowingHostComponent));
    await shown.fixture.whenStable();
    await expect.poll(() => shown.all("strong").length).toBe(1);
    return shown;
  }

  public all(selector: string): readonly HTMLElement[] {
    return [...DomFixture.host(this.fixture).querySelectorAll<HTMLElement>(selector)];
  }

  public one(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), selector);
  }

  public async changeAsync(change: (host: GrowingHostComponent) => void): Promise<void> {
    change(this.host);
    await this.fixture.whenStable();
  }

  public async growAsync(): Promise<void> {
    await this.changeAsync(t => t.text.set(new MessageText("The parser reads each row once.", false, "last")));
    await this.changeAsync(t => t.steps.update(u => [...u, "Run the tests"]));
  }
}

describe("MessagePartComponent", () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(() => {
    vi.restoreAllMocks();
    getSelection()?.removeAllRanges();
  });

  it("isn't checked again when another part of the message changes, or a new one comes", async () => {
    const shown = await GrowingFixture.renderAsync();
    const sizes = vi.spyOn(ByteSize, "textOf");
    const texts = vi.spyOn(MessageRunResources, "formatMessageRunKeyedBlock");

    await shown.growAsync();

    expect(shown.all(".nol-message-part")).toHaveLength(5);
    expect(sizes).not.toHaveBeenCalled();
    expect(texts.mock.calls.map(([key]) => key)).not.toContain("first");
    expect(texts.mock.calls.map(([key]) => key)).toContain("last");
  });

  it("isn't checked again when a text that came after the first draw grows", async () => {
    const shown = await GrowingFixture.renderAsync();
    await shown.changeAsync(t => t.later.set([new MessageText("Now the tests.", false, "second"), new MessageText("They", false, "third")]));
    const texts = vi.spyOn(MessageRunResources, "formatMessageRunKeyedBlock");
    await shown.changeAsync(t => t.later.set([new MessageText("Now the tests.", false, "second"), new MessageText("They pass.", false, "third")]));

    expect(new Set(texts.mock.calls.map(([key]) => key))).toEqual(new Set(["third"]));
  });

  it("isn't drawn again when it holds a slot and another slot comes", async () => {
    const shown = await GrowingFixture.renderAsync();
    const drawn = vi.spyOn(MessagePart.prototype, "attachment", "get");
    await shown.changeAsync(t => t.steps.update(u => [...u, "Run the tests"]));
    const slots = drawn.mock.contexts.map(t => t instanceof MessagePart ? t.slot?.id : null);

    expect(slots).toContain("Run the tests");
    expect(slots).not.toContain("Read a file");
  });

  it("keeps its elements, and what a person opened in it, while other parts change", async () => {
    const shown = await GrowingFixture.renderAsync();
    const step = shown.one("details") as HTMLDetailsElement;
    step.open = true;
    const before = shown.all(".nol-message-part *").filter(t => t.closest(".nol-message-part")?.nextElementSibling !== null);

    await shown.growAsync();

    const after = new Set(shown.all(".nol-message-part *"));
    expect(before.length).toBeGreaterThan(0);
    expect(before.filter(t => !after.has(t))).toEqual([]);
    expect([shown.all("details")[0] === step, step.open]).toEqual([true, true]);
  });

  it("keeps a selection that goes over several parts, and what a copy of it gives, while another part comes", async () => {
    const shown = await GrowingFixture.renderAsync();
    const selection = getSelection();
    selection?.setBaseAndExtent(shown.one("strong"), 0, shown.one("summary"), 1);
    const selected = selection?.toString();
    const copied = MarkdownSelection.textOf(DomFixture.present(selection).getRangeAt(0));

    await shown.growAsync();

    expect(selected).toContain("the reader");
    expect(selected).toContain("Read a file");
    expect(getSelection()?.toString()).toBe(selected);
    expect(copied).toBe("**the reader** in src/reader.ts first.\n\nRead a file");
    expect(MarkdownSelection.textOf(DomFixture.present(getSelection()).getRangeAt(0))).toBe(copied);
  });

  it("shows what changes in a slot, though the message's blocks stay the same", async () => {
    const shown = await GrowingFixture.renderAsync();
    await shown.changeAsync(t => t.words.set("40 lines"));

    expect(shown.one("details").textContent).toBe("Read a file40 lines");
  });

  it("follows the message's own settings, though its blocks stay the same", async () => {
    const shown = await GrowingFixture.renderAsync();
    const links = (): number => shown.all(MessageResources.markdownLinkSelector).length;
    const before = links();
    await shown.changeAsync(t => t.fileLinks.set(true));

    await expect.poll(links).toBeGreaterThan(before);
  });

  it("shows a text as the answer once it is no interim one any more, in the same place", async () => {
    const shown = await GrowingFixture.renderAsync();
    await shown.changeAsync(t => t.text.set(new MessageText("The parser reads each row once.", true, "last")));
    const texts = shown.all(".nol-markdown-view");
    const looks = [texts.map(t => t.classList.contains("nol-message-interim"))];
    await shown.changeAsync(t => t.text.set(new MessageText("The parser reads each row once.", false, "last")));
    looks.push(shown.all(".nol-markdown-view").map(t => t.classList.contains("nol-message-interim")));

    expect(looks).toEqual([[true, true], [true, false]]);
    expect(shown.all(".nol-markdown-view").map((t, index) => t === texts[index])).toEqual([true, true]);
  });

  it("ends with the message: every part is still there, with the same elements and words", async () => {
    const shown = await GrowingFixture.renderAsync();
    await shown.growAsync();
    const parts = shown.all(".nol-message-part");
    await shown.changeAsync(t => t.status.set(MessageStatus.Complete));

    expect(shown.all(".nol-message-part").map((t, index) => t === parts[index])).toEqual(parts.map(() => true));
    await expect.poll(() => shown.all(".nol-markdown-view").map(t => t.textContent.trim())).toEqual(["I look at the reader in src/reader.ts first.", "The parser reads each row once."]);
  });
});
