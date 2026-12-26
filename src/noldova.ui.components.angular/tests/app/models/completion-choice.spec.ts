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

  it("has no icon, group, Remove button, matches, description or image unless given, and keeps those it is given", () => {
    const match = new CompletionMatch(3, 4);
    const given = new CompletionChoice("recent notes", null, "history", "Recent", true, match, "The notes opened last", null, "data:image/png;base64,AA==");
    const plain = new CompletionChoice("/clear");

    expect([[plain.icon, plain.group, plain.isRemovable, plain.matches, plain.description, plain.image], [given.icon, given.group, given.isRemovable, given.matches, given.description, given.image]])
      .toEqual([[null, null, false, [], null, null], ["history", "Recent", true, [match], "The notes opened last", "data:image/png;base64,AA=="]]);
  });

  it("takes a label and a given note, group, description, spoken note or image only when they are not blank, naming the one that is", () => {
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
    expect(["", " ", "\t\n"].map(t => named(() => new CompletionChoice("/plan", null, null, null, false, null, null, null, t)))).toEqual(["image", "image", "image"]);
  });

  it("keeps the note a screen reader says in place of its own, or none", () => {
    const given = new CompletionChoice("rust book", null, null, null, false, null, null, "Search");

    expect([given.spokenNote, new CompletionChoice("rust book").spokenNote]).toEqual(["Search", null]);
  });

  it("takes a match that ends inside its label, and names the matches when it ends past it", () => {
    expect(new CompletionChoice("notes", null, null, null, false, new CompletionMatch(3, 2)).matches.map(t => t.end)).toEqual([5]);
    expect(() => new CompletionChoice("notes", null, null, null, false, new CompletionMatch(4, 2)))
      .toThrow(new ArgumentOutOfRangeException("matches", 6, "A completion match ends inside its label, and 6 is past the end of \"notes\"."));
  });

  it("takes several matches in the label's order, next to each other or apart, and names the matches when one starts before the previous one ends", () => {
    const matches = [new CompletionMatch(0, 2), new CompletionMatch(2, 1), new CompletionMatch(4, 1)];

    expect(new CompletionChoice("notes", null, null, null, false, matches).matches).toEqual(matches);
    expect(() => new CompletionChoice("notes", null, null, null, false, [new CompletionMatch(1, 2), new CompletionMatch(2, 1)]))
      .toThrow(new ArgumentOutOfRangeException("matches", 2, "Completion matches stand in the label's order without overlapping, and one starts at 2, before the end of the previous one at 3."));
  });
});
