/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MarkdownIt } from "markdown-it";

import { SiteDocsFragments } from "../../../src/app/models/site-docs-fragments";
import { SiteDocsGroup } from "../../../src/app/models/site-docs-group";
import { SiteDocsPage } from "../../../src/app/models/site-docs-page";
import { SiteDocsSearchIndex } from "../../../src/app/models/site-docs-search-index";
import { LoadedMarkdownParser } from "../../fixtures/loaded-markdown-parser.fixture";
import { SiteDocsSampleFixture } from "../../fixtures/site-docs-sample.fixture";

describe("SiteDocsSearchIndex", () => {
  let parser: MarkdownIt;
  let site: SiteDocsSearchIndex;

  beforeAll(async () => {
    parser = await LoadedMarkdownParser.ofAsync();
    site = new SiteDocsSearchIndex(SiteDocsSampleFixture.GROUPS, "docs-main", parser);
  });

  const of = (text: string, title: string = "Notes"): SiteDocsSearchIndex => new SiteDocsSearchIndex([new SiteDocsGroup("Reference", [new SiteDocsPage(title, "notes", text)])], "docs-main", parser);

  const titles = (query: string): readonly string[] => site.search(query).map(t => t.page.title);

  it.each(["", "   ", "zzzz-no-such-term"])("finds nothing for %j", query => {
    expect(site.search(query)).toEqual([]);
  });

  it.each(["Install", "  install ", "INST", "Checking a download"])("finds the Install page by %s", query => {
    expect(titles(query)).toContain("Install");
  });

  it("finds a word only the text holds, at its section, with the section's heading, a link to it and the hit marked", () => {
    const [result, ...others] = site.search("SHA256");

    expect(others).toEqual([]);
    expect([result?.page.title, result?.heading, result?.fragment, result?.link]).toEqual(["Install", "Checking a download", "checking-a-download", "/install#checking-a-download"]);
    expect(result?.snippet.filter(t => t.isMatch).map(t => t.text)).toEqual(["sha256"]);
  });

  it("matches every word, in any order, within one section", () => {
    const index = of("## Send\n\nWrite a message.\n\n## Read\n\nOpen a chat.");

    expect(["send message", "message send"].map(t => index.search(t).map(u => u.heading))).toEqual([["Send"], ["Send"]]);
    expect(index.search("message chat")).toEqual([]);
  });

  it("puts the pages whose title or group holds every word first, in the menu's order and linked to their top, then those with a heading that does, then those by how often their text does", () => {
    const index = new SiteDocsSearchIndex([new SiteDocsGroup("Start", [
      new SiteDocsPage("Once", "once", "A key."), new SiteDocsPage("Twice", "twice", "A key and a key."), new SiteDocsPage("Heading", "heading", "Opening.\n\n## The key\n\nText."),
      new SiteDocsPage("Key ring", "ring", "Rings.")
    ]), new SiteDocsGroup("Keys", [new SiteDocsPage("Grouped", "grouped", "Other.")])], "docs-main", parser);

    expect(index.search("key").map(t => t.link)).toEqual(["/ring", "/grouped", "/heading#the-key", "/twice", "/once"]);
    expect(index.search("key").slice(0, 2).map(t => t.heading)).toEqual([null, null]);
  });

  it("keeps the section of a page that says a word most, and lists each page once", () => {
    const index = of("## One\n\nA key.\n\n## Two\n\nA key, a key.\n\n## Three\n\nA key.");

    expect(index.search("key").map(t => t.link)).toEqual(["/notes#two"]);
  });

  it("takes no line of a code block for a heading", () => {
    expect(of("Opening.\n\n```\n## Inside\n```\n\nEnd.").sections.map(t => t.heading)).toEqual([null]);
  });

  it("splits every page into its opening and its second- and third-level sections, each linked by the id its outline gives the heading", () => {
    const sample = site.sections.filter(t => t.page.title === SiteDocsSampleFixture.TITLE);

    expect(new Set(site.sections.map(t => t.page))).toEqual(new Set(SiteDocsSampleFixture.PAGES));
    expect(sample.map(t => t.heading)).toEqual([null, ...SiteDocsSampleFixture.titles()]);
    expect(sample.map(t => t.fragment)).toEqual([null, ...SiteDocsSampleFixture.titles().map(t => SiteDocsFragments.of(t))]);
  });

  it("finds a page by its title and its group before the parser of its text is there", () => {
    const index = new SiteDocsSearchIndex(SiteDocsSampleFixture.GROUPS, "docs-main", null);

    expect(index.search("install").map(t => t.link)).toEqual(["/install"]);
    expect(index.search("reference").length).toBeGreaterThan(1);
    expect(index.search("sha256")).toEqual([]);
  });

  it("reads a heading as the page draws it: its code as written, its links and emphasis as words, no picture, and a line break without a space", () => {
    const index = of("## `__init__` and [the **page**](https://example.com)![A shot](/a.png)\n\nOne.\n\nSet\nting\n---\n\nTwo\\\nlines");

    expect(index.sections.map(t => [t.heading, t.fragment, t.text])).toEqual([[null, null, ""], ["__init__ and the page", "__init__-and-the-page", "One."], ["Setting", "setting", "Two lines"]]);
  });

  it("starts a section at a heading in a quote or a list too, and names each in the page's order", () => {
    const index = of("Opening.\n\n> Before.\n>\n> ## Usage\n>\n> Quoted.\n\nAfter.\n\n- One\n- ## Usage\n\n  Listed.\n\n1. > ### Tools\n   >\n   > Deep.\n\n## Usage\n\nLast.");

    expect(index.sections.map(t => [t.fragment, t.text])).toEqual([[null, "Opening. Before."], ["usage", "Quoted. After. One"], ["usage-1", "Listed."], ["tools", "Deep."], ["usage-2", "Last."]]);
  });

  it("names no section as the page's own anchor", () => {
    expect(of("## Docs main\n\nOne.").sections.map(t => t.fragment)).toEqual([null, "docs-main-1"]);
  });

  it("keeps the Markdown out of the text it searches: no links, images, emphasis, code marks or table rules", () => {
    const index = of("See [the **page**](https://example.com) and `code`.\n\n![A shot](/a.png)\n\n> Quoted\n\n- _One_\n\n| A | B |\n|---|---|\n| snake_case | 2 |\n\n#### Deeper");

    expect(index.sections.map(t => t.text)).toEqual(["See the page and code. Quoted One A B snake_case 2 Deeper"]);
  });

  it("cuts the snippet at spaces a little before the first hit, with an ellipsis where the text goes on", () => {
    const text = `${"before ".repeat(20)}needle ${"after ".repeat(60)}`;
    const snippet = of(text).search("needle").flatMap(t => t.snippet.map(u => u.text)).join("");

    expect(snippet).toMatch(/^…(before )+needle (after )+after…$/u);
    expect(snippet.length).toBeLessThanOrEqual(175);
  });

  it("marks each word of the query wherever it stands in the snippet, the longest first, and takes its signs as they are", () => {
    const [result] = of("Run c++ or c again.").search("c c++");

    expect(result?.snippet.map(t => [t.text, t.isMatch])).toEqual([["Run ", false], ["c++", true], [" or ", false], ["c", true], [" again.", false]]);
  });

  it("links a heading the page repeats by the id its outline gives the repeat: its words, then -1, -2", () => {
    const index = of("# Notes\n\n## Notes\n\nOne.\n\n## Notes\n\nTwo.\n\n## Notes\n\nThree.\n");

    expect(index.sections.map(t => t.fragment)).toEqual([null, "notes", "notes-1", "notes-2"]);
    expect(index.search("three").map(t => t.link)).toEqual(["/notes#notes-2"]);
  });

  it("keeps a line starting # inside a code block as the section's text, and gives a page with no text an empty snippet", () => {
    expect(of("# Code\n\n## Shell\n\n```sh\n# a comment\n```\n").sections.map(t => t.text)).toEqual(["", "# a comment"]);
    expect(of("", "Blank").search("blank").map(t => t.snippet)).toEqual([[]]);
  });
});
