/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class MarkdownEditorResources {
  public static readonly saveLabel: string = "Save";
  public static readonly cancelLabel: string = "Cancel";
  public static readonly defaultSaveKeys: string = "Ctrl+Enter";
  public static readonly saveKey: string = "Enter";
  public static readonly cancelKey: string = "Escape";
  public static readonly variableOpen: string = "{";
  public static readonly variableClose: string = "}";
  public static readonly messageIdSuffix: string = "-message";

  public static formatEditorIdPrefix(count: number): string {
    return `nol-markdown-editor-${String(count)}`;
  }

  public static formatFieldLabel(label: string): string {
    return `${label}, Markdown`;
  }

  public static formatKeysHint(saveKeys: string): string {
    return `${saveKeys} saves · Escape cancels`;
  }

  public static formatMissing(names: readonly string[]): string {
    const tokens = names.map(t => `${MarkdownEditorResources.variableOpen}${t}${MarkdownEditorResources.variableClose}`);
    const list = tokens.length < 2 ? tokens.join(String.empty) : `${tokens.slice(0, -1).join(", ")} and ${tokens.slice(-1).join(String.empty)}`;
    return `This text needs ${list}.`;
  }
}
