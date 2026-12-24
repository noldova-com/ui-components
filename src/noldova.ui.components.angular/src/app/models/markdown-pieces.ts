/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownNodeKind } from "../enums/markdown-node-kind.js";
import { Resources } from "../../resources.js";
import type { MarkdownNode } from "./markdown.node.js";
import { MarkdownPiecesResources } from "./markdown-pieces.resources.js";

export class MarkdownPieces {
  private readonly nodes: readonly MarkdownNode[];
  private readonly text: string;
  private readonly end: number;
  private readonly weight: number;
  public readonly shown: readonly MarkdownNode[];

  private constructor(nodes: readonly MarkdownNode[], text: string, end: number, weight: number = MarkdownPiecesResources.markdownPieceWeight) {
    this.nodes = nodes;
    this.text = text;
    this.end = end;
    this.weight = weight;
    this.shown = this.isWhole ? nodes : nodes.slice(0, end);
  }

  public get isWhole(): boolean {
    return this.end >= this.nodes.length;
  }

  public static whole(nodes: readonly MarkdownNode[], text: string): MarkdownPieces {
    return new MarkdownPieces(nodes, text, nodes.length);
  }

  public static first(nodes: readonly MarkdownNode[], text: string, previous: MarkdownPieces | null): MarkdownPieces {
    const drawn = !Object.isNull(previous) && text.startsWith(previous.text) ? previous.end : 0;
    return new MarkdownPieces(nodes, text, Math.max(drawn, MarkdownPieces.endOf(nodes, 0, MarkdownPiecesResources.markdownPieceWeight)));
  }

  // The next piece is larger while the last one, given in milliseconds, left time over, and never smaller: a frame also costs time that grows with
  // what is already drawn, so smaller pieces would only pay it more often.
  public next(took: number): MarkdownPieces {
    const growth = Math.min(Math.max(MarkdownPiecesResources.markdownPieceTime / took, 1), MarkdownPiecesResources.markdownPieceGrowth);
    const weight = this.weight * growth;
    return new MarkdownPieces(this.nodes, this.text, MarkdownPieces.endOf(this.nodes, this.end, weight), weight);
  }

  private static endOf(nodes: readonly MarkdownNode[], start: number, room: number): number {
    let end = start;
    let weight = 0;
    for (const node of nodes.slice(start)) {
      weight += MarkdownPieces.weightOf(node);
      if (end > start && weight > room)
        break;
      end++;
    }
    return end;
  }

  private static weightOf(node: MarkdownNode): number {
    const own = node.kind === MarkdownNodeKind.Code ? MarkdownPiecesResources.markdownCodeWeight + node.text.split(Resources.markdownLineBreak).length : 1;
    return node.children.reduce((sum, t) => sum + MarkdownPieces.weightOf(t), own + Math.floor(node.text.length / MarkdownPiecesResources.markdownTextPerWeight));
  }
}
