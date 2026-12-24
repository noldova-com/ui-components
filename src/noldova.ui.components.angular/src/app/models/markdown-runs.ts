/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { MarkdownNode } from "./markdown.node.js";
import { MarkdownRun } from "./markdown-run.js";
import { Resources } from "../../resources.js";

export class MarkdownRuns {
  // The runs given before are kept where they are still the same. The nodes can start partway through a text, at a run's first block, and each run has the
  // place it has in the whole text, so one that comes in above the others leaves theirs.
  public static of(nodes: readonly MarkdownNode[], previous: readonly MarkdownRun[] | null, isTop: boolean,
    firstBlock: number = 0): readonly MarkdownRun[] | null {
    if (!isTop && (nodes.length <= Resources.markdownRunLength || !nodes.every(t => Resources.markdownInlineKinds.has(t.kind))))
      return null;
    const known = new Map(previous?.map(t => [t.place, t]));
    const runs: MarkdownRun[] = [];
    for (let start = 0; start < nodes.length; start += Resources.markdownRunLength) {
      const end = Math.min(start + Resources.markdownRunLength, nodes.length);
      const place = (firstBlock + start) / Resources.markdownRunLength;
      const run = known.get(place);
      const isKept = !Object.isUndefined(run) && run.nodes.length === end - start && run.nodes.every((t, i) => t === nodes[start + i]);
      runs.push(isKept ? run : new MarkdownRun(place, nodes.slice(start, end)));
    }
    return runs;
  }
}
