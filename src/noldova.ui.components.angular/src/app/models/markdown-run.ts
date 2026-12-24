/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownNodeKind } from "../enums/markdown-node-kind.js";
import type { MarkdownNode } from "./markdown.node.js";

export class MarkdownRun {
  private static readonly textKinds: ReadonlySet<MarkdownNodeKind> = new Set([MarkdownNodeKind.Paragraph, MarkdownNodeKind.BulletList, MarkdownNodeKind.OrderedList, MarkdownNodeKind.Quote]);
  public readonly place: number;
  public readonly nodes: readonly MarkdownNode[];

  public constructor(place: number, nodes: readonly MarkdownNode[]) {
    this.place = place;
    this.nodes = nodes;
  }

  public get endsInText(): boolean {
    return this.nodes.slice(-1).some(t => MarkdownRun.textKinds.has(t.kind));
  }
}
