/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownPlainText } from "../../../src/app/models/markdown-plain-text";

// A Markdown text and what a reader sees of it without its marks.
class PlainTextCase {
  public readonly name: string;
  public readonly text: string;
  public readonly plain: string;

  public constructor(name: string, text: string, plain: string) {
    this.name = name;
    this.text = text;
    this.plain = plain;
  }
}

describe("MarkdownPlainText", () => {
  const cases: readonly PlainTextCase[] = [
    new PlainTextCase("bold, italic and struck text", "**All** of *it* is _done_, __really__ ~~not~~.", "All of it is done, really not."),
    new PlainTextCase("marks within marks", "**a *b* c** and *a `b` c* and _*a*_", "a b c and a b c and a"),
    new PlainTextCase("code, with the marks inside it kept", "Run `git add **` or ``ls``.", "Run git add ** or ls."),
    new PlainTextCase("links and images, as their labels", "See [the **docs**](https://example.com/a \"Docs\") and ![a chart](c.png).", "See the docs and a chart."),
    new PlainTextCase("escaped signs", "\\*not italic\\* and \\_this\\_", "*not italic* and _this_"),
    new PlainTextCase("headings, quotes and lists", "## Title\n> quoted\n> > twice\n- one\n  * two\n+ three\n1. first", "Title\nquoted\ntwice\n• one\n  • two\n• three\n1. first"),
    new PlainTextCase("rules and a table's rule line", "a\n---\n* * *\n| a | b |\n|---|:-:|\n| 1 | 2 |", "a\n| a | b |\n| 1 | 2 |"),
    new PlainTextCase("fences, with their code kept as written", "```ts\nlet a = **b;\n~~~\n```\n**c**\n~~~\n# d\n~~~~\n*e*", "let a = **b;\n~~~\nc\n# d\ne"),
    new PlainTextCase("a fence that hasn't ended", "```\n**a**", "**a**"),
    new PlainTextCase("three ticks around code within one line", "```a``` **b**", "a b"),
    new PlainTextCase("signs that are no marks", "2 * 3 * 4, snake_case_name, *.ts, a | b, [x], #tag and a ` tick", "2 * 3 * 4, snake_case_name, *.ts, a | b, [x], #tag and a ` tick"),
    new PlainTextCase("an empty text", "", "")
  ];

  for (const { name, text, plain } of cases)
    it(`shows ${name}`, () => {
      expect(MarkdownPlainText.of(text)).toBe(plain);
    });

  it("reads a long line of marks that never end, leaving out those that make a rule, a quote or a fence", () => {
    const opened = ["*a", "_a ", "`", "[", "[a](", "[a](b \"", "- ", "|-", "> ", "~~~ ", "**"].map(t => t.repeat(100_000));

    expect(opened.map(t => MarkdownPlainText.of(t).length > 0)).toEqual([true, true, false, true, true, true, false, false, false, false, false]);
  });
});
