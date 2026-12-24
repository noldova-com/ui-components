/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownNodeKind } from "../enums/markdown-node-kind.js";

export class MarkdownNodeResources {
  public static readonly markdownRunKinds: ReadonlySet<MarkdownNodeKind> = new Set([MarkdownNodeKind.Text, MarkdownNodeKind.Image, MarkdownNodeKind.Plain]);
  // How many characters without a space make a run that is drawn without kerning: longer than a word or a usual address, and still cheap to lay out with it.
  public static readonly markdownUnbrokenLength: number = 500;
  // Spaces, tabs and line breaks end a run, and so does everything from U+2000 on, such as Chinese or Japanese, which is written without spaces.
  public static readonly markdownSpaceCode: number = 0x20;
  public static readonly markdownWideCode: number = 0x2000;
}
