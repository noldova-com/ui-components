/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MarkdownNode } from "./markdown.node.js";

export class MarkdownRun {
  public readonly place: number;
  public readonly nodes: readonly MarkdownNode[];

  public constructor(place: number, nodes: readonly MarkdownNode[]) {
    this.place = place;
    this.nodes = nodes;
  }
}
