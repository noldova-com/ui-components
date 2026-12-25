/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MessageBlockKind } from "../../../src/app/enums/message-block-kind";
import { MessageAttachment } from "../../../src/app/models/message-attachment";
import { MessageBlock } from "../../../src/app/models/message-block";
import { MessageCode } from "../../../src/app/models/message-code";
import { MessagePart } from "../../../src/app/models/message-part";
import { MessageSlot } from "../../../src/app/models/message-slot";
import { MessageText } from "../../../src/app/models/message-text";

class OwnBlockFixture extends MessageBlock {
  public readonly kind: MessageBlockKind = MessageBlockKind.Slot;
  public readonly text: string = "own";
}

describe("MessagePart", () => {
  it("groups each run of text and code into one part, and gives every other block a part of its own, in order", () => {
    const text = new MessageText("a");
    const code = new MessageCode("b");
    const slot = new MessageSlot("card");
    const file = new MessageAttachment("f", "a.txt", 1, "Text");
    const last = new MessageText("c");

    const parts = MessagePart.partsOf([text, code, slot, file, last]).map(t => [t.isRun, t.blocks]);

    expect(parts).toEqual([[true, [text, code]], [false, [slot]], [false, [file]], [true, [last]]]);
  });

  it("keys each part by its kind, or its slot's id, and how many parts of that key come before it, so a part added before another of its own kind leaves that one's key", () => {
    const text = new MessageText("a");
    const keys = (blocks: readonly MessageBlock[]): readonly string[] => MessagePart.partsOf(blocks).map(t => t.key);

    expect([keys([text, new MessageSlot("working")]), keys([new MessageSlot("activity"), text]),
      keys([text, new MessageSlot("card"), new MessageAttachment("f", "a.txt", 1, "Text"), new MessageCode("b"), new MessageSlot("card"), new MessageAttachment("g", "b.txt", 1, "Text")])])
      .toEqual([["run-0", "slot:working-0"], ["slot:activity-0", "run-0"], ["run-0", "slot:card-0", "Attachment-0", "run-1", "slot:card-1", "Attachment-1"]]);
  });

  it("keeps a run's key from the run that held one of its keyed texts before, when a run before it goes", () => {
    const slot = new MessageSlot("plan");
    const last = new MessageText("c", false, "c");
    const before = MessagePart.partsOf([new MessageText("a", false, "a"), slot, new MessageText("b", false, "b"), last]);

    expect([before.map(t => t.key), MessagePart.partsOf([slot, last], before).map(t => t.key)]).toEqual([["run-0", "slot:plan-0", "run-1"], ["slot:plan-0", "run-1"]]);
  });

  it("gives a run with no kept key the first run key no kept run holds, and a run whose earlier run's key went to a run before it a new one", () => {
    const first = new MessageText("a", false, "a");
    const second = new MessageText("b", false, "b");
    const before = MessagePart.partsOf([first, new MessageCode("x"), second]);

    const added = MessagePart.partsOf([new MessageText("new"), new MessageSlot("card"), first], before).map(t => t.key);
    const split = MessagePart.partsOf([first, new MessageSlot("card"), second], before).map(t => t.key);

    expect([before.map(t => t.key), added, split]).toEqual([["run-0"], ["run-1", "slot:card-0", "run-0"], ["run-0", "slot:card-0", "run-1"]]);
  });

  it("gives two runs joined by the going of the slot between them the earlier run's key", () => {
    const first = new MessageText("a", false, "a");
    const last = new MessageText("c", false, "c");
    const before = MessagePart.partsOf([first, new MessageSlot("card"), last]);

    const joined = MessagePart.partsOf([first, last], before).map(t => [t.key, t.blocks]);

    expect([before.map(t => t.key), joined]).toEqual([["run-0", "slot:card-0", "run-1"], [["run-0", [first, last]]]]);
  });

  it("stays the same object while its blocks say the same, whatever comes after it", () => {
    const blocks = (): readonly MessageBlock[] => [new MessageText("a", false, "a"), new MessageCode("b", "ts"), new MessageSlot("card"), new MessageAttachment("f", "a.txt", 1, "Text"),
      new MessageText("c", true, "c", true)];
    const before = MessagePart.partsOf(blocks());

    const after = MessagePart.partsOf([...blocks(), new MessageSlot("next")], before);

    expect(after.slice(0, before.length).map((t, index) => t === before[index])).toEqual([true, true, true, true]);
    expect(after).toHaveLength(5);
  });

  it.each([
    ["text", new MessageText("a grows", false, "a")], ["interim mark", new MessageText("a", true, "a")], ["key", new MessageText("a", false, "b")],
    ["shown mark", new MessageText("a", false, "a", true)], ["kind", new MessageCode("a")]
  ])("is another object once its block has another %s", (_, block) => {
    const before = MessagePart.partsOf([new MessageText("a", false, "a")]);

    const after = MessagePart.partsOf([block], before);

    expect(after.map(t => t === before[0])).toEqual([false]);
    expect(after.flatMap(t => t.blocks)).toEqual([block]);
  });

  it.each([
    ["code", new MessageCode("b", "ts"), new MessageCode("b grows", "ts")], ["language", new MessageCode("b", "ts"), new MessageCode("b", "js")],
    ["file name", new MessageAttachment("f", "a.txt", 1, "Text"), new MessageAttachment("f", "b.txt", 1, "Text")],
    ["preview", new MessageAttachment("f", "a.png", 1, "Image"), new MessageAttachment("f", "a.png", 1, "Image", "data:,")]
  ])("is another object once its code or file has another %s", (_, block, changed) => {
    const before = MessagePart.partsOf([block]);

    expect(MessagePart.partsOf([changed], before)[0]?.blocks).toEqual([changed]);
  });

  it("is another object once it holds another block of a kind of the app's own, which the kit can't compare", () => {
    const block = new OwnBlockFixture();
    const before = MessagePart.partsOf([block]);

    expect([MessagePart.partsOf([block], before)[0] === before[0], MessagePart.partsOf([new OwnBlockFixture()], before)[0] === before[0]]).toEqual([true, false]);
  });

  it("is another object once it has more blocks, or fewer", () => {
    const text = new MessageText("a", false, "a");
    const one = MessagePart.partsOf([text]);
    const two = MessagePart.partsOf([text, new MessageCode("b")], one);

    expect([two[0] === one[0], MessagePart.partsOf([text], two)[0] === two[0]]).toEqual([false, false]);
  });

  it("makes no part of no blocks, and one part of blocks without text", () => {
    const slot = new MessageSlot("card");

    expect([MessagePart.partsOf([]), MessagePart.partsOf([slot]).map(t => [t.isRun, t.blocks])]).toEqual([[], [[false, [slot]]]]);
  });
});
