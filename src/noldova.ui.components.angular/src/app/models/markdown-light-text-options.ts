/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ILinkReferenceSource } from "../interfaces/i-link-reference-source.js";
import { MarkdownLinkSchemes } from "./markdown-link-schemes.js";
import type { MentionCandidate } from "./mention-candidate.js";

export class MarkdownLightTextOptions {
  public readonly mentions: readonly MentionCandidate[];
  public readonly mentionNames: boolean;
  public readonly linkSchemes: MarkdownLinkSchemes;
  public readonly math: boolean;
  public readonly fileLinks: boolean;
  public readonly references: ILinkReferenceSource | null;
  public readonly shellRuns: boolean;
  public readonly shellRunOutputs: ReadonlySet<number>;
  public readonly codeHeight: number | null;

  public constructor(mentions: readonly MentionCandidate[] = [], mentionNames: boolean = true, linkSchemes: MarkdownLinkSchemes = MarkdownLinkSchemes.none,
    math: boolean = true, fileLinks: boolean = false, references: ILinkReferenceSource | null = null, shellRuns: boolean = false,
    shellRunOutputs: ReadonlySet<number> = new Set(), codeHeight: number | null = null) {
    this.mentions = mentions;
    this.mentionNames = mentionNames;
    this.linkSchemes = linkSchemes;
    this.math = math;
    this.fileLinks = fileLinks;
    this.references = references;
    this.shellRuns = shellRuns;
    this.shellRunOutputs = shellRunOutputs;
    this.codeHeight = codeHeight;
  }
}
