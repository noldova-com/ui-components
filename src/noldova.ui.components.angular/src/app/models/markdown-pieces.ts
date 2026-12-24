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
  public readonly start: number;
  private readonly weight: number;
  private readonly drawn: number;
  public readonly shown: readonly MarkdownNode[];

  private constructor(nodes: readonly MarkdownNode[], text: string, start: number, end: number,
    weight: number = MarkdownPiecesResources.markdownPieceWeight, drawn: number = weight) {
    this.nodes = nodes;
    this.text = text;
    this.start = start;
    this.end = end;
    this.weight = weight;
    this.drawn = drawn;
    this.shown = this.isWhole ? nodes : nodes.slice(start, end);
  }

  public get isWhole(): boolean {
    return this.start === 0 && this.end >= this.nodes.length;
  }

  // The code blocks above the part that shows, which count in the places of those that do.
  public get codeBlocksAbove(): number {
    return MarkdownPieces.codeBlocksIn(this.nodes.slice(0, this.start));
  }

  private get isParsed(): boolean {
    return this.nodes.length > 0 && this.nodes[0]?.kind !== MarkdownNodeKind.Plain;
  }

  // Whether the text goes on from this one, or is the same.
  public isStartOf(text: string): boolean {
    return text.startsWith(this.text);
  }

  public static whole(nodes: readonly MarkdownNode[], text: string): MarkdownPieces {
    return new MarkdownPieces(nodes, text, 0, nodes.length);
  }

  public static first(nodes: readonly MarkdownNode[], text: string, previous: MarkdownPieces | null): MarkdownPieces {
    const end = MarkdownPieces.endOf(nodes, 0, MarkdownPiecesResources.markdownPieceWeight);
    return !Object.isNull(previous) && previous.isStartOf(text)
      ? new MarkdownPieces(nodes, text, 0, Math.max(previous.end, end), previous.weight, previous.drawn)
      : new MarkdownPieces(nodes, text, 0, end, MarkdownPiecesResources.markdownPieceWeight, MarkdownPieces.weightIn(nodes, 0, end));
  }

  // The end of the text first, whose later pieces come above what shows. A text that grew keeps what shows of it, with the new words below; an empty
  // one, and one shown plain until the parser has loaded, showed no block that could stay.
  public static last(nodes: readonly MarkdownNode[], text: string, previous: MarkdownPieces | null): MarkdownPieces {
    const start = MarkdownPieces.startOf(nodes, nodes.length, MarkdownPiecesResources.markdownPieceWeight);
    return !Object.isNull(previous) && previous.isParsed && previous.isStartOf(text)
      ? new MarkdownPieces(nodes, text, Math.min(previous.start, start), nodes.length, previous.weight, previous.drawn)
      : new MarkdownPieces(nodes, text, start, nodes.length, MarkdownPiecesResources.markdownPieceWeight, MarkdownPieces.weightIn(nodes, start, nodes.length));
  }

  // The next piece is larger while the last one, given in milliseconds, left time over, and never smaller: a frame also costs time that grows with
  // what is already drawn, so smaller pieces would only pay it more often. It grows from what the last one really drew: a piece that ended early,
  // before a large block, says nothing about the time a full one takes.
  public next(took: number): MarkdownPieces {
    const growth = Math.min(Math.max(MarkdownPiecesResources.markdownPieceTime / took, 1), MarkdownPiecesResources.markdownPieceGrowth);
    const weight = Math.max(this.weight, Math.min(this.weight, this.drawn) * growth);
    if (this.start > 0) {
      const start = MarkdownPieces.startOf(this.nodes, this.start, weight);
      return new MarkdownPieces(this.nodes, this.text, start, this.end, weight, MarkdownPieces.weightIn(this.nodes, start, this.start));
    }
    const end = MarkdownPieces.endOf(this.nodes, this.end, weight);
    return new MarkdownPieces(this.nodes, this.text, 0, end, weight, MarkdownPieces.weightIn(this.nodes, this.end, end));
  }

  private static weightIn(nodes: readonly MarkdownNode[], start: number, end: number): number {
    return nodes.slice(start, end).reduce((sum, t) => sum + MarkdownPieces.weightOf(t), 0);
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

  // A piece above what shows starts where a run of the whole text starts, so the runs below it stay as they are drawn, and is at least as large as asked:
  // the text's last run can be a single block, which fills no view.
  private static startOf(nodes: readonly MarkdownNode[], end: number, room: number): number {
    let start = end;
    let weight = 0;
    while (start > 0 && weight < room) {
      const next = Math.floor((start - 1) / Resources.markdownRunLength) * Resources.markdownRunLength;
      weight += MarkdownPieces.weightIn(nodes, next, start);
      start = next;
    }
    return start;
  }

  private static codeBlocksIn(nodes: readonly MarkdownNode[]): number {
    return nodes.reduce((sum, t) => sum + (t.kind === MarkdownNodeKind.Code ? 1 : MarkdownPieces.codeBlocksIn(t.children)), 0);
  }

  private static weightOf(node: MarkdownNode): number {
    const own = node.kind === MarkdownNodeKind.Code ? MarkdownPiecesResources.markdownCodeWeight + node.text.split(Resources.markdownLineBreak).length : 1;
    return node.children.reduce((sum, t) => sum + MarkdownPieces.weightOf(t), own + Math.floor(node.text.length / MarkdownPiecesResources.markdownTextPerWeight));
  }
}
