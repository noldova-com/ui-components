/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownDocumentView } from "../../enums/markdown-document-view.js";
import type { IconName } from "../../models/icon-name.js";

export class MarkdownDocumentResources {
  public static readonly defaultMaxLines: number = 15;
  public static readonly changesShownLimit: number = 20;
  public static readonly changesIdSuffix: string = "-changes";
  public static readonly markLengthLimit: number = 10_000;
  public static readonly markdownActionsLabel: string = "Markdown actions";

  public static readonly markdownPreviewGlyph: IconName = "visibility";
  public static readonly markdownCodeGlyph: IconName = "code";

  public static readonly viewLabels: Readonly<Record<MarkdownDocumentView, string>> = {
    [MarkdownDocumentView.Code]: "Show preview",
    [MarkdownDocumentView.Preview]: "Show code"
  };

  public static readonly shownLabels: Readonly<Record<MarkdownDocumentView, string>> = {
    [MarkdownDocumentView.Code]: "Markdown",
    [MarkdownDocumentView.Preview]: "Preview"
  };

  public static formatDocumentIdPrefix(count: number): string {
    return `nol-markdown-document-${String(count)}`;
  }

  public static formatPaneLabel(label: string, shown: string): string {
    return `${label}, ${shown}`;
  }

  // What changed from the earlier text, for a screen reader: the changed passages in order, the first few of a long list.
  public static formatChanges(passages: readonly string[]): string {
    const shown = passages.slice(0, MarkdownDocumentResources.changesShownLimit).map(t => `“${t}”`).join(", ");
    const more = passages.length - MarkdownDocumentResources.changesShownLimit;
    return `Changed from the earlier text: ${shown}${more > 0 ? `, and ${String(more)} more` : String.empty}.`;
  }
}
