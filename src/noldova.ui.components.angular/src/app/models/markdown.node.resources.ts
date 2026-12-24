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
}
