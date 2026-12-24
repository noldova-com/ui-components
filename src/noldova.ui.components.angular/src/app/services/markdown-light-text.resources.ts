/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownNodeKind } from "../enums/markdown-node-kind.js";
import { MarkdownLightElement } from "../models/markdown-light-element.js";

export class MarkdownLightTextResources {
  // Holds each part the light text copies: both task marks, inline code and a code block.
  public static readonly markdownLightSample: string = "- [ ] a\n- [x] b\n\n`c`\n\n```c\nc\n```";
  public static readonly markdownLightCheckIdPrefix: string = "nol-markdown-light-check-";
  public static readonly markdownLightTextInput: string = "text";
  public static readonly markdownLightBlocks: MarkdownLightElement = new MarkdownLightElement("div", "nol-markdown-blocks");
  public static readonly markdownLightEndsInTextClass: string = "nol-markdown-ends-in-text";
  public static readonly markdownLightBlockRun: MarkdownLightElement = new MarkdownLightElement("div", "nol-markdown-block-run");
  public static readonly markdownLightRun: MarkdownLightElement = new MarkdownLightElement("span", "nol-markdown-run");
  public static readonly markdownLightTable: MarkdownLightElement = new MarkdownLightElement("div", "nol-markdown-table");
  public static readonly markdownLightMention: MarkdownLightElement = new MarkdownLightElement("span", "nol-markdown-mention");
  public static readonly markdownLightUnavailableMention: MarkdownLightElement =
    new MarkdownLightElement("span", "nol-markdown-mention nol-markdown-mention-unavailable");
  public static readonly markdownLightPlainLink: MarkdownLightElement = new MarkdownLightElement("span");
  public static readonly markdownLightLinkTag: "a" = "a";
  public static readonly markdownLightUnbrokenClass: string = "nol-markdown-unbroken";
  public static readonly markdownLightLinkClass: string = "nol-markdown-link";
  public static readonly markdownLightLinkEvents: readonly string[] = ["click", "auxclick"];
  public static readonly markdownLightHeadingRole: string = "heading";
  public static readonly markdownLightHeadingLevel: string = "level";
  public static readonly markdownLightListStart: string = "start";
  public static readonly markdownLightInlineCodeSelector: string = "code[nol-inline-code]";
  public static readonly markdownLightCodeBlockSelector: string = "nol-code-block";
  public static readonly markdownLightCodeLanguageSelector: string = ".nol-code-block-language";
  public static readonly markdownLightCodeBodySelector: string = ".nol-code-block-body";
  public static readonly markdownLightCodeSelector: string = "code";
  public static readonly markdownLightCodeOverflow: string = "hidden";
  public static readonly markdownLightAdvanceProperty: string = "--nol-code-advance-ratio";
  public static readonly markdownLightNoHeight: string = "0px";
  public static readonly markdownLightRunOutputSelector: string = "nol-shell-run-output";
  public static readonly markdownLightDoneSelector: string = ".nol-markdown-task-done";
  public static readonly markdownLightOpenSelector: string = ".nol-markdown-task-mark:not(.nol-markdown-task-done)";
  public static readonly markdownLightMaskSelector: string = "mask";
  public static readonly markdownLightMaskedSelector: string = "[mask]";
  public static readonly markdownLightMaskAttribute: string = "mask";
  // The lowest line a code block can have, in rem, so that the lines a light block keeps always reach its greatest height.
  public static readonly markdownLightLowestCodeLine: number = 0.5;
  public static readonly markdownLightElements: ReadonlyMap<MarkdownNodeKind, MarkdownLightElement> = new Map([
    [MarkdownNodeKind.Paragraph, new MarkdownLightElement("p", "nol-markdown-paragraph")],
    [MarkdownNodeKind.Heading, new MarkdownLightElement("p", "nol-markdown-heading")],
    [MarkdownNodeKind.Quote, new MarkdownLightElement("blockquote", "nol-markdown-quote")],
    [MarkdownNodeKind.BulletList, new MarkdownLightElement("ul", "nol-markdown-list")],
    [MarkdownNodeKind.OrderedList, new MarkdownLightElement("ol", "nol-markdown-list")],
    [MarkdownNodeKind.ListItem, new MarkdownLightElement("li", "nol-markdown-item")],
    [MarkdownNodeKind.TaskItem, new MarkdownLightElement("li", "nol-markdown-item nol-markdown-task")],
    [MarkdownNodeKind.Rule, new MarkdownLightElement("hr", "nol-markdown-rule")],
    [MarkdownNodeKind.Plain, new MarkdownLightElement("p", "nol-markdown-plain")],
    [MarkdownNodeKind.Table, new MarkdownLightElement("table")],
    [MarkdownNodeKind.TableHead, new MarkdownLightElement("thead")],
    [MarkdownNodeKind.TableBody, new MarkdownLightElement("tbody")],
    [MarkdownNodeKind.TableRow, new MarkdownLightElement("tr")],
    [MarkdownNodeKind.TableHeaderCell, new MarkdownLightElement("th")],
    [MarkdownNodeKind.TableCell, new MarkdownLightElement("td")],
    [MarkdownNodeKind.SoftBreak, new MarkdownLightElement("br")],
    [MarkdownNodeKind.HardBreak, new MarkdownLightElement("br")],
    [MarkdownNodeKind.Emphasis, new MarkdownLightElement("em")],
    [MarkdownNodeKind.Strong, new MarkdownLightElement("strong")],
    [MarkdownNodeKind.Strikethrough, new MarkdownLightElement("s")]
  ]);

  public static formatMarkdownLightCheckId(index: number): string {
    return `${MarkdownLightTextResources.markdownLightCheckIdPrefix}${String(index)}`;
  }

  public static formatMarkdownLightMask(id: string): string {
    return `url(#${id})`;
  }

  public static formatMarkdownLightHeight(rem: number): string {
    return `${String(rem)}rem`;
  }
}
