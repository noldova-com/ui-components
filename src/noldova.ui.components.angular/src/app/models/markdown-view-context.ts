/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type Signal, type TemplateRef, inject } from "@angular/core";

import type { ILinkReferenceSource } from "../interfaces/i-link-reference-source.js";
import type { IMessageImageContext } from "../interfaces/i-message-image-context.js";
import type { MarkdownMentions } from "./markdown-mentions.js";
import type { MarkdownShellRunner } from "./markdown-shell-runner.js";
import { MarkdownViewTokens } from "./markdown-view-tokens.js";

// What every part of a Markdown view's text needs of its view. A part asks for this one object, since each lookup walks from the part up through the page.
export class MarkdownViewContext {
  public readonly codeHeight: number | null = inject(MarkdownViewTokens.codeHeight);
  public readonly mentions: Signal<MarkdownMentions> = inject(MarkdownViewTokens.mentions);
  public readonly fileLinks: Signal<boolean> = inject(MarkdownViewTokens.fileLinks);
  public readonly folderLinks: Signal<ReadonlySet<string>> = inject(MarkdownViewTokens.folderLinks);
  public readonly references: Signal<ILinkReferenceSource | null> = inject(MarkdownViewTokens.references);
  public readonly streaming: Signal<boolean> = inject(MarkdownViewTokens.streaming);
  public readonly shellRunner: MarkdownShellRunner = inject(MarkdownViewTokens.shellRunner);
  public readonly image: Signal<TemplateRef<IMessageImageContext> | null> = inject(MarkdownViewTokens.images).template;
}
