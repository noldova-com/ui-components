/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ArgumentException, ArgumentOutOfRangeException } from "@noldova/context.exceptions";

import { CompletionChoice } from "../../../src/app/models/completion-choice";
import { CompletionMatch } from "../../../src/app/models/completion-match";

describe("CompletionChoice", () => {
  it("keeps its label, and its note or none", () => {
    expect([new CompletionChoice("/review", "Review the changes"), new CompletionChoice("/clear")].map(t => [t.label, t.note]))
      .toEqual([["/review", "Review the changes"], ["/clear", null]]);
  });

  it("has no icon, group, Remove button, match or description unless given, and keeps those it is given", () => {
    const match = new CompletionMatch(3, 4);
    const given = new CompletionChoice("recent notes", null, "history", "Recent", true, match, "The notes opened last");
    const plain = new CompletionChoice("/clear");

    expect([[plain.icon, plain.group, plain.isRemovable, plain.match, plain.description], [given.icon, given.group, given.isRemovable, given.match, given.description]])
      .toEqual([[null, null, false, null, null], ["history", "Recent", true, match, "The notes opened last"]]);
  });

  it("takes a label and a given note, group, description or spoken note only when they are not blank, naming the one that is", () => {
    const named = (create: () => CompletionChoice): string | null | undefined => {
      try {
        create();
        return null;
      } catch (error) {
        return error instanceof ArgumentException ? error.parameterName : "other";
      }
    };

    expect(["", " ", "\t\n"].flatMap(t => [named(() => new CompletionChoice(t)), named(() => new CompletionChoice("/plan", t))]))
      .toEqual(["label", "note", "label", "note", "label", "note"]);
    expect(["", " "].map(t => named(() => new CompletionChoice("/plan", null, null, t)))).toEqual(["group", "group"]);
    expect(["", " ", "\t\n"].map(t => named(() => new CompletionChoice("/plan", null, null, null, false, null, t)))).toEqual(["description", "description", "description"]);
    expect(["", " ", "\t\n"].map(t => named(() => new CompletionChoice("/plan", null, null, null, false, null, null, t)))).toEqual(["spokenNote", "spokenNote", "spokenNote"]);
  });

  it("keeps the note a screen reader says in place of its own, or none", () => {
    const given = new CompletionChoice("rust book", null, null, null, false, null, null, "Search");

    expect([given.spokenNote, new CompletionChoice("rust book").spokenNote]).toEqual(["Search", null]);
  });

  it("takes a match that ends inside its label, and names the match when it ends past it", () => {
    expect(new CompletionChoice("notes", null, null, null, false, new CompletionMatch(3, 2)).match?.end).toBe(5);
    expect(() => new CompletionChoice("notes", null, null, null, false, new CompletionMatch(4, 2)))
      .toThrow(new ArgumentOutOfRangeException("match", 6, "A completion match ends inside its label, and 6 is past the end of \"notes\"."));
  });
});
