/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownDocumentView } from "../../enums/markdown-document-view.js";
import type { IconName } from "../../models/icon-name.js";

export class MarkdownDocumentResources {
  public static readonly defaultMaxHeight: number = 22.5;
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
}
