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
    new PlainTextCase("bold text without its marks", "**All** of it (**is**), **\"done\"**: **2 of 3**.", "All of it (is), \"done\": 2 of 3."),
    new PlainTextCase("code in a line without its ticks, with its own signs kept", "Run `a ** b` or `**c**`, **then `d.ts`:** `# e`", "Run a ** b or **c**, then d.ts: # e"),
    new PlainTextCase("headings without their marks", "# One\n## **Two**\ntext\n\n###### Six", "One\nTwo\ntext\n\nSix"),
    new PlainTextCase("everything from the first fence on as written", "**a**\n```py\n__init__(\"**b**\")\n```\n**c**", "a\n```py\n__init__(\"**b**\")\n```\n**c**"),
    new PlainTextCase("a fence in a list or a quote as written", "- **a**\n  > ~~~\n  > **b**", "- a\n  > ~~~\n  > **b**"),
    ...[
      "src/**/*.ts, **/*.js, a/** and b/**, **.md, 2 ** 3 ** 4, 2**3**4, f(**a, **b)",
      "*a* _b_ __c__ ~~d~~ ***e*** snake_case_name #tag",
      "| a | b |\n| - | - |\n| - | - |",
      "- one\n1. two\n> three\n---\n[a](b) ![c](d)",
      "a ` tick and **bold**",
      "``a ` b`` and **bold**",
      "C:\\** and **bold**",
      "text\n    a = \"**b**\"",
      ""
    ].map(t => new PlainTextCase(`as written: ${JSON.stringify(t)}`, t, t))
  ];

  for (const { name, text, plain } of cases)
    it(`shows ${name}`, () => {
      expect(MarkdownPlainText.of(text)).toBe(plain);
    });

  it("reads a long line of marks that never end, and leaves its text", () => {
    const opened = ["**a", "**a ", "**a`", "**`a` ", "`a", "*", "# ", "#", "a ** "].map(t => t.repeat(100_001));

    expect(opened.map(t => MarkdownPlainText.of(t).length > 100_000)).toEqual(Array(opened.length).fill(true));
  });
});
