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
}
